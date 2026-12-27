"""Cursors are durable only after all child edges and work tickets commit."""

import os
import random
import re
import time
import uuid
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from urllib.parse import urlparse

import httpx

from .db import issue, load, mentions, queue, stage_key

KEY = re.compile(r"[A-Za-z0-9_-]{1,180}")


def valid(value):
    if not KEY.fullmatch(str(value)) or not value:
        raise ValueError("invalid identifier")
    return str(value)


def delay(response, i):
    stamp = response.headers.get("Retry-After", "")
    try:
        floor = (
            float(stamp) if stamp.isnumeric() else parsedate_to_datetime(stamp).timestamp() - time.time()
        )
    except (TypeError, ValueError, OverflowError):
        floor = 0
    return max(min(300, 2**i) + random.random(), floor)


class RemoteError(Exception):
    def __init__(self, code, wait=0):
        self.code = code
        self.wait = wait
        super().__init__("provider " + str(code))


def get(client, url, params, headers=None):
    for i in range(7):
        try:
            r = client.get(url, params=params, headers=headers, timeout=35)
            try:
                body = r.json()
            except ValueError:
                body = {}
            if not isinstance(body, dict):
                raise RemoteError("bad JSON")
            error = body.get("error") or {}
            if r.status_code == 200 and body and not error:
                return body
            if r.status_code not in [408, 429, 500, 502, 503, 504] and error.get("code") not in (
                4,
                17,
                32,
                613,
            ):
                raise RemoteError(r.status_code)
            wait = delay(r, i)
        except httpx.TransportError:
            wait = 2**i + random.random()
        if i == 6:
            raise RemoteError("retry exhausted", wait)
        time.sleep(wait)


def permissions():
    return load(os.environ["GRANT_FILE"]) if os.getenv("GRANT_FILE") else {}


def granted(key, grants=None):
    g = (permissions() if grants is None else grants).get(key, {})
    if (
        not isinstance(g.get("reference"), str)
        or not g["reference"].strip()
        or g.get("archive") is not True
    ):
        return {}
    if g.get("expires"):
        expiry = datetime.fromisoformat(g["expires"])
        if expiry.tzinfo is None or expiry <= datetime.now(timezone.utc):
            return {}
    return g


def iso(t):
    x = datetime.fromisoformat(t.replace("Z", "+00:00"))
    if x.tzinfo is None:
        raise ValueError("timezone required")
    return str(x.astimezone(timezone(timedelta(hours=9))).date())


class Instagram:
    platform = "instagram"

    def __init__(self, client):
        self.client = client
        self.account = valid(os.environ["IG_ACCOUNT_ID"])
        self.official = os.getenv("IG_OFFICIAL") == "1"
        version = os.environ["IG_VERSION"]
        if not re.fullmatch(r"v\d+\.\d+", version):
            raise ValueError("IG_VERSION")
        self.base = (
            (
                "https://graph.facebook.com/"
                if os.getenv("IG_LOGIN") == "facebook"
                else "https://graph.instagram.com/"
            )
            + version
            + "/"
        )
        self.fields = "id,media_type,media_url,thumbnail_url,permalink,timestamp,caption"

    def api(self, path, fields, after=None, single=False):
        params = {"fields": fields}
        if not single:
            params["limit"] = 50
        if after:
            params["after"] = after
        return get(
            self.client, self.base + path, params, {"Authorization": "Bearer " + os.environ["IG_TOKEN"]}
        )

    def edge(self, path, fields, after):
        data = self.api(path, fields, after)
        rows = data["data"]
        if not isinstance(rows, list):
            raise ValueError("missing data")
        pg = data.get("paging") or {}
        # cursors.after alone can also occur on the final page.
        nxt = pg.get("cursors", {}).get("after") if pg.get("next") else None
        if pg.get("next") and not nxt:
            raise ValueError("next page without cursor")
        return rows, nxt

    def decode(self, a):
        pid = valid(a["id"])
        link = a["permalink"]
        u = urlparse(link)
        m = re.fullmatch(r"/(?:reel|p|tv)/([\w-]+)/?", u.path)
        if u.hostname not in ("instagram.com", "www.instagram.com") or not m:
            raise ValueError("bad permalink")
        kind = a["media_type"]
        if kind == "CAROUSEL_ALBUM":
            children = []
            seen = set()
            cursor = None
            while True:
                batch, cursor = self.edge(
                    pid + "/children", "id,media_type,media_url,thumbnail_url", cursor
                )
                children.extend(batch)
                if not cursor:
                    break
                if cursor in seen:
                    raise ValueError("child cursor loop")
                seen.add(cursor)
            if len(children) < 2 or len(set(c["id"] for c in children)) != len(children):
                raise ValueError("incomplete child edge")
        elif kind in ("IMAGE", "VIDEO"):
            children = [a]
        else:
            raise ValueError("unknown type")
        return dict(
            post_id=m[1],
            provider_id=pid,
            day=iso(a["timestamp"]),
            title=a.get("caption", ""),
            source=link,
            category="carousel" if len(children) > 1 else kind.lower(),
            source_type="graph",
            items=[
                dict(
                    id=valid(c["id"]),
                    kind=c["media_type"],
                    url=c.get("media_url"),
                    preview=c.get("thumbnail_url"),
                )
                for c in children
            ],
        )

    def page(self, after):
        rows, nxt = self.edge(self.account + "/media", self.fields, after)
        return [self.decode(a) for a in rows], nxt

    def fresh(self, pid):
        return self.decode(self.api(valid(pid), self.fields, single=True))


