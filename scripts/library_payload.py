#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""자료실(library.js) DATA 페이로드 편집 도구

library.js 의 DATA 문자열은 다음 방식으로 감싸여 있다.
    base64( utf8_bytes XOR KEY[i % len(KEY)] )
이 스크립트는 그 값을 풀어 사람이 읽을 수 있는 JSON 으로 보여 주고,
항목을 추가한 뒤 같은 방식으로 다시 감싸 library.js 에 되돌려 쓴다.

사용법
    python3 scripts/library_payload.py list
    python3 scripts/library_payload.py add items.json     # JSON 배열(항목 목록) 또는 {"items":[...]}
    python3 scripts/library_payload.py set items.json     # DATA 전체를 파일 내용으로 교체(정렬·분류 변경용)
    python3 scripts/library_payload.py dump out.json      # 현재 DATA 를 파일로 내보내기

주의
    - KEY 값은 library.js 안의 KEY 를 그대로 읽어 쓴다(바꾸지 않는다).
    - 같은 href 가 이미 있으면 건너뛴다(중복 등록 방지).
"""
import base64
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LIB_JS = ROOT / "library" / "library.js"


def read_key_and_blob(src: str):
    key_m = re.search(r"var KEY = '([^']*)';", src)
    data_m = re.search(r"var DATA = '([^']*)';", src)
    if not key_m or not data_m:
        raise SystemExit("library.js 에서 KEY / DATA 를 찾지 못했습니다.")
    return key_m.group(1), data_m.group(1)


def unwrap(blob: str, key: str) -> dict:
    mixed = base64.b64decode(blob)
    raw = bytes(b ^ ord(key[i % len(key)]) for i, b in enumerate(mixed))
    return json.loads(raw.decode("utf-8"))


def wrap(data: dict, key: str) -> str:
    raw = json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    mixed = bytes(b ^ ord(key[i % len(key)]) for i, b in enumerate(raw))
    return base64.b64encode(mixed).decode("ascii")


def main() -> None:
    src = LIB_JS.read_text(encoding="utf-8")
    key, blob = read_key_and_blob(src)

    mode = sys.argv[1] if len(sys.argv) > 1 else "list"

    if mode == "list":
        data = unwrap(blob, key)
        print(json.dumps(data, ensure_ascii=False, indent=1))
        print("items:", len(data.get("items", [])))
        return

    if mode == "dump":
        out = Path(sys.argv[2])
        out.write_text(json.dumps(unwrap(blob, key), ensure_ascii=False, indent=1), encoding="utf-8")
        print("saved", out)
        return

    if mode == "add":
        incoming = json.loads(Path(sys.argv[2]).read_text(encoding="utf-8"))
        items = incoming["items"] if isinstance(incoming, dict) else incoming
        data = unwrap(blob, key)
        have = {(i.get("href") or "") for i in data.get("items", [])}
        added = 0
        for item in items:
            if not item.get("href") or item["href"] in have:
                continue
            data.setdefault("items", []).append(item)
            have.add(item["href"])
            added += 1
        new_blob = wrap(data, key)
        src = src.replace("var DATA = '%s';" % blob, "var DATA = '%s';" % new_blob, 1)
        LIB_JS.write_text(src, encoding="utf-8")
        print("added:", added, "total:", len(data.get("items", [])))
        return

    if mode == "set":
        data = json.loads(Path(sys.argv[2]).read_text(encoding="utf-8"))
        if not isinstance(data, dict) or "items" not in data:
            raise SystemExit("set 모드에는 {\"items\": [...]} 형태의 JSON 객체가 필요합니다.")
        new_blob = wrap(data, key)
        src = src.replace("var DATA = '%s';" % blob, "var DATA = '%s';" % new_blob, 1)
        LIB_JS.write_text(src, encoding="utf-8")
        print("replaced — items:", len(data.get("items", [])))
        return

    raise SystemExit("알 수 없는 모드: " + mode)


if __name__ == "__main__":
    main()
