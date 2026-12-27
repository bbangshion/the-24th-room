import hashlib
import ipaddress
import json
import os
import random
import socket
import subprocess
import tempfile
import time
import uuid
from functools import lru_cache
from pathlib import Path
from urllib.parse import urlsplit

import boto3
import httpx
import imagehash
from boto3.s3.transfer import TransferConfig
from botocore.config import Config
from botocore.exceptions import ClientError
from PIL import Image, ImageOps

from .db import issue, queue
from .sync import Instagram, RemoteError, delay, granted, permissions, upsert

MAX = int(os.getenv("MAX_MEDIA_BYTES", str(2 * 1024**3)))
BLOCK = 1024 * 512
Image.MAX_IMAGE_PIXELS = 48_000_000


@lru_cache
def bucket():
    return boto3.client(
        "s3",
        endpoint_url=os.getenv("S3_ENDPOINT") or None,
        region_name=os.getenv("AWS_REGION", "auto"),
        config=Config(
            signature_version="s3v4",
            retries={"mode": "standard", "max_attempts": 5},
            connect_timeout=8,
            read_timeout=60,
            request_checksum_calculation="when_required",
            response_checksum_validation="when_required",
        ),
    )


def check_url(url):
    u = urlsplit(url)
    h = u.hostname or ""
    allowed = {"cdninstagram.com", "fbcdn.net"} | {
        z.strip().lower() for z in os.getenv("MEDIA_HOSTS", "").split(",") if z.strip()
    }
    if (
        u.scheme != "https"
        or u.username
        or u.password
        or u.port not in (443, None)
        or not any(h == x or h.endswith("." + x) for x in allowed)
    ):
        raise ValueError("untrusted media URL")
    if any(h == x or h.endswith("." + x) for x in ("youtube.com", "googlevideo.com", "youtu.be")):
        raise ValueError("embed only")
    for a in socket.getaddrinfo(h, 443, type=socket.SOCK_STREAM):
        if not ipaddress.ip_address(a[4][0]).is_global:
            raise ValueError("non-public address")
    return url


def copy_stream(chunks, path, limit):
    n = 0
    digest = hashlib.sha256()
    with path.open("wb") as f:
        for chunk in chunks:
            n += len(chunk)
            if n > limit:
                raise ValueError("size limit")
            f.write(chunk)
            digest.update(chunk)
    if n == 0:
        raise RemoteError("zero_bytes")
    return n, digest.hexdigest()


def download(client, url, path, limit):
    if not url:
        raise RemoteError("missing_url")
    if url.startswith("file:"):
        root = Path(os.environ["IMPORT_ROOT"]).resolve(strict=True)
        p = (root / url[5:]).resolve(strict=True)
        if not p.is_relative_to(root) or not p.is_file():
            raise ValueError("file outside import root")
        with p.open("rb") as f:
            return copy_stream(iter(lambda: f.read(BLOCK), b""), path, limit)
    for i in range(5):
        try:
            with client.stream("GET", check_url(url), follow_redirects=False, timeout=45) as r:
                if r.status_code in (429, 500, 502, 503, 504):
                    wait = delay(r, i)
                    if i == 4:
                        raise RemoteError(r.status_code, wait)
                elif r.status_code != 200:
                    raise RemoteError(r.status_code)
                else:
                    if int(r.headers.get("content-length", 0)) > limit:
                        raise ValueError("size limit")
                    return copy_stream(r.iter_bytes(BLOCK), path, limit)
        except httpx.TransportError:
            if i == 4:
                raise
            wait = 2**i + random.random()
        time.sleep(wait)


def photo(source, target):
    with Image.open(source) as im:
        ext = {"JPEG": "jpg", "WEBP": "webp", "PNG": "png"}[im.format]
        if im.width * im.height > 48_000_000:
            raise ValueError("image too large")
        im = ImageOps.exif_transpose(im).convert("RGB")
        ph = str(imagehash.phash(im))
        im.thumbnail((1280, 1280), Image.Resampling.LANCZOS)
        im.save(target, "WEBP", quality=90)
    return ext, bin(int(ph, 16))[2:].zfill(64)


