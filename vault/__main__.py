import argparse
import json
import os
import sys
import time
from datetime import datetime, timezone

import httpx

from .app.db import connect, ingest, load, schema, subtitle
from .app.sync import Instagram, YouTube, manifest, scan, stage, tag
from .app.worker import audit, tick


def curate(db, path):
    data = load(path)
    with db.transaction():
        for a in data.get("items", []):
            pid = a["post"]
            p = db.execute("select published from posts where id=%s", (pid,)).fetchone()
            if not p or not a["evidence"].strip():
                raise ValueError("unknown post or missing evidence")
            if "members" in a:
                db.execute("delete from post_members where post=%s", (pid,))
                for m in a["members"]:
                    db.execute(
                        "insert into post_members values(%s,%s,%s)", (pid, m, "manual:" + a["evidence"])
                    )
            if a.get("tags"):
                tag(db, pid, a.get("seq", 0), a["tags"], a["evidence"])
            if a.get("stage"):
                stage(db, pid, str(p["published"]), a["stage"])
        for e in data.get("events", []):
            if not e["source"].startswith("https://"):
                raise ValueError("event source")
            db.execute(
                """insert into events(id,day,clock,kind,title,source,status,parent_id,detail,local_date) values(%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
              on conflict(id) do update set day=excluded.day,clock=excluded.clock,kind=excluded.kind,
               source=excluded.source,status=excluded.status,title=excluded.title,parent_id=excluded.parent_id,detail=excluded.detail,local_date=excluded.local_date""",
                (
                    e["id"],
                    e["date"],
                    e.get("time"),
                    e["type"],
                    e["title"],
                    e["source"],
                    e.get("status", "announced"),
                    e.get("parent"),
                    e.get("detail", ""),
                    e.get("localDate", False),
                ),
            )
            db.execute("delete from event_members where event=%s", (e["id"],))
            for m in e.get("members", []):
                db.execute("insert into event_members values(%s,%s)", (e["id"], m))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "task",
        choices=[
            "init",
            "seed",
            "scan",
            "manifest",
            "audit",
            "health",
            "work",
            "daemon",
            "curate",
            "subtitles",
            "retry",
            "report",
        ],
    )
    parser.add_argument("arg", nargs="?")
    parser.add_argument("--reset", action="store_true")
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--post")
    parser.add_argument("--lang", default="ko")
    a = parser.parse_args()
    cmd = a.task
    with connect() as db, httpx.Client(follow_redirects=False, timeout=30) as c:
        if cmd == "init":
            schema(db)
        elif cmd == "seed":
            print(ingest(db))
        elif cmd == "curate":
            curate(db, a.arg)
        elif cmd == "subtitles":
            print(subtitle(db, a.arg, a.post, a.lang))
        elif cmd == "manifest":
            manifest(db, a.arg)
        elif cmd == "audit":
            audit(db, a.force)
        elif cmd == "retry":
            if not a.post:
                parser.error("--post required")
            db.execute(
                """update jobs set attempts=0,state='queued',available=now() where post=%s and state in ('dead','review')
               and task in ('fetch','inspect','refresh')""",
                (a.post,),
            )
        elif cmd == "report":
            from .app.report import report

            report(db)
        elif cmd == "health":
            from .app.api import data

            print(json.dumps(data(db, "health"), indent=2, default=str))
        elif cmd == "scan":
            cls = {"instagram": Instagram, "youtube": YouTube}[a.arg]
            print(
                scan(db, cls(c), lambda cp: print(cp["pages"], cp["scanned"], flush=True), reset=a.reset)
            )
        elif cmd == "work":
            while tick(db, c):
                pass
        elif cmd == "daemon":
            # Separate process for each source and for the audit scheduler. Workers never wait behind pagination.
            if a.arg not in ("audit", "instagram", "youtube", "worker"):
                parser.error("invalid daemon")
            while True:
                if a.arg == "worker":
                    if not tick(db, c):
                        time.sleep(3)
                    continue
                try:
                    if a.arg == "audit":
                        audit(db)
                    else:
                        cls = Instagram if a.arg == "instagram" else YouTube
                        print(scan(db, cls(c)), flush=True)
                except Exception as e:
                    print(
                        datetime.now(timezone.utc),
                        a.arg,
                        type(e).__name__,
                        getattr(e, "code", "error"),
                        file=sys.stderr,
                        flush=True,
                    )
                    time.sleep(max(600, getattr(e, "wait", 0)))
                    continue
                time.sleep(max(300, int(os.getenv("SCAN_SECONDS", "21600"))))


if __name__ == "__main__":
    main()
