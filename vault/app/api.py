"""Private PostgreSQL schema. Public DTOs never expose provider keys or unpublished originals."""

import gzip
import json
import os
import threading
import time
from contextlib import asynccontextmanager
from datetime import datetime
from functools import lru_cache
from typing import Literal
from urllib.parse import quote
from uuid import UUID

import jwt
from fastapi import Depends, FastAPI, Header, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool
from pydantic import AwareDatetime, BaseModel, Field

from .sync import granted, permissions
from .worker import bucket


@asynccontextmanager
async def lifespan(app):
    global pool
    pool = ConnectionPool(
        os.environ["DATABASE_URL"],
        min_size=1,
        max_size=8,
        timeout=10,
        open=False,
        kwargs={
            "row_factory": dict_row,
            "prepare_threshold": None,
            "autocommit": True,
            "options": "-c search_path=wav15,pg_catalog -c statement_timeout=30000",
        },
    )
    pool.open(wait=True)
    try:
        yield
    finally:
        pool.close()


api = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)
api.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("WEB_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(","),
    allow_headers=["Authorization", "Content-Type", "Range"],
    allow_methods=["GET", "POST", "DELETE", "HEAD"],
)


def one(db, sql, *params):
    return db.execute(sql, params).fetchone()


def permitted(key, grants):
    g = granted(key, grants)
    return g.get("reference") if g.get("publish") is True else None


def visible(p, grants):
    kind = p["source_type"]
    if kind == "manifest":
        return bool(permitted(p["id"], grants))
    if kind == "graph":
        return os.getenv("IG_PUBLIC_METADATA") == "1" or bool(permitted(p["id"], grants))
    return True


def data(db, group):
    if group == "events":
        return db.execute("""select id,day::text as date,clock::text as time,kind as type,title,status,source,detail,local_date as "localDate",
         array(select member from event_members where event=e.id) members from events e order by day desc""").fetchall()
    if group == "cards":
        return db.execute("""select id,season,serial,title,image,array(select member from objekt_members where objekt=o.id) members
          from objekts o order by id""").fetchall()
    if group == "cues":
        grants = permissions()
        cues = db.execute("""select p.id,p.source_type,c.post,c.start_ms as ms,c.body as text,c.lang
          from chapters c join posts p on p.id=c.post
          where p.source_type<>'playlist' or p.fetched_at>=now()-interval '29 days' order by c.post,start_ms""")
        return [{k: x[k] for k in ("post", "ms", "text", "lang")} for x in cues if visible(x, grants)]
    if group == "health":
        return dict(
            counts=db.execute("select * from coverage").fetchall(),
            sources=db.execute(
                "select platform,pages,scanned,done,updated_at from sync_checkpoints"
            ).fetchall(),
            issues=db.execute(
                "select code,count(*) as n from issues where resolved_at is null group by code"
            ).fetchall(),
            jobs=db.execute("select task,state,count(*) as n from jobs group by task,state").fetchall(),
        )
    platforms = {"ig": ["instagram"], "video": ["youtube", "owned"], "photo": ["photo"]}[group]
    grants = permissions()
    rows = db.execute(
        """select p.id,p.platform,p.post_id as key,p.title,p.published::text as day,p.category as kind,
      p.official,p.source,p.source_type,p.expected,array(select member from post_members where post=p.id order by member) members,
      array(select member from post_mentions where post=p.id order by member) mentions,s.id as stage,s.program,s.song,c.angle,c.offset_ms,c.fps::float8
      from posts p left join stage_cuts c on c.post=p.id left join stages s on s.id=c.stage
      where p.platform=any(%s) and (p.source_type<>'playlist' or p.fetched_at>=now()-interval '29 days')
      order by p.published desc nulls last,p.id""",
        (platforms,),
    ).fetchall()
    index = {}
    for p in rows:
        if not visible(p, grants):
            continue
        p["assets"] = []
        index[p["id"]] = p
    tags = {}
    for x in db.execute("select * from item_tags"):
        tags.setdefault((x["post"], x["sequence_index"]), {}).setdefault(x["facet"], []).append(
            x["label"]
        )
    for x in db.execute(
        """select i.* from media_items i join posts p on i.post=p.id where p.platform=any(%s)
      and (p.expected is null or sequence_index<p.expected) order by i.post,sequence_index""",
        (platforms,),
    ):
        p = index.get(x["post"])
        if not p:
            continue
        seq = x["sequence_index"]
        url = preview = None
        if x["public_ok"] and x["status"] == "ready" and permitted(p["id"], grants) == x["grant_ref"]:
            path = "/v1/assets/" + quote(p["id"], safe="") + "/" + str(seq)
            url = path + "/original"
            preview = path + "/preview"
        elif p["source_type"] in ("legacy", "playlist"):
            preview = x["preview_url"]
            if x["kind"] == "IMAGE" or (p["platform"] == "instagram" and x["kind"] == "VIDEO"):
                url = x["remote_url"]
        p["assets"].append(
            dict(
                kind=x["kind"],
                seq=seq,
                url=url,
                preview=preview,
                tags=tags.get((x["post"], seq), {}),
                backed=bool(url and x["status"] == "ready"),
            )
        )
    return list(index.values())


