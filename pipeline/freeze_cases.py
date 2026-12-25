"""Past cases that the Learn articles show: chart patterns, deep falls, yield curve
inversions and sector years. The past does not change, so this runs by hand after
editing a list below, and the result is kept in the repository.

    python3 pipeline/freeze_cases.py
"""
import bisect
import csv
import datetime as dt
import json
import os

import patterns
import pxstore
from build_content import NBER, ROOT, daily

OUT = os.path.join(ROOT, "pipeline", "content", "cases.json")
PATTERNS = {     # two that reached their target, then one that failed
    "cup": [("NFLX", "2024-09-17"), ("AMZN", "2023-05-16"), ("DIS", "2017-12-15")],
    "ihs": [("ASML", "2022-11-08"), ("BKNG", "2020-04-14"), ("PYPL", "2024-01-19")],
    "dbot": [("NVDA", "2017-05-10"), ("AMD", "2023-11-03"), ("QCOM", "2021-06-30")],
    "atri": [("NVDA", "2021-08-20"), ("AAPL", "2019-09-05"), ("JNJ", "2021-07-23")],
    "flag": [("TSLA", "2020-04-07"), ("PLTR", "2025-05-13"), ("NFLX", "2026-04-08")],
    "hs": [("NVO", "2024-09-30"), ("DELL", "2025-01-13"), ("GOOGL", "2026-03-24")],
    "dtop": [("TSLA", "2022-09-29"), ("SNAP", "2024-07-17"), ("JPM", "2019-08-14")],
    "dtri": [("ROKU", "2022-01-05"), ("BA", "2022-03-04"), ("SBUX", "2023-08-23")],
}
FALLS = [("AAPL", "2018-12-19"), ("NVDA", "2020-03-12"), ("TSLA", "2020-03-09"), ("NFLX", "2022-01-21"), ("META", "2022-02-03"),
         ("AMZN", "2022-04-29"), ("PYPL", "2021-11-09"), ("NKE", "2022-03-08"), ("GOOGL", "2022-09-13"), ("AAPL", "2025-04-08")]
SECTORS = "XLK XLC XLY XLF XLI XLB XLE XLV XLP XLU XLRE SPY".split()


def px(t):
    return pxstore.read(os.path.join(patterns.PX, f"{t}.js"))


def pattern_case(k, t, day):
    rows = px(t)
    c = [r[1] for r in rows]
    i, _, pts, lvl = next(f for f in patterns.find(c) if f[1] == k and rows[f[0]][0] == day)
    goal, fail = patterns.aims(c, i, k, pts, lvl)
    a, z = max(0, pts[0][0] - 6), min(len(c), i + 61)
    path = c[i + 1:z]
    return {"t": t, "d": day, "x": [p - a for p, _ in pts] + [i - a], "c": [float(f"{v:.5g}") for v in c[a:z]], "level": round(lvl, 3),
            "goal": round(goal, 3), "fail": round(fail, 3), "hit": patterns.race(c, i, goal, fail),
            "best": round(((max if goal > fail else min)(path) / c[i] - 1) * 100, 1), "end": round((path[-1] / c[i] - 1) * 100, 1)}


def fall_case(t, day):
    rows = px(t)
    i = next(k for k, r in enumerate(rows) if r[0] == day)
    c, now = [r[1] for r in rows], rows[i][1]
    return {"t": t, "d": day, "off": round((now / max(c[:i + 1]) - 1) * 100), "low": round((min(c[i:i + 253]) / now - 1) * 100),
            "m3": round((c[i + 63] / now - 1) * 100), "m12": round((c[i + 252] / now - 1) * 100)}


def inversions():
    with open(os.path.join(ROOT, "data", "raw", "panic", "spx.csv"), encoding="utf-8") as f:
        spx = [(r["date"], float(r["close"])) for r in csv.DictReader(f)]
    days = [d for d, _ in spx]
    at = lambda d: spx[bisect.bisect_right(days, d) - 1][1]  # noqa: E731
    out = []
    for d, v in daily("t10y2y"):
        if v < 0:
            if not out or (dt.date.fromisoformat(d) - dt.date.fromisoformat(out[-1]["z"])).days > 365:
                out.append({"d": d, "z": d})
            out[-1]["z"] = d
    for e in out:
        year = dt.date.fromisoformat(e["d"]) + dt.timedelta(365)
        e["m12"] = round((at(year.isoformat()) / at(e["d"]) - 1) * 100)
        e["rec"] = next((a for a, _ in NBER if a > e["d"][:7]), None)
    return out


def sector_years():
    out = {}
    for t in SECTORS:
        with open(os.path.join(ROOT, "data", "raw", "sector_etf", f"{t}.json"), encoding="utf-8") as f:
            r = json.load(f)["chart"]["result"][0]
        last = {}
        for ts, v in zip(r["timestamp"], r["indicators"]["adjclose"][0]["adjclose"]):
            if v:
                last[dt.datetime.fromtimestamp(ts, dt.timezone.utc).year] = v
        out[t] = {y: round((last[y] / last[y - 1] - 1) * 100, 1) for y in sorted(last) if y - 1 in last and y < max(last)}
    return out


if __name__ == "__main__":
    data = {"patterns": {k: [pattern_case(k, *x) for x in v] for k, v in PATTERNS.items()},
            "falls": [fall_case(*x) for x in FALLS], "inversions": inversions(), "sector_years": sector_years()}
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(data, f, separators=(",", ":"))
    print(f"cases: {os.path.getsize(OUT) // 1024} KB")
