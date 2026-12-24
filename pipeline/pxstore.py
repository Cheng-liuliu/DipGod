"""Single-copy price store: day-offset encoding, readable by Python and the browser.

One file per ticker, living at site/data/px/{T}.js, is the *only* copy of the
price history. The browser loads it with a <script> tag; the build pipeline
reads the same file by stripping the assignment wrapper.

Format
    window.DIPGOD_PX=window.DIPGOD_PX||{};
    window.DIPGOD_PX["AAPL"]={"b":"2016-01-04","d":[0,1,2,4],"c":[...],"v":[...]};

  b  base date (first session), ISO
  d  session offsets in calendar days from b (integers, ~3.5 chars vs 11)
  c  split-adjusted close, 2 decimals
  v  volume in thousands (ratios only need relative size)
  s  [[buy indexes], [sell indexes]], added by signal_log.py

That is roughly 45 KB per stock for ten years, against ~130 KB when the same
data was stored twice with full ISO dates.
"""
from __future__ import annotations

import datetime
import glob
import json
import os
import re
import sys

PREFIX = 'window.DIPGOD_PX=window.DIPGOD_PX||{};'
_ASSIGN = re.compile(r'window\.DIPGOD_PX\["([^"]+)"\]=')


def _d(s):
    return datetime.date.fromisoformat(s)


def encode(rows):
    """rows: [(YYYY-MM-DD, close, volume)] sorted ascending -> compact dict."""
    if not rows:
        return None
    base = _d(rows[0][0])
    d, c, v = [], [], []
    for day, close, vol in rows:
        px = float(close)
        if px <= 0:            # a sub-cent quote rounded to zero would break returns
            continue
        d.append((_d(day) - base).days)
        c.append(round(px, 2) if px >= 1 else round(px, 4))
        v.append(int(round(float(vol) / 1000.0)))
    if not d:
        return None
    return {"b": rows[0][0], "d": d, "c": c, "v": v}


def decode(obj):
    """compact dict -> [(YYYY-MM-DD, close, volume)] ascending."""
    if not obj or "b" not in obj:
        return []
    base = _d(obj["b"])
    d, c, v = obj.get("d") or [], obj.get("c") or [], obj.get("v") or []
    out = []
    for i, off in enumerate(d):
        if i >= len(c):
            break
        out.append(((base + datetime.timedelta(days=int(off))).isoformat(),
                    float(c[i]), float(v[i]) * 1000.0 if i < len(v) else 0.0))
    return out


def write_js(path, ticker, rows):
    obj = encode(rows)
    if not obj:
        return False
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(PREFIX)
        f.write('window.DIPGOD_PX["' + ticker + '"]=')
        json.dump(obj, f, separators=(",", ":"))
        f.write(";")
    return True


def read(path):
    """Read a .js price file (or a plain .json fallback) into rows."""
    if not os.path.exists(path):
        return []
    try:
        with open(path, encoding="utf-8") as f:
            raw = f.read()
    except OSError:
        return []
    m = _ASSIGN.search(raw)
    if m:
        body = raw[m.end():].rstrip().rstrip(";")
        try:
            return decode(json.loads(body))
        except json.JSONDecodeError:
            return []
    try:
        js = json.loads(raw)
    except json.JSONDecodeError:
        return []
    if isinstance(js, dict) and "b" in js:
        return decode(js)
    # legacy: {"t","d":[dates],"c":[...],"v":[...]}
    if isinstance(js, dict) and js.get("d") and isinstance(js["d"][0], str):
        c = js.get("c") or []
        v = js.get("v") or []
        return [(js["d"][i], float(c[i]),
                 float(v[i]) if i < len(v) and v[i] else 0.0)
                for i in range(min(len(js["d"]), len(c)))]
    return []


def merge(old, new):
    """Stored rows plus the new days, or None when the whole series was re-based.

    A day has one closing price: the first one stored. A later, slightly
    different quote for the same day never replaces it (volume may still fill
    in). Only a split changes stored closes. It shows as two or more overlapping
    days off by over 1%, or one day off by over 20%; the caller then refetches.
    """
    rows = {r[0]: r for r in old}
    off = [abs(c / rows[d][1] - 1) for d, c, _ in new
           if d in rows and abs(c - rows[d][1]) > max(0.01, rows[d][1] * 0.01)]
    if len(off) > 1 or any(x > 0.2 for x in off):
        return None
    for d, c, v in new:
        rows[d] = (d, rows[d][1], max(v, rows[d][2])) if d in rows else (d, c, v)
    return [rows[d] for d in sorted(rows)]


def write_marks(path, marks):
    """Store the buy and sell markers next to the prices they belong to:
    "s":[[buy indexes],[sell indexes]]. The fetchers rewrite the file without
    them, so indexes never outlive their prices. The file time stays, because
    the fetchers read it as the time of the last price check."""
    with open(path, encoding="utf-8") as f:
        raw = f.read()
    m = _ASSIGN.search(raw)
    obj = json.loads(raw[m.end():].rstrip().rstrip(";"))
    if obj.get("s") == marks:
        return False
    obj["s"] = marks
    st = os.stat(path)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        f.write(raw[:m.end()])
        json.dump(obj, f, separators=(",", ":"))
        f.write(";")
    os.utime(tmp, (st.st_atime, st.st_mtime))
    os.replace(tmp, path)
    return True


def last_date(path):
    rows = read(path)
    return rows[-1][0] if rows else None


OLD_NAMES, NEW_NAME = ("SIGNALYST_", "SIGNALREGIME_"), "DIPGOD_"


def migrate(root):
    """Rewrite data files that still carry the pre-rename (2026-12) global names.

    CI restores site/data/px from a cache written before the rename. read()
    would treat those files as empty and the browser would never see them.
    Only the wrapper before the data can hold the name, so files already
    migrated are skipped after reading their first bytes.
    """
    n = 0
    for path in glob.glob(os.path.join(root, "**", "*.js"), recursive=True):
        with open(path, encoding="utf-8") as f:
            head = f.read(200)
            old = next((o for o in OLD_NAMES if o in head), None)
            if not old:
                continue
            f.seek(0)
            text = f.read()
        tmp = path + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            f.write(text.replace(old, NEW_NAME))
        os.replace(tmp, path)
        n += 1
    return n


if __name__ == "__main__" and sys.argv[1:] == ["--migrate"]:
    here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    print(f"px store: {migrate(os.path.join(here, 'site', 'data'))} files moved to the new name")