Group = Literal["ig", "video", "photo", "events", "cards", "cues", "health"]
cache = {}
locks = {g: threading.Lock() for g in ("ig", "video", "photo", "events", "cards", "cues", "health")}


@api.get("/v1/catalog/{group}")
def catalog(group: Group, accept_encoding: str = Header("")):
    with locks[group]:
        if group not in cache or cache[group][0] < time.monotonic():
            with pool.connection() as db, db.transaction():
                db.execute("set transaction isolation level repeatable read read only")
                payload = data(db, group)

            def serialize(x):
                return x.isoformat() if isinstance(x, datetime) else int(x)

            raw = json.dumps(
                payload, ensure_ascii=False, separators=(",", ":"), default=serialize
            ).encode()
            cache[group] = (time.monotonic() + 60, gzip.compress(raw, compresslevel=3))
        compressed = cache[group][1]
    encoded = "gzip" in accept_encoding
    return Response(
        compressed if encoded else gzip.decompress(compressed),
        media_type="application/json",
        headers={
            "Vary": "Accept-Encoding",
            "Cache-Control": "private, no-cache",
            **({"Content-Encoding": "gzip"} if encoded else {}),
        },
    )


@api.get("/v1/assets/{post}/{seq}/{part}")
def asset(post: str, seq: int, part: Literal["original", "preview"]):
    with pool.connection() as db:
        x = one(
            db,
            """select grant_ref,storage_url,thumbnail_url from media_items
         where post=%s and sequence_index=%s and status='ready' and public_ok""",
            post,
            seq,
        )
    if not x or not x["grant_ref"] or permitted(post, permissions()) != x["grant_ref"]:
        raise HTTPException(404)
    target = x["storage_url" if part == "original" else "thumbnail_url"]
    url = bucket().generate_presigned_url(
        "get_object", Params={"Bucket": os.environ["S3_BUCKET"], "Key": target}, ExpiresIn=3600
    )
    return RedirectResponse(
        url,
        status_code=307,
        headers={"Cache-Control": "private,no-store", "Referrer-Policy": "no-referrer"},
    )


@lru_cache
def keys(issuer):
    return jwt.PyJWKClient(issuer + "/.well-known/jwks.json", timeout=5)


def user(authorization: str = Header("")):
    issuer = os.getenv("SUPABASE_ISSUER", "").rstrip("/")
    if not issuer.startswith("https://") or not authorization.startswith("Bearer "):
        raise HTTPException(401)
    token = authorization[7:]
    try:
        k = keys(issuer).get_signing_key_from_jwt(token)
        claims = jwt.decode(
            token,
            k.key,
            algorithms=["ES256", "RS256"],
            audience="authenticated",
            issuer=issuer,
            options={"require": ["exp", "iss", "aud", "sub"]},
        )
        return UUID(claims["sub"])
    except (jwt.PyJWTError, ValueError, TypeError, AttributeError):
        raise HTTPException(401) from None


class Log(BaseModel):
    event_id: UUID
    post: str | None = Field(default=None, max_length=250)
    member: str | None = None
    action: Literal["watch", "unwatch", "save", "unsave", "favorite", "unfavorite", "dwell"]
    occurred_at: AwareDatetime
    duration_ms: int = Field(default=0, ge=0, le=60000)