class YouTube:
    platform = "youtube"

    def __init__(self, client):
        self.client = client
        self.account = valid(os.environ["YT_CHANNEL_ID"])
        self.official = os.getenv("YT_OFFICIAL") == "1"
        self.playlist = None

    def api(self, endpoint, **params):
        return get(
            self.client,
            "https://www.googleapis.com/youtube/v3/" + endpoint,
            params,
            {"X-Goog-Api-Key": os.environ["YT_API_KEY"]},
        )

    def page(self, after):
        if not self.playlist:
            channels = self.api("channels", part="contentDetails", id=self.account)
            self.playlist = channels["items"][0]["contentDetails"]["relatedPlaylists"]["uploads"]
        data = self.api(
            "playlistItems",
            part="snippet,contentDetails",
            playlistId=self.playlist,
            maxResults=50,
            **({"pageToken": after} if after else {}),
        )
        rows = []
        for x in data["items"]:
            a = x["snippet"]
            v = x["contentDetails"]
            k = valid(v["videoId"])
            if len(k) != 11:
                raise ValueError("video ID")
            day = v.get("videoPublishedAt")
            rows.append(
                dict(
                    post_id=k,
                    provider_id=k,
                    source_type="playlist",
                    category="youtube",
                    day=iso(day) if day else None,
                    title=a.get("title", ""),
                    source="https://www.youtube.com/watch?v=" + k,
                    items=[
                        dict(
                            id=k, kind="EMBED", preview="https://i.ytimg.com/vi/" + k + "/hqdefault.jpg"
                        )
                    ],
                )
            )
        return rows, data.get("nextPageToken")


def upsert(db, platform, account, official, r):
    pid = valid(r["post_id"])
    post = platform + ":" + pid
    db.execute("select pg_advisory_xact_lock(hashtextextended(%s,1))", (post,))
    kind = r["source_type"]
    items = r["items"]
    if not items:
        raise ValueError("empty post")
    if (
        kind == "playlist"
        and db.execute("select 1 from posts where id=%s and source_type<>'playlist'", (post,)).fetchone()
    ):
        return
    if (
        kind == "graph"
        and db.execute("select 1 from posts where id=%s and source_type='manifest'", (post,)).fetchone()
    ):
        return
    db.execute(
        """insert into posts as p(id,platform,account_id,post_id,provider_id,published,title,source,category,official,expected,source_type)
      values(%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) on conflict(id) do update set
      provider_id=excluded.provider_id,account_id=excluded.account_id,published=excluded.published,title=excluded.title,
      source=excluded.source,category=excluded.category,official=excluded.official,expected=excluded.expected,
      source_type=excluded.source_type,fetched_at=now()""",
        (
            post,
            platform,
            account,
            pid,
            r.get("provider_id"),
            r["day"],
            r["title"],
            r["source"],
            r["category"],
            official,
            len(items),
            kind,
        ),
    )
    if kind in ("graph", "manifest"):
        db.execute("delete from post_mentions where post=%s", (post,))
        if official and platform == "instagram":
            for m in mentions(r["title"]):
                if db.execute("select id from members where id=%s", (m,)).fetchone():
                    db.execute("insert into post_mentions values(%s,%s,'official-en-ko')", (post, m))
    g = granted(post) if kind != "playlist" else {}
    pending = False
    for i, x in enumerate(items):
        if x["kind"] not in ("IMAGE", "VIDEO", "EMBED"):
            raise ValueError("unsupported child type")
        child = valid(x["id"])
        old = db.execute(
            "select * from media_items where post=%s and sequence_index=%s for update", (post, i)
        ).fetchone()
        if old and old["child_id"] and (child != old["child_id"] or x["kind"] != old["kind"]):
            # Never silently remap a saved file or a manually tagged child to another slide.
            issue(db, post, i, "child_changed", "review prior export and S3 versions")
            db.execute(
                "update media_items set public_ok=false,status='review' where post=%s and sequence_index=%s",
                (post, i),
            )
            queue(db, post, "metadata", "child_changed", True)
            continue
        approved = bool(g) and x["kind"] != "EMBED"
        complete = old and old["storage_url"] and old["thumbnail_url"] and old["status"] == "ready"
        status = ("ready" if complete else "pending") if approved else "reference"
        db.execute(
            """insert into media_items(post,sequence_index,child_id,kind,remote_url,preview_url,grant_ref,public_ok,status)
          values(%s,%s,%s,%s,%s,%s,%s,%s,%s) on conflict(post,sequence_index) do update set child_id=excluded.child_id,
          kind=excluded.kind,remote_url=excluded.remote_url,preview_url=excluded.preview_url,
          grant_ref=excluded.grant_ref,public_ok=excluded.public_ok,status=excluded.status""",
            (
                post,
                i,
                child,
                x["kind"],
                x.get("url"),
                x.get("preview"),
                g.get("reference"),
                approved and g.get("publish") is True,
                status,
            ),
        )
        pending |= status == "pending"
    if db.execute(
        "update media_items set status='review',public_ok=false where post=%s and sequence_index>=%s",
        (post, len(items)),
    ).rowcount:
        issue(db, post, -1, "child_count_changed")
        queue(db, post, "metadata", "child_count_changed", True)
    if pending:
        queue(db, post, "fetch", "missing storage")
    db.execute(
        "delete from jobs where post=%s and task='metadata' and reason='incomplete-legacy'", (post,)
    )
    if r.get("members") is not None:
        if not r.get("evidence"):
            raise ValueError("member evidence required")
        db.execute("delete from post_members where post=%s", (post,))
        for m in set(r["members"]):
            db.execute("insert into post_members values(%s,%s,%s)", (post, m, "manual:" + r["evidence"]))
    if s := r.get("stage"):
        stage(db, post, r["day"], s)
    for i, item in enumerate(items):
        if item.get("tags"):
            tag(db, post, i, item["tags"], r["evidence"])


