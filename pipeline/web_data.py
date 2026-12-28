"""The browser's copies of the data files: only what a page draws, as small as it goes.

The .json files keep everything for the other scripts and for verify.py. What every visitor
downloads first is written here, so a field reaches the page only when it is listed.

write(name) turns site/data/{name}.json into {name}.js. Usage: python3 pipeline/web_data.py   (all of them)
"""
from __future__ import annotations

import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import SITE_DATA  # noqa: E402

STOCK = ("t", "n", "s", "g", "cap", "px", "chg", "pos52")
ONE_DECIMAL = ("r1m", "r3m", "r12m")
LEVELS = "0123456789abcdefghijklmnopqrstuvwxyz"


def shape(pts):
    """A sparkline as one character a point, low 0 to high z: it is drawn 24 pixels tall."""
    v = [p[1] if isinstance(p, list) else p for p in pts or []]
    if len(v) < 2:
        return ""
    lo, hi = min(v), max(v)
    k = [round((x - lo) / (hi - lo) * 35) if hi > lo else 18 for x in v]
    if k[0] == k[-1] and v[0] != v[-1]:       # its colour is read off the two ends
        fell = v[0] > v[-1]
        if fell and k[0] < 35:
            k[0] += 1
        elif fell:
            k[-1] -= 1
        elif k[-1] < 35:
            k[-1] += 1
        else:
            k[0] -= 1
    return "".join(LEVELS[x] for x in k)


def stock(r):
    out = {k: r[k] for k in STOCK if r.get(k) is not None}
    out |= {k: round(r[k], 1) for k in ONE_DECIMAL if r.get(k) is not None}
    return out | {"spark": shape(r.get("spark"))}


def js(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)


def pack(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":"))


def write(name):
    with open(os.path.join(SITE_DATA, f"{name}.json"), encoding="utf-8") as f:
        d = json.load(f)
    if name == "screener":
        s = d["stocks"]
        ids = {n: i for i, n in enumerate(sorted({r["ind"] for r in s if r.get("ind")}), 1)}
        d = {"as_of": d["as_of"], "rules": d["rules"], "stocks": [stock(r) | ({"i": ids[r["ind"]]} if r.get("ind") else {}) for r in s],
             "breadth": {"above": sum((r.get("d200") or 0) > 0 for r in s),
                         "aged": sum(r.get("d200") is not None for r in s),      # listed long enough for the average
                         "high": sum(r.get("dd52") is not None and r["dd52"] >= -5 for r in s),
                         "low": sum(r.get("rsi") is not None and r["rsi"] < 30 for r in s)}}
    elif name == "extra_rows":
        d = {"reddit": d["reddit"], "categories": d["categories"], "rows": [stock(r) for r in d["rows"]]}
    elif name == "sectors":
        for k in ("sectors", "industries"):
            d[k] = [r | {"spark": shape(r.get("spark"))} for r in d[k]]
    elif name == "global":
        for r in d["markets"] + d["fx"]:      # the long series load with the market opened
            js(os.path.join(SITE_DATA, "global", f"{r['id']}.js"),
               f"(window.DIPGOD_GLOBAL_SERIES=window.DIPGOD_GLOBAL_SERIES||{{}})[{pack(r['id'])}]={pack(r.pop('series'))};")
            r["spark"] = shape(r.get("spark"))
    elif name == "catalog":
        for i in d["indicators"]:             # real values: the zones are drawn on them
            i["spark"] = [p[1] for p in i["spark"]]
    js(os.path.join(SITE_DATA, f"{name}.js"), f"window.{NAMES[name]}={pack(d)};")


NAMES = {"screener": "DIPGOD_SCREENER", "extra_rows": "DIPGOD_EXTRA", "sectors": "DIPGOD_SECTORS",
         "global": "DIPGOD_GLOBAL", "catalog": "DIPGOD_CATALOG"}


if __name__ == "__main__":
    for n in NAMES:
        write(n)
        print(f"web {n}: {os.path.getsize(os.path.join(SITE_DATA, n + '.js')) / 1024:.0f} KB")
