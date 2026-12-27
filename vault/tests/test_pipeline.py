import json
import os
import subprocess
import tempfile
import unittest
import uuid
from pathlib import Path
from unittest.mock import patch

import httpx
from fastapi.testclient import TestClient
from moto import mock_aws

from vault.app.api import api, cache, user
from vault.app.db import connect, schema, subtitle
from vault.app.sync import Instagram, RemoteError, YouTube, manifest, scan
from vault.app.worker import audit, bucket, check_url, tick


def setUpModule():
    if not os.getenv("WAV_TEST_DATABASE_URL", "").endswith("/wav15_test"):
        raise RuntimeError("Use a dedicated database named wav15_test")
    os.environ["DATABASE_URL"] = os.environ["WAV_TEST_DATABASE_URL"]
    os.environ.update(
        AWS_ACCESS_KEY_ID="testing",
        AWS_SECRET_ACCESS_KEY="testing",
        AWS_REGION="us-east-1",
        S3_BUCKET="vault-test",
        IG_ACCOUNT_ID="445",
        IG_VERSION="v22.0",
        IG_TOKEN="fixture",
        YT_API_KEY="fixture",
        YT_CHANNEL_ID="UC1",
    )
    os.environ.pop("S3_ENDPOINT", None)
    with connect() as db:
        if db.info.dbname != "wav15_test":
            raise RuntimeError()
        db.execute("drop schema if exists wav15 cascade")
        schema(db)
        schema(db)


