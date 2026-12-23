#!/usr/bin/env python3
"""파워교육컨설팅 채널 피드 허브 — feed.json 생성기.

네이버 블로그 RSS + 유튜브 채널 RSS를 읽어 hub/feed.json 을 갱신한다.
GitHub Actions(.github/workflows/update-hub-feed.yml)에서 하루 3회 실행되며,
로컬에서는 `python3 scripts/fetch_hub_feed.py` 로 실행한다.

- 실패(네트워크 오류 등) 시 기존 feed.json 을 유지하고 exit code 1.
- 한쪽 채널만 실패하면 성공한 쪽만으로 갱신하고, 실패는 feeds 블록에 남긴다.
"""
from __future__ import annotations

import email.utils
import html
import json
import re
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone, timedelta
from pathlib import Path
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parent.parent
HUB = ROOT / "hub"
SOURCES = HUB / "sources.json"
OUT = HUB / "feed.json"
KST = timezone(timedelta(hours=9))
UA = "Mozilla/5.0 (compatible; PECHubFeed/1.0; +https://powereduc-kr.github.io/hub/)"


def fetch(url: str, tries: int = 3, timeout: int = 25) -> bytes:
    last: Exception | None = None
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/xml,text/xml,*/*"})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except Exception as e:  # noqa: BLE001
            last = e
            time.sleep(2 * (i + 1))
    assert last is not None
    raise last


def clean(text: str | None) -> str:
    if not text:
        return ""
    text = re.sub(r"<[^>]+>", " ", text)
    text = html.unescape(text)
    return re.sub(r"\s+", " ", text).strip()


def iso_kst(dt: datetime) -> str:
    return dt.astimezone(KST).isoformat(timespec="seconds")


def parse_blog(xml_bytes: bytes, cfg: dict) -> list[dict]:
    root = ET.fromstring(xml_bytes)
    ch = root.find("channel")
    if ch is None:
        return []
    items: list[dict] = []
    for it in ch.findall("item"):
        link = (it.findtext("link") or "").strip()
        url = re.sub(r"\?.*$", "", link)
        if not url:
            continue
        pub = it.findtext("pubDate") or ""
        try:
            dt = email.utils.parsedate_to_datetime(pub)
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=KST)
            date = iso_kst(dt)
        except Exception:  # noqa: BLE001
            date = ""
        desc_html = it.findtext("description") or ""
        imgs = re.findall(r'<img[^>]+src="([^"]+)"', desc_html)
        thumb = html.unescape(imgs[0]) if imgs else ""
        items.append(
            {
                "id": "blog-" + (it.findtext("guid") or url).rstrip("/").split("/")[-1],
                "type": "blog",
                "source": cfg.get("name", "블로그"),
                "title": clean(it.findtext("title")),
                "url": url,
                "date": date,
                "thumb": thumb,
                "summary": clean(desc_html)[:200],
                "tag": clean(it.findtext("category")),
            }
        )
    return items


def parse_youtube(xml_bytes: bytes, cfg: dict) -> list[dict]:
    ns = {"a": "http://www.w3.org/2005/Atom", "m": "http://search.yahoo.com/mrss/"}
    root = ET.fromstring(xml_bytes)
    items: list[dict] = []
    for e in root.findall("a:entry", ns):
        vid = e.findtext("{http://www.youtube.com/xml/schemas/2015}videoId") or ""
        link_el = e.find("a:link", ns)
        href = link_el.attrib.get("href", "") if link_el is not None else ""
        url = f"https://www.youtube.com/watch?v={vid}" if vid else href
        if not url:
            continue
        published = e.findtext("a:published", namespaces=ns) or ""
        try:
            dt = datetime.fromisoformat(published.replace("Z", "+00:00"))
            date = iso_kst(dt)
        except Exception:  # noqa: BLE001
            date = ""
        group = e.find("m:group", ns)
        thumb = ""
        desc = ""
        if group is not None:
            thumbs = group.findall("m:thumbnail", ns)
            if thumbs:
                thumb = thumbs[0].attrib.get("url", "")
            desc = clean(group.findtext("m:description", namespaces=ns))
        items.append(
            {
                "id": "yt-" + (vid or url),
                "type": "youtube",
                "source": cfg.get("name", "유튜브"),
                "title": clean(e.findtext("a:title", namespaces=ns)),
                "url": url,
                "date": date,
                "thumb": thumb,
                "summary": desc[:200],
                "tag": "영상",
            }
        )
    return items


def main() -> int:
    sources = json.loads(SOURCES.read_text(encoding="utf-8"))
    items: list[dict] = []
    status: dict[str, dict] = {}

    prev = None
    if OUT.exists():
        try:
            prev = json.loads(OUT.read_text(encoding="utf-8"))
        except Exception:  # noqa: BLE001
            prev = None
    prev_items = prev.get("items", []) if isinstance(prev, dict) else []

    for key, parser in (("blog", parse_blog), ("youtube", parse_youtube)):
        cfg = sources.get(key) or {}
        try:
            data = fetch(cfg["rss"])
            got = parser(data, cfg)
            items.extend(got)
            status[key] = {"ok": True, "count": len(got)}
        except Exception as e:  # noqa: BLE001
            kept = [i for i in prev_items if i.get("type") == key]
            items.extend(kept)
            status[key] = {"ok": False, "error": f"{type(e).__name__}: {e}", "preserved": len(kept)}

    if not items:
        print("모든 채널 수집 실패 — feed.json 을 갱신하지 않습니다.", file=sys.stderr)
        return 1

    items.sort(key=lambda x: x.get("date") or "", reverse=True)

    # 새 글이 없으면 파일을 그대로 둔다(불필요한 커밋 방지).
    signature = lambda xs: [(i.get("id"), i.get("title"), i.get("date")) for i in xs]  # noqa: E731
    if prev and signature(prev_items) == signature(items[:80]):
        print(f"변경 없음 — feed.json 유지 (총 {len(prev_items)}건)")
        if any(not v.get("ok") for v in status.values()):
            print(f"일부 채널 실패(기존 항목 보존): {status}", file=sys.stderr)
            return 1
        return 0

    feed = {
        "updated": iso_kst(datetime.now(KST)),
        "counts": {
            "blog": sum(1 for i in items if i["type"] == "blog"),
            "youtube": sum(1 for i in items if i["type"] == "youtube"),
            "total": len(items),
        },
        "feeds": status,
        "channels": {
            "blog": {k: sources["blog"][k] for k in ("name", "label", "url", "handle", "note") if k in sources["blog"]},
            "youtube": {k: sources["youtube"][k] for k in ("name", "label", "url", "handle", "note") if k in sources["youtube"]},
            "instagram": sources.get("instagram", {}),
            "store": sources.get("store", {}),
            "place": sources.get("place", []),
            "band": sources.get("band", {}),
        },
        "items": items[:80],
    }
    OUT.write_text(json.dumps(feed, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"feed.json 갱신 — 총 {len(feed['items'])}건 (블로그 {feed['counts']['blog']} · 유튜브 {feed['counts']['youtube']})")
    if any(not v.get("ok") for v in status.values()):
        print(f"일부 채널 실패: {status}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