def video(client, master, preview, tmp, thumb):
    meta = json.loads(
        subprocess.check_output(
            [
                "ffprobe",
                "-v",
                "error",
                "-protocol_whitelist",
                "file",
                "-f",
                "mov",
                "-show_entries",
                "format=duration:stream=codec_type,width,height",
                "-of",
                "json",
                str(master),
            ],
            timeout=30,
            stderr=subprocess.DEVNULL,
        )
    )
    if (
        not any(x.get("codec_type") == "video" and x.get("width", 0) > 0 for x in meta["streams"])
        or float(meta["format"]["duration"]) <= 0
    ):
        raise ValueError("invalid MP4")
    still = tmp / "still.jpg"
    if preview:
        try:
            download(client, preview, still, 25_000_000)
            return photo(still, thumb)[1]
        except (RemoteError, OSError, ValueError, httpx.HTTPError, KeyError):
            pass
    subprocess.run(
        [
            "ffmpeg",
            "-nostdin",
            "-loglevel",
            "error",
            "-y",
            "-protocol_whitelist",
            "file",
            "-f",
            "mov",
            "-i",
            str(master),
            "-frames:v",
            "1",
            "-vf",
            "scale=1280:1280:force_original_aspect_ratio=decrease:force_divisible_by=2",
            "-q:v",
            "2",
            str(still),
        ],
        timeout=60,
        check=True,
        stderr=subprocess.DEVNULL,
    )
    return photo(still, thumb)[1]


def head(key, size=None, digest=None, deep=False):
    args = {"Bucket": os.environ["S3_BUCKET"], "Key": key}
    h = bucket().head_object(**args)
    if not h["ContentLength"] or size and h["ContentLength"] != size:
        raise RemoteError("size_mismatch")
    if digest and h["Metadata"].get("sha256") != digest:
        raise RemoteError("metadata_mismatch")
    if deep:
        sha = hashlib.sha256()
        stream = bucket().get_object(**args)["Body"]
        try:
            for chunk in stream.iter_chunks(BLOCK):
                sha.update(chunk)
        finally:
            stream.close()
        if sha.hexdigest() != (digest or h["Metadata"].get("sha256")):
            raise RemoteError("checksum_mismatch")


def upload(file, key, mime, digest):
    bucket().upload_file(
        str(file),
        os.environ["S3_BUCKET"],
        key,
        ExtraArgs={
            "ContentType": mime,
            "Metadata": {"sha256": digest},
            "CacheControl": "private, max-age=300",
        },
        Config=TransferConfig(
            multipart_threshold=8 * 1024**2, multipart_chunksize=8 * 1024**2, max_concurrency=3
        ),
    )
    head(key, file.stat().st_size, digest)


def save(db, c, p, item):
    seq = item["sequence_index"]
    post = p["id"]
    g = granted(post)
    if not g or g["reference"] != item["grant_ref"] or p["platform"] == "youtube":
        raise PermissionError("no active grant")
    if not p["published"]:
        raise ValueError("date required")
    with tempfile.TemporaryDirectory() as t:
        tmp = Path(t)
        master = tmp / "original"
        thumb = tmp / "thumb.webp"
        size, digest = download(
            c, item["remote_url"], master, MAX if item["kind"] == "VIDEO" else min(80_000_000, MAX)
        )
        if item["kind"] == "IMAGE":
            ext, ph = photo(master, thumb)
        elif item["kind"] == "VIDEO":
            ext, ph = "mp4", video(c, master, item["preview_url"], tmp, thumb)
        else:
            raise ValueError("embed")
        key = f"{p['platform']}/{p['published']:%Y-%m}/{p['post_id']}_{seq}"
        mime = {"jpg": "image/jpeg", "png": "image/png", "webp": "image/webp", "mp4": "video/mp4"}[ext]
        original = key + "." + ext
        poster = key + ".thumb.webp"
        if item["sha256"] and item["sha256"] != digest:
            issue(db, post, seq, "content_changed", "manual approval required before replacing original")
            raise ValueError("changed contents")
        if granted(post).get("reference") != item["grant_ref"]:
            raise PermissionError("expired grant")
        upload(master, original, mime, digest)
        upload(thumb, poster, "image/webp", hashlib.sha256(thumb.read_bytes()).hexdigest())
        with db.transaction():
            db.execute(
                """update media_items set storage_url=%s,thumbnail_url=%s,size_bytes=%s,sha256=%s,
              phash=%s::bit(64),mime=%s,status='ready',checked_at=now() where post=%s and sequence_index=%s""",
                (original, poster, size, digest, ph, mime, post, seq),
            )
            db.execute(
                """update issues set resolved_at=now() where post=%s and seq=%s and code in ('asset','fetch')""",
                (post, seq),
            )
            duplicate(db, post, seq, ph, digest)


def duplicate(db, post, i, ph, digest):
    # Four 16-bit bands guarantee that equal hashes or hashes differing by <=3 bits share a band.
    match = db.execute(
        """select post,sequence_index,sha256=%(sha)s as exact from media_items
       where (post,sequence_index)<>(%(post)s,%(seq)s) and status='ready' and
        (sha256=%(sha)s or (phash is not null and
         (substring(phash from 1 for 16)=substring(%(h)s::bit(64) from 1 for 16) or
          substring(phash from 17 for 16)=substring(%(h)s::bit(64) from 17 for 16) or
          substring(phash from 33 for 16)=substring(%(h)s::bit(64) from 33 for 16) or
          substring(phash from 49 for 16)=substring(%(h)s::bit(64) from 49 for 16))
          and bit_count(phash # %(h)s::bit(64))<=3))
          order by exact desc limit 1""",
        dict(post=post, seq=i, h=ph, sha=digest),
    ).fetchone()
    if match:
        issue(
            db,
            post,
            i,
            "same_sha" if match["exact"] else "phash_match",
            f"{match['post']}#{match['sequence_index']}",
        )
        queue(db, post, "duplicate", "verify duplicate, do not delete automatically", True)


