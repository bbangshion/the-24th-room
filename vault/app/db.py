import hashlib
import json
import os
import re
import subprocess
from collections import defaultdict
from pathlib import Path

import psycopg
from psycopg.rows import dict_row

ROOT = Path(__file__).resolve().parents[2]
VAULT = ROOT / "vault"


def connect():
    return psycopg.connect(
        os.environ["DATABASE_URL"],
        autocommit=True,
        row_factory=dict_row,
        options="-c search_path=wav15,pg_catalog -c timezone=UTC -c lock_timeout=10000",
        prepare_threshold=None,
    )


def load(path):
    return json.loads(Path(path).read_text(encoding="utf8"))


def schema(db):
    db.execute((VAULT / "01-schema.sql").read_text())


def queue(db, post, task, reason, review=False):
    db.execute(
        """insert into jobs(post,task,reason,state) values(%s,%s,%s,%s)
      on conflict(post,task) do update set reason=excluded.reason
      where jobs.state not in ('leased','dead')""",
        (post, task, reason, "review" if review else "queued"),
    )


def issue(db, post, seq, code, detail=""):
    db.execute(
        """insert into issues(post,seq,code,detail) values(%s,%s,%s,%s)
       on conflict(post,seq,code) do update set detail=excluded.detail,detected_at=now(),resolved_at=null""",
        (post, seq, code, str(detail)[:250]),
    )


def stage_key(day, show, song, edition):
    return hashlib.sha256(
        json.dumps([day, show.strip(), song.strip(), edition or ""], ensure_ascii=False).encode()
    ).hexdigest()


from functools import lru_cache


@lru_cache
def alias_list():
    return [(m["id"], m["ko"], m["en"].lower()) for m in load(ROOT / "src/data/core.json")["members"]]


def mentions(caption):
    tags = {s.lower() for s in re.findall(r"(?<!\w)#(\w+)", caption)}
    for mid, ko, en in alias_list():
        if en in tags and (
            ko in tags or (len(ko) == 3 and ko[1:] in tags and mid not in ("S09", "S11"))
        ):
            yield mid