@api.post("/v1/me/events")
def events(body: list[Log], uid: UUID = Depends(user)):
    if len(body) > 200:
        raise HTTPException(413)
    with pool.connection() as db, db.transaction():
        db.execute("insert into users values(%s) on conflict do nothing", (uid,))
        for e in body:
            if e.occurred_at.timestamp() > time.time() + 120:
                raise HTTPException(422)
            if e.action in ("favorite", "unfavorite"):
                if not e.member or not one(db, "select id from members where id=%s", e.member):
                    raise HTTPException(422)
                e.post = None
            else:
                e.member = None
                if not e.post or not one(db, "select id from posts where id=%s", e.post):
                    raise HTTPException(422)
            if not db.execute(
                """insert into user_log(uid,event_id,post,member,action,occurred_at,duration_ms)
              values(%s,%s,%s,%s,%s,%s,%s) on conflict do nothing""",
                (
                    uid,
                    e.event_id,
                    e.post,
                    e.member,
                    e.action,
                    e.occurred_at,
                    e.duration_ms if e.action == "dwell" else 0,
                ),
            ).rowcount:
                continue
            if e.post and e.action != "dwell":
                db.execute(
                    """insert into user_marks values(%s,%s,%s,%s,%s) on conflict(uid,post,mark) do update
                   set marked_at=excluded.marked_at,active=excluded.active where user_marks.marked_at<=excluded.marked_at""",
                    (
                        uid,
                        e.post,
                        e.action.removeprefix("un"),
                        e.occurred_at,
                        not e.action.startswith("un"),
                    ),
                )
            if e.member:
                last = one(
                    db,
                    "select action from user_log where uid=%s and member=%s order by occurred_at desc limit 1",
                    uid,
                    e.member,
                )
                if last["action"] == "favorite":
                    db.execute(
                        "insert into favorites values(%s,%s) on conflict do nothing", (uid, e.member)
                    )
                else:
                    db.execute("delete from favorites where uid=%s and member=%s", (uid, e.member))
    return {"received": len(body)}


@api.get("/v1/me")
def profile(uid: UUID = Depends(user)):
    with pool.connection() as db:
        return {
            "replay": db.execute(
                """select to_char(month,'YYYY-MM') as month,watches,bookmarks,favorites,coalesce(dwell_ms,0) as dwell
            from monthly where uid=%s order by month desc""",
                (uid,),
            ).fetchall(),
            "marks": db.execute(
                "select post,mark,(marked_at at time zone 'Asia/Seoul')::date as day from user_marks where uid=%s and active",
                (uid,),
            ).fetchall(),
            "favorites": [
                x["member"] for x in db.execute("select member from favorites where uid=%s", (uid,))
            ],
            "holdings": {
                x["objekt"]: x["amount"]
                for x in db.execute("select * from holdings where uid=%s", (uid,))
            },
        }


@api.post("/v1/me/holdings")
def add_holdings(body: dict[str, int], uid: UUID = Depends(user)):
    if len(body) > 30000 or any(len(k) > 180 or not 0 <= x <= 999 for k, x in body.items()):
        raise HTTPException(422)
    with pool.connection() as db, db.transaction():
        db.execute("insert into users values(%s) on conflict do nothing", (uid,))
        db.execute(
            """insert into holdings(uid,objekt,amount) select %s,o.id,t.value::int
          from jsonb_each_text(%s::jsonb) t join objekts o on o.id=t.key where t.value::int>0
          on conflict(uid,objekt) do update set amount=excluded.amount""",
            (uid, json.dumps(body)),
        )
        db.execute(
            "delete from holdings where uid=%s and objekt=any(%s)",
            (uid, [k for k, v in body.items() if not v]),
        )
    return {"ok": True}


@api.delete("/v1/me")
def remove_me(uid: UUID = Depends(user)):
    with pool.connection() as db:
        db.execute("delete from users where id=%s", (uid,))
    return {"ok": True}


# The production image mounts only the built site, after API routes.
if os.environ.get("SERVE_BUILD") == "1":
    from fastapi.staticfiles import StaticFiles

    from .db import ROOT

    api.mount("/", StaticFiles(directory=ROOT / "dist", html=True), name="archive")