class TestPipeline(unittest.TestCase):
    def setUp(self):
        self.db = connect()
        self.db.execute("truncate accounts,users,members,stages,cursor_history cascade")
        self.d = tempfile.TemporaryDirectory()
        self.root = Path(self.d.name)
        os.environ["IMPORT_ROOT"] = str(self.root)
        os.environ["GRANT_FILE"] = str(self.root / "grants")
        self.grant = {"archive": True, "publish": True, "reference": "fixture release"}
        (self.root / "grants").write_text(
            json.dumps(
                {"instagram:NEW01": self.grant, "owned:film": self.grant, "owned:copy": self.grant}
            )
        )
        cache.clear()
        bucket.cache_clear()

    def tearDown(self):
        self.db.close()
        self.d.cleanup()

    def test_cursor(self):
        log = []

        def request(req):
            after = req.url.params.get("after")
            log.append((req.url.path, after))
            if len(log) == 1:
                return httpx.Response(429, headers={"Retry-After": "1"})

            def reply(rows, cursor=None):
                return httpx.Response(
                    200,
                    json={
                        "data": rows,
                        "paging": {"next": "not-followed", "cursors": {"after": cursor}}
                        if cursor
                        else {},
                    },
                )

            if req.url.path.endswith("/children"):
                return reply(
                    [
                        {
                            "id": "c2",
                            "media_type": "VIDEO",
                            "media_url": "https://media.invalid/y",
                            "thumbnail_url": "https://media.invalid/t",
                        }
                    ]
                    if after
                    else [{"id": "c1", "media_type": "IMAGE", "media_url": "https://media.invalid/x"}],
                    None if after else "c-next",
                )
            return reply(
                [
                    dict(
                        id="100" if not after else "90",
                        permalink="https://www.instagram.com/p/"
                        + ("NEW01" if not after else "OLD01")
                        + "/",
                        media_type="IMAGE" if after else "CAROUSEL_ALBUM",
                        timestamp="2025-05-31T18:00:00Z",
                        media_url="https://media.invalid/old",
                    )
                ],
                None if after else "p-next",
            )

        with (
            httpx.Client(transport=httpx.MockTransport(request)) as c,
            patch("vault.app.sync.time.sleep") as sleep,
        ):
            ig = Instagram(c)
            with self.assertRaises(InterruptedError):
                scan(self.db, ig, lambda cp: (_ for _ in ()).throw(InterruptedError()))
            self.assertEqual(sleep.call_count, 1)
            self.assertEqual(
                self.db.execute("select cursor_value from sync_checkpoints").fetchone()["cursor_value"],
                "p-next",
            )
            self.assertEqual(scan(self.db, ig)["scanned"], 2)
            self.assertEqual(scan(self.db, ig)["pages"], 2)
        rows = self.db.execute("select * from media_items order by post,sequence_index").fetchall()
        self.assertEqual(
            [(x["child_id"], x["status"]) for x in rows],
            [("c1", "pending"), ("c2", "pending"), ("90", "reference")],
        )
        self.assertEqual(self.db.execute("select count(*) n from jobs").fetchone()["n"], 1)
        self.assertEqual(
            str(self.db.execute("select published from posts limit 1").fetchone()["published"]),
            "2025-06-01",
        )

    def test_cycle(self):
        class Cycle:
            account = "fake"
            platform = "instagram"
            official = False

            def page(self, cursor):
                return [], "same"

        with self.assertRaises(ValueError):
            scan(self.db, Cycle())
        self.assertEqual(self.db.execute("select pages from sync_checkpoints").fetchone()["pages"], 1)

    def test_atomic_failure(self):
        def request(req):
            if req.url.path.endswith("/children"):
                return httpx.Response(403)
            return httpx.Response(
                200,
                json={
                    "data": [
                        dict(
                            id="10",
                            permalink="https://www.instagram.com/p/ABCDE/",
                            media_type="CAROUSEL_ALBUM",
                        )
                    ]
                },
            )

        with httpx.Client(transport=httpx.MockTransport(request)) as c, self.assertRaises(RemoteError):
            scan(self.db, Instagram(c))
        self.assertEqual(self.db.execute("select pages from sync_checkpoints").fetchone()["pages"], 0)

    def test_youtube(self):
        def request(req):
            if req.url.path.endswith("channels"):
                return httpx.Response(
                    200, json={"items": [{"contentDetails": {"relatedPlaylists": {"uploads": "UU1"}}}]}
                )
            page = req.url.params.get("pageToken")
            return httpx.Response(
                200,
                json={
                    "items": [
                        {
                            "snippet": {"title": "clip"},
                            "contentDetails": {
                                "videoId": ("abcdefghijk" if page else "0123456789z"),
                                "videoPublishedAt": "2024-01-01T00:00:00Z",
                            },
                        }
                    ],
                    "nextPageToken": None if page else "token",
                },
            )

        with httpx.Client(transport=httpx.MockTransport(request)) as c:
            self.assertEqual(scan(self.db, YouTube(c))["pages"], 2)
        self.assertEqual(
            self.db.execute(
                "select count(*) n from media_items where kind='EMBED' and remote_url is null"
            ).fetchone()["n"],
            2,
        )

    def make_media(self):
        subprocess.run(
            [
                "ffmpeg",
                "-v",
                "error",
                "-f",
                "lavfi",
                "-i",
                "testsrc2=size=320x240:duration=1",
                "-pix_fmt",
                "yuv420p",
                str(self.root / "film.mp4"),
            ],
            check=True,
        )
        subprocess.run(
            [
                "ffmpeg",
                "-v",
                "error",
                "-i",
                str(self.root / "film.mp4"),
                "-frames:v",
                "1",
                str(self.root / "x.jpg"),
            ],
            check=True,
        )

        def row(k, items):
            return json.dumps(
                dict(
                    platform="owned",
                    account="qa",
                    post_id=k,
                    day="2025-12-12",
                    title="QA",
                    source="https://example.org",
                    category="carousel",
                    items=items,
                )
            )

        x = {"kind": "IMAGE", "id": "pic", "url": "file:x.jpg"}
        path = self.root / "file.jsonl"
        path.write_text(
            row("film", [x, dict(id="film", kind="VIDEO", url="file:film.mp4")])
            + "\n"
            + row("copy", [x])
        )
        manifest(self.db, path)

    @mock_aws
    def test_backup_and_repair(self):
        bucket().create_bucket(Bucket="vault-test")
        self.make_media()

        def run():
            with httpx.Client() as c:
                for i in range(20):
                    if not tick(self.db, c):
                        return
                self.fail("queue stuck")

        run()

        def count():
            return len(bucket().list_objects_v2(Bucket="vault-test").get("Contents", []))

        self.assertEqual(count(), 6, self.db.execute("select * from jobs").fetchall())
        self.assertTrue(self.db.execute("select 1 from issues where code='same_sha'").fetchone())
        key = "owned/2025-12/film_0.jpg"
        bucket().delete_object(Bucket="vault-test", Key=key)
        bucket().put_object(Bucket="vault-test", Key="owned/2025-12/film_1.mp4", Body=b"")
        audit(self.db, True)
        run()
        self.assertEqual(count(), 6)
        self.assertGreater(
            bucket().head_object(Bucket="vault-test", Key="owned/2025-12/film_1.mp4")["ContentLength"], 0
        )
        self.assertEqual(
            self.db.execute("select count(*) n from media_items where status='ready'").fetchone()["n"], 3
        )
        self.assertFalse(
            self.db.execute("select * from issues where code='asset' and resolved_at is null").fetchone()
        )
        (self.root / "track.srt").write_text("1\n00:00:00,123 --> 00:00:00,852\n테스트\n")
        subtitle(self.db, self.root / "track.srt", "owned:film", "ko")
        with TestClient(api) as client:
            self.assertEqual(client.get("/v1/catalog/cues").json()[0]["ms"], 123)
            self.assertEqual(
                client.get("/v1/assets/owned:film/0/original", follow_redirects=False).status_code, 307
            )
            (self.root / "grants").write_text("{}")
            self.assertEqual(
                client.get("/v1/assets/owned:film/0/original", follow_redirects=False).status_code, 404
            )

    def test_profile(self):
        self.make_media()
        with TestClient(api) as client:
            self.assertEqual(client.get("/v1/me").status_code, 401)
            uid = uuid.uuid4()
            api.dependency_overrides[user] = lambda: uid
            try:
                event = dict(
                    event_id=str(uuid.uuid4()),
                    post="owned:film",
                    action="watch",
                    occurred_at="2024-07-31T16:00:00Z",
                )
                self.assertEqual(client.post("/v1/me/events", json=[event, event]).status_code, 200)
                me = client.get("/v1/me").json()
                self.assertEqual((me["replay"][0]["month"], me["replay"][0]["watches"]), ("2024-08", 1))
                uid = uuid.uuid4()
                self.assertEqual(client.get("/v1/me").json()["marks"], [])
            finally:
                api.dependency_overrides.clear()

    def test_block_untrusted(self):
        for src in ["http://localhost", "https://127.0.0.1", "https://fbcdn.net.other.invalid"]:
            with self.assertRaises(ValueError):
                check_url(src)

    def test_bilingual_mentions_are_not_cast(self):
        from vault.app.db import mentions

        self.assertEqual(list(mentions("#ChaeWon #채원 #연지 #ShiOn #시온")), ["S20", "S21"])
        self.assertEqual(list(mentions("#ChaeWon #채원이 #연지")), [])

    def test_reconcile_after_late_permission(self):
        grants = self.root / "grants"
        grants.write_text("{}")
        self.make_media()
        self.assertEqual(
            self.db.execute("select count(*) n from jobs where task='fetch'").fetchone()["n"], 0
        )
        grants.write_text(
            json.dumps(
                {
                    "owned:film": self.grant,
                    "owned:copy": dict(self.grant, expires="2001-01-01T00:00:00Z"),
                }
            )
        )
        audit(self.db)
        rows = self.db.execute("select post from jobs where task='fetch'").fetchall()
        self.assertEqual(rows, [{"post": "owned:film"}])
        self.assertEqual(
            self.db.execute("select count(*) n from media_items where status='pending'").fetchone()["n"],
            2,
        )
        self.db.execute("insert into chapters values('owned:copy',0,990,'ko','Private caption','local')")
        with TestClient(api) as client:
            self.assertEqual(client.get("/v1/catalog/cues").json(), [])
            self.assertEqual(len(client.get("/v1/catalog/video").json()), 1)

    def test_poster_similarity(self):
        from vault.app.worker import duplicate

        self.make_media()
        self.db.execute("""update media_items set phash=0::bigint::bit(64),sha256='different',status='ready',
            storage_url='old',thumbnail_url='thumb',size_bytes=12 where post='owned:copy'""")
        duplicate(self.db, "owned:film", 0, "0" * 60 + "1111", "other")
        self.assertFalse(self.db.execute("select * from issues where code='phash_match'").fetchone())
        duplicate(self.db, "owned:film", 0, "0" * 61 + "111", "other")
        self.assertTrue(self.db.execute("select * from issues where code='phash_match'").fetchone())

    @mock_aws
    def test_forbidden_then_refresh(self):
        import vault.app.worker as worker

        bucket().create_bucket(Bucket="vault-test")
        self.make_media()
        self.db.execute("delete from jobs")
        requests = []

        def req(request):
            url = str(request.url)
            requests.append(url)
            if "media.invalid/old" in url:
                return httpx.Response(403)
            if "media.invalid/fresh" in url:
                return httpx.Response(200, content=(self.root / "x.jpg").read_bytes())
            x = dict(
                id="100",
                permalink="https://www.instagram.com/p/NEW01/",
                media_type="IMAGE",
                timestamp="2025-06-01T00:00:00Z",
                media_url="https://media.invalid/"
                + ("old" if request.url.path.endswith("/media") else "fresh"),
            )
            return httpx.Response(200, json={"data": [x]} if request.url.path.endswith("/media") else x)

        with (
            httpx.Client(transport=httpx.MockTransport(req)) as c,
            patch.object(worker, "check_url", lambda u: u),
        ):
            scan(self.db, Instagram(c))
            tick(self.db, c)
        self.assertEqual(
            self.db.execute("select status from media_items where post='instagram:NEW01'").fetchone()[
                "status"
            ],
            "ready",
        )
        self.assertEqual(len(requests), 4)