def ingest(db):
    """Stage the legacy files in one transaction. Provider records and completed backups take precedence."""
    src = ROOT / "public/data"
    core = load(ROOT / "src/data/core.json")
    looks = load(ROOT / "src/features/command/looks.json")
    events = (
        load(os.environ["VAULT_EVENTS"])
        if os.getenv("VAULT_EVENTS")
        else json.loads(subprocess.check_output(["node", "scripts/vault-events.mjs"], cwd=ROOT))
    )
    data = defaultdict(dict)

    def row(table, *fields, key=1):
        data[table][fields[:key]] = fields

    for m in core["members"]:
        row("members", m["id"], m["ko"], m["reveal"], m["revealSource"])
    for p in ("photo", "youtube", "instagram"):
        row("accounts", p, "legacy", p == "instagram", key=2)

    def post(platform, a, category, source, date, title, official, expected):
        k = platform + ":" + a["id"]
        row(
            "posts",
            k,
            platform,
            "legacy",
            a["id"],
            date,
            title,
            source,
            category,
            official,
            expected,
            "legacy",
        )
        for m in a.get("members", []):
            row("post_members", k, m, a.get("memberBasis") or "catalog", key=2)
        return k

    def item(k, i, kind, url, preview, a):
        row("media_items", k, i, kind, url, preview, key=2)
        for s in looks.get(a["id"], []):
            row("item_tags", k, i, "hair" if s.endswith("Hair") else "outfit", s, "curated:looks", key=4)
        if a.get("era"):
            row("item_tags", k, i, "era", a["era"], "catalog", key=4)

    archive = load(src / "archive.json")
    for a in archive["photos"]:
        k = post("photo", a, "photo", a.get("source", ""), a.get("date"), a["title"], False, 1)
        item(k, 0, "IMAGE", a.get("original") or a.get("high") or a.get("image"), a.get("image"), a)
    for a in archive["objekts"]:
        row("objekts", a["id"], a["season"], a["serial"], a["title"], a.get("image"))
        for m in a["members"]:
            row("objekt_members", a["id"], m, key=2)
    for a in load(src / "videos.json")["items"]:
        k = post(
            "youtube",
            a,
            a["kind"],
            "https://www.youtube.com/watch?v=" + a["id"],
            a.get("date"),
            a["title"],
            a["official"],
            1,
        )
        item(k, 0, "EMBED", None, "https://i.ytimg.com/vi/" + a["id"] + "/hqdefault.jpg", a)
        b = a.get("broadcast")
        if b and a.get("date"):
            fields = a["date"], b["show"], b["song"], b.get("edition", "")
            key = stage_key(*fields)
            row("stages", key, *fields)
            row("stage_cuts", k, key, b["cut"])
    ig = {}
    for f in [*sorted((src / "instagram-history").glob("20*.json")), src / "instagram.json"]:
        for a in load(f)["items"]:
            old = ig.get(a["id"])
            if not old or len(a["assets"]) >= len(old["assets"]):
                ig[a["id"]] = a
    for a in ig.values():
        k = post(
            "instagram",
            a,
            a["kind"],
            a["permalink"],
            a["day"],
            a.get("caption") or a.get("label") or "",
            True,
            None if a["kind"] == "carousel" else 1,
        )
        if a["source"] == "meta":
            for m in mentions(a.get("caption", "")):
                row("post_mentions", k, m, "official-en-ko", key=2)
        for i, x in enumerate(a["assets"]):
            item(k, i, x["kind"].upper(), x.get("original"), x.get("preview"), a)
    for e in events:
        row(
            "events",
            e["id"],
            e["date"],
            e.get("time"),
            e["type"],
            e["title"],
            e["source"],
            e["status"],
            e.get("parent"),
            e.get("detail", ""),
            e.get("localDate", False),
        )
        for m in e.get("members", []):
            row("event_members", e["id"], m, key=2)
    specs = {
        "members": "id,name,revealed,source",
        "accounts": "platform,account_id,official",
        "posts": "id,platform,account_id,post_id,published,title,source,category,official,expected,source_type",
        "media_items": "post,sequence_index,kind,remote_url,preview_url",
        "post_members": "post,member,evidence",
        "post_mentions": "post,member,evidence",
        "item_tags": "post,sequence_index,facet,label,evidence",
        "stages": "id,day,program,song,edition",
        "stage_cuts": "post,stage,angle",
        "objekts": "id,season,serial,title,image",
        "objekt_members": "objekt,member",
        "events": "id,day,clock,kind,title,source,status,parent_id,detail,local_date",
        "event_members": "event,member",
    }
    with db.transaction():
        db.execute("select pg_advisory_xact_lock(hashtext('seed15'))")
        for table, cols in specs.items():
            if not data[table]:
                continue
            db.execute(
                f"create temp table tmp_{table} on commit drop as select {cols} from {table} limit 0"
            )
            with db.cursor().copy(f"COPY tmp_{table} ({cols}) FROM STDIN") as cp:
                for fields in data[table].values():
                    cp.write_row(fields)
            action = "do nothing"
            if table == "posts":
                action = """(id) do update set title=excluded.title,category=excluded.category,official=excluded.official,
                  published=excluded.published,source=excluded.source where posts.source_type='legacy'"""
            if table == "media_items":
                action = """(post,sequence_index) do update set remote_url=excluded.remote_url,preview_url=excluded.preview_url,
                  kind=excluded.kind where media_items.status='reference'"""
            if table in ("events", "objekts", "members"):
                names = cols.split(",")
                action = (
                    "("
                    + names[0]
                    + ") do update set "
                    + ",".join(f"{x}=excluded.{x}" for x in names[1:])
                )
            condition = ""
            if table == "media_items":
                condition = " where post in (select id from posts where source_type='legacy')"
            if table == "post_mentions":
                db.execute(
                    "delete from post_mentions where post in (select id from posts where source_type='legacy')"
                )
                condition = " where post in (select id from posts where source_type='legacy')"
            if table == "post_members":
                condition = " where not exists(select from post_members z where z.post=tmp_post_members.post and z.evidence like 'manual:%')"
                db.execute(
                    "delete from post_members where post in (select id from tmp_posts) and evidence not like 'manual:%%'"
                )
            if table == "item_tags":
                db.execute(
                    """delete from item_tags where post in (select id from tmp_posts) and evidence in ('curated:looks','catalog')"""
                )
                condition = " where not exists(select 1 from item_tags v where (v.post,v.sequence_index,v.facet)=(tmp_item_tags.post,tmp_item_tags.sequence_index,tmp_item_tags.facet) and v.evidence like 'manual:%') and exists(select from media_items m where m.post=tmp_item_tags.post and m.sequence_index=tmp_item_tags.sequence_index)"
            db.execute(
                f"insert into {table}({cols}) select {cols} from tmp_{table}{condition} on conflict {action}"
            )
        db.execute("""insert into jobs(post,task,reason,state)
            select p.id,'metadata','incomplete-legacy','review' from posts p where p.platform='instagram' and
            (expected is null or not exists(select from media_items m where m.post=p.id))
            on conflict do nothing""")
    return {k: len(r) for k, r in data.items()}


def subtitle(db, path, post, lang):
    # One file = one verified track. Parse SRT or WebVTT without dropping milliseconds.
    def ms(t):
        v = t.replace(",", ".").split(":")
        return sum(int(x) * 60000 * 60**i for i, x in enumerate(reversed(v[:-1]))) + round(
            float(v[-1]) * 1000
        )

    body = Path(path).read_text("utf-8-sig")
    if len(body) > 8_000_000:
        raise ValueError("track too large")
    parts = []
    ts = r"((?:\d+:)?[0-5]\d:[0-5]\d[.,]\d{3})"
    for block in re.split(r"\n[ \t]*\n", body):
        match = re.search(r"^" + ts + r"\s+-->\s+" + ts + r"[^\n]*\n(.+)", block, re.M | re.S)
        if not match:
            continue
        a, b, s = match.groups()
        text = re.sub("<[^>]+>", "", s).strip()
        if text:
            parts.append((post, ms(a), ms(b), lang, text[:500], Path(path).name))
    if not parts:
        raise ValueError("No cues")
    with db.transaction():
        db.execute(
            "delete from chapters where post=%s and lang=%s and source=%s", (post, lang, Path(path).name)
        )
        db.cursor().executemany(
            "insert into chapters values(%s,%s,%s,%s,%s,%s) on conflict do nothing", parts
        )
    return len(parts)