def tag(db, post, seq, tags, evidence):
    if not evidence.strip():
        raise ValueError("evidence required")
    for facet, values in tags.items():
        if facet not in ("hair", "outfit", "era") or not isinstance(values, list):
            raise ValueError("invalid facet")
        db.execute(
            "delete from item_tags where post=%s and sequence_index=%s and facet=%s", (post, seq, facet)
        )
        for v in set(values):
            if not v.strip():
                raise ValueError("empty tag")
            db.execute(
                "insert into item_tags values(%s,%s,%s,%s,%s)",
                (post, seq, facet, v.strip(), "manual:" + evidence),
            )


def stage(db, post, day, s):
    fields = day, s["show"], s["song"], s.get("edition", "")
    key = stage_key(*fields)
    db.execute("insert into stages values(%s,%s,%s,%s,%s) on conflict do nothing", (key, *fields))
    db.execute(
        """insert into stage_cuts values(%s,%s,%s,%s,%s) on conflict(post)
      do update set stage=excluded.stage,angle=excluded.angle,offset_ms=excluded.offset_ms,fps=excluded.fps""",
        (post, key, s["angle"], s.get("offset_ms"), s.get("fps")),
    )


def scan(db, provider, after_commit=None, reset=False):
    ident = provider.platform, provider.account
    lock = "scan:" + ":".join(ident)
    if not db.execute("select pg_try_advisory_lock(hashtextextended(%s,0)) ok", (lock,)).fetchone()[
        "ok"
    ]:
        raise RuntimeError("scan already active")
    try:
        with db.transaction():
            db.execute(
                "insert into accounts values(%s,%s,%s) on conflict(platform,account_id) do update set official=excluded.official",
                (*ident, provider.official),
            )
            cp = db.execute(
                "select * from sync_checkpoints where platform=%s and account_id=%s", ident
            ).fetchone()
            if not cp or cp["done"] or reset:
                if cp:
                    db.execute("delete from cursor_history where run_id=%s", (cp["run_id"],))
                cp = db.execute(
                    """insert into sync_checkpoints(platform,account_id,run_id) values(%s,%s,%s)
                   on conflict(platform,account_id) do update set run_id=excluded.run_id,cursor_value=null,pages=0,
                   scanned=0,done=false,updated_at=now() returning *""",
                    (*ident, uuid.uuid4()),
                ).fetchone()
        while not cp["done"]:
            batch, nxt = provider.page(cp["cursor_value"])
            with db.transaction():
                if nxt:
                    if not db.execute(
                        "insert into cursor_history values(%s,%s) on conflict do nothing",
                        (cp["run_id"], nxt),
                    ).rowcount:
                        raise ValueError("pagination loop. inspect provider, then --reset")
                for row in batch:
                    upsert(db, *ident, provider.official, row)
                cp = db.execute(
                    """update sync_checkpoints set cursor_value=%s,done=%s,pages=pages+1,scanned=scanned+%s,
                  updated_at=now() where platform=%s and account_id=%s returning *""",
                    (nxt, not nxt, len(batch), *ident),
                ).fetchone()
            if after_commit:
                after_commit(cp)
        return {k: cp[k] for k in ("pages", "scanned", "done")}
    finally:
        db.execute("select pg_advisory_unlock(hashtextextended(%s,0))", (lock,))


def manifest(db, path):
    with Path(path).open(encoding="utf8") as f:
        for line in f:
            if not line.strip():
                continue
            import json

            r = json.loads(line)
            p = r["platform"]
            if p not in ("owned", "instagram", "photo"):
                raise ValueError("use owned for licensed master files")
            a = valid(r["account"])
            with db.transaction():
                db.execute(
                    "insert into accounts values(%s,%s,%s) on conflict do nothing",
                    (p, a, r.get("official", False)),
                )
                upsert(db, p, a, r.get("official", False), dict(r, source_type="manifest"))