def inspect(db, c, p, items, deep=False):
    post = p["id"]
    for x in items:
        seq = x["sequence_index"]
        try:
            if x["status"] == "ready":
                head(x["storage_url"], x["size_bytes"], x["sha256"], deep)
                head(x["thumbnail_url"], deep=deep)
                duplicate(db, post, seq, x["phash"], x["sha256"])
            elif (
                x["status"] == "reference"
                and x["kind"] in ("IMAGE", "VIDEO")
                and os.getenv("CHECK_REFERENCES") == "1"
            ):
                src = x["remote_url"] or x["preview_url"]
                if src and src.startswith("https://"):
                    try:
                        check_url(src)
                    except ValueError:
                        continue
                    r = c.head(src, timeout=12)
                    if r.status_code == 429:
                        raise RemoteError(429, delay(r, 0))
                    if (
                        r.status_code in (403, 404, 410)
                        or r.status_code == 200
                        and r.headers.get("content-length") == "0"
                    ):
                        raise RemoteError("zero_bytes" if r.status_code == 200 else r.status_code)
                    if r.status_code != 200:
                        continue
                else:
                    continue
            else:
                continue
            db.execute(
                "update issues set resolved_at=now() where post=%s and seq=%s and code='asset'",
                (post, seq),
            )
        except (RemoteError, ClientError) as e:
            code = (
                e.code
                if isinstance(e, RemoteError)
                else e.response["ResponseMetadata"]["HTTPStatusCode"]
            )
            if code == 429 or isinstance(code, int) and code >= 500:
                raise
            with db.transaction():
                issue(db, post, seq, "asset", code)
                if x["status"] == "ready":
                    db.execute(
                        "update media_items set status='broken' where post=%s and sequence_index=%s",
                        (post, seq),
                    )
                if granted(post) and x["grant_ref"]:
                    queue(db, post, "fetch", str(code))
                elif p["source_type"] == "graph":
                    queue(db, post, "refresh", str(code))
                else:
                    queue(db, post, "metadata", "external reference", True)
        finally:
            db.execute(
                "update media_items set checked_at=now() where post=%s and sequence_index=%s",
                (post, seq),
            )


def reconcile_grants(db):
    # Apply new approvals to previously seen items, even if no provider page has changed.
    # Never clear storage paths on revocation. Publication is also checked at request time.
    grants = permissions()
    rows = []
    for post in grants:
        if not post.startswith(("instagram:", "owned:", "photo:")):
            continue
        g = granted(post, grants)
        if g:
            rows.append((post, g["reference"], g.get("publish") is True))
    db.execute(
        "create temp table grants15(post text primary key,ref text,publish boolean) on commit drop"
    )
    if rows:
        with db.cursor().copy("copy grants15 from stdin") as out:
            for row in rows:
                out.write_row(row)
    db.execute("""update media_items i set public_ok=false where public_ok
       and not exists(select from grants15 g where g.post=i.post and g.publish and g.ref=i.grant_ref)""")
    db.execute("""update media_items i set grant_ref=g.ref,public_ok=g.publish,
       status=case when status='reference' and nullif(remote_url,'') is not null then 'pending' else status end
       from grants15 g where g.post=i.post and i.kind<>'EMBED' and i.status<>'review' and
        (i.grant_ref is distinct from g.ref or i.public_ok<>g.publish or
         (i.status='reference' and nullif(i.remote_url,'') is not null))""")
    db.execute("""update jobs j set state='queued',available=now(),attempts=0 from grants15 g where g.post=j.post
       and j.state='review' and j.task='fetch' and j.reason='PermissionError'""")


