"""Operator-only CSV with public permalinks and no credentials or temporary CDN URLs."""

import csv
import sys
from urllib.parse import urlsplit


def report(db, out=sys.stdout):
    sql = """select p.platform,p.id,p.published,p.source,p.category,p.source_type,
      p.expected,agg.n,agg.ready,agg.without_url,
      array_to_string(array(select m.member from post_members m where m.post=p.id order by member),' ') as cast_ids,
      array_to_string(array(select m.member from post_mentions m where m.post=p.id order by member),' ') as mentions,
      array_to_string(array(select distinct i.code from issues i where i.post=p.id and i.resolved_at is null order by i.code),' ') as flags
      from posts p cross join lateral (select count(*) n,count(*) filter(where status='ready') ready,
        count(*) filter(where kind<>'EMBED' and not coalesce(length(remote_url)>0,false) and not coalesce(length(storage_url)>0,false)) without_url
        from media_items where post=p.id) agg
      order by p.platform,p.published desc nulls last,p.id"""
    w = csv.writer(out, lineterminator="\n")
    w.writerow(
        [
            "플랫폼",
            "게시물 키",
            "게시일 KST",
            "출처",
            "형식",
            "수집원",
            "확정 항목 수",
            "등록 항목 수",
            "보관 완료 수",
            "원본 경로 없음",
            "구성 대조 필요",
            "출연 태그",
            "공식 글 한영 태그",
            "점검 항목",
        ]
    )
    with db.transaction(), db.cursor(name="coverage15") as cur:
        cur.execute(sql)
        for x in cur:
            u = urlsplit(x["source"])
            link = (
                u._replace(
                    query=u.query if u.hostname == "www.youtube.com" else "", fragment=""
                ).geturl()
                if u.scheme == "https"
                else ""
            )
            fields = [
                x["platform"],
                x["id"],
                x["published"],
                link,
                x["category"],
                x["source_type"],
                x["expected"],
                x["n"],
                x["ready"],
                x["without_url"],
                int(x["expected"] != x["n"]),
                x["cast_ids"],
                x["mentions"],
                x["flags"],
            ]
            w.writerow(
                [
                    "'" + s if isinstance(s, str) and s.lstrip().startswith(("=", "+", "-", "@")) else s
                    for s in fields
                ]
            )
