"""Tell Bing, Yandex, Naver, Seznam and Yep which pages changed (https://www.indexnow.org).

A page counts as changed when it is new in the sitemap or its lastmod moved. The first release
that carries the key file sends every page. The key is public by design: it is the name and the
content of the one 32-character .txt file in site/.

Usage: python3 pipeline/indexnow.py before old.json     before publishing: remember the live sitemap
       python3 pipeline/indexnow.py submit old.json     after publishing: send what changed
"""
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

SITE_URL = (os.environ.get("SITE_URL") or "https://dipgod.com").rstrip("/")
ROW = re.compile(r"<loc>([^<]+)</loc><lastmod>([^<]+)</lastmod>")


def key():
    found = [p.stem for p in (Path(__file__).resolve().parent.parent / "site").glob("*.txt") if re.fullmatch(r"[0-9a-f]{32}", p.stem)]
    if len(found) != 1:
        sys.exit(f"indexnow: expected one key file in site/, found {len(found)}")
    return found[0]


def get(path):
    """The live file, past any cache; None when it is not there."""
    req = urllib.request.Request(f"{SITE_URL}/{path}?t={time.time_ns()}", headers={"User-Agent": "Mozilla/5.0"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.read().decode("utf-8")
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return None
        raise


def changed(old, new):
    return [url for url, day in new.items() if old.get(url) != day]


def submit(k, urls):
    body = json.dumps({"host": SITE_URL.split("//")[1], "key": k, "keyLocation": f"{SITE_URL}/{k}.txt", "urlList": urls})
    req = urllib.request.Request("https://api.indexnow.org/indexnow", body.encode(), {"Content-Type": "application/json; charset=utf-8"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.status                           # 200 accepted, 202 accepted and the key is being checked


def main(step, path):
    k = key()
    if step == "before":
        old = dict(ROW.findall(get("sitemap.xml") or "")) if (get(f"{k}.txt") or "").strip() == k else {}
        Path(path).write_text(json.dumps(old))
        return print(f"indexnow: {len(old)} pages known before this release")
    for _ in range(10):                           # a new release takes a moment to reach every server
        if (get(f"{k}.txt") or "").strip() == k:
            break
        time.sleep(15)
    else:
        sys.exit("indexnow: the key file is not live")
    urls = changed(json.loads(Path(path).read_text()), dict(ROW.findall(get("sitemap.xml") or "")))
    print(f"indexnow: {len(urls)} changed pages, HTTP {submit(k, urls)}" if urls else "indexnow: nothing changed")


if __name__ == "__main__":
    if len(sys.argv) != 3 or sys.argv[1] not in ("before", "submit"):
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