def audit(db, force=False):
    with db.transaction():
        reconcile_grants(db)
        # Delete expired provider metadata even if a later scan is interrupted.
        db.execute(
            "delete from posts where source_type='playlist' and fetched_at<now()-interval '29 days'"
        )
        db.execute(
            """update issues set resolved_at=now() where code='metadata' and resolved_at is null"""
        )
        db.execute("""insert into issues(post,seq,code,detail)
          select id,-1,'metadata',concat_ws(',',case when published is null then 'date' end,
          case when not exists(select from post_members m where m.post=p.id) then 'cast' end,
          case when expected is null or expected<>a.n then 'children' end,
          case when title='' then 'title' end,case when a.missing then 'source' end)
          from posts p cross join lateral (select count(*) n,bool_or(kind='IMAGE' and coalesce(remote_url,preview_url) is null
           or kind='VIDEO' and remote_url is null) missing from media_items where post=p.id)a
          where published is null or expected is null or expected<>a.n or a.missing or title='' or
          not exists(select from post_members m where m.post=p.id)
          on conflict(post,seq,code) do update set detail=excluded.detail,detected_at=now(),resolved_at=null""")
        db.execute("""delete from jobs j where task='metadata' and reason='incomplete fields' and not exists
                    (select from issues where post=j.post and code='metadata' and resolved_at is null)""")
        db.execute("""insert into jobs(post,task,reason,state)
           select post,'metadata','incomplete fields','review' from issues where code='metadata' and resolved_at is null
           on conflict do nothing""")
        db.execute("""insert into jobs(post,task,reason)
           select distinct post,'fetch','incomplete backup' from media_items where status in ('pending','broken')
           or status='ready' and (storage_url='' or thumbnail_url='') on conflict do nothing""")
        db.execute(
            """insert into jobs(post,task,reason)
           select distinct post,'inspect','scheduled' from media_items where (status='ready' or
             (%s and status='reference' and kind in ('IMAGE','VIDEO'))) and (%s or checked_at is null or checked_at<now()-interval '24 hours')
           on conflict do nothing""",
            (os.getenv("CHECK_REFERENCES") == "1", force),
        )
        db.execute("""insert into jobs(post,task,reason)
           select distinct p.id,'refresh','missing original' from posts p join media_items i on p.id=i.post
           where p.source_type='graph' and nullif(i.remote_url,'') is null and p.fetched_at<now()-interval '1 day'
           on conflict do nothing""")


def process(db, c, job):
    post = job["post"]
    p = db.execute("select * from posts where id=%s", (post,)).fetchone()
    if not p:
        return

    def rows():
        return db.execute(
            "select * from media_items where post=%s order by sequence_index", (post,)
        ).fetchall()

    if job["task"] == "inspect":
        inspect(db, c, p, rows(), os.getenv("DEEP_VERIFY") == "1")
        return

    def refresh():
        ig = Instagram(c)
        if ig.account != p["account_id"]:
            raise ValueError("wrong account")
        data = ig.fresh(p["provider_id"])
        if data["post_id"] != p["post_id"]:
            raise ValueError("wrong permalink")
        with db.transaction():
            upsert(db, "instagram", ig.account, ig.official, data)

    if job["task"] == "refresh":
        refresh()
        return
    failures = []
    refreshed = False
    for x in rows():
        if x["status"] not in ("pending", "broken") and not (
            x["status"] == "ready" and not (x["storage_url"] and x["thumbnail_url"])
        ):
            continue
        try:
            try:
                save(db, c, p, x)
            except RemoteError as e:
                if p["source_type"] != "graph" or e.code not in (403, 404, 410, "missing_url"):
                    raise
                if not refreshed:
                    refresh()
                    refreshed = True
                current = rows()[x["sequence_index"]]
                if current["status"] == "review" or current["child_id"] != x["child_id"]:
                    raise ValueError("order changed")
                save(db, c, p, current)
        except Exception as e:
            issue(db, post, x["sequence_index"], "fetch", getattr(e, "code", type(e).__name__))
            failures.append(e)
    if failures:
        raise max(failures, key=lambda e: getattr(e, "wait", 0))


def tick(db, c):
    lease = uuid.uuid4()
    job = db.execute(
        """with due as (select post,task from jobs where state in ('queued','leased')
       and available<=now() order by case task when 'fetch' then 0 when 'refresh' then 1 else 2 end,available
       for update skip locked limit 1)
       update jobs j set lease=%s,state='leased',available=now()+interval '15 minutes'
       from due where j.task=due.task and j.post=due.post returning j.*""",
        (lease,),
    ).fetchone()
    if not job:
        return False
    post = job["post"]
    db.execute("select pg_advisory_lock(hashtextextended(%s,1))", (post,))
    try:
        if not db.execute("select 1 from jobs where lease=%s", (lease,)).fetchone():
            return True
        process(db, c, job)
        db.execute("delete from jobs where lease=%s", (lease,))
    except Exception as e:
        n = job["attempts"] + 1
        state = (
            "review" if isinstance(e, (ValueError, PermissionError)) else "dead" if n >= 8 else "queued"
        )
        wait = max(getattr(e, "wait", 0), min(3600, 10 * 2**n) + random.random())
        db.execute(
            """update jobs set state=%s,attempts=%s,available=now()+%s*interval '1 second',
           reason=%s,lease=null where lease=%s""",
            (state, n, wait, str(getattr(e, "code", type(e).__name__)), lease),
        )
    finally:
        db.execute("select pg_advisory_unlock(hashtextextended(%s,1))", (post,))
    return True
