"""Past cases that the Learn articles show: chart patterns, deep falls, yield curve
inversions and sector years. The past does not change, so this runs by hand after
editing a list below, and the result is kept in the repository.

    python3 pipeline/freeze_cases.py            everything
    python3 pipeline/freeze_cases.py trades     only this part
"""
import bisect
import csv
import datetime as dt
import json
import os
import sys

import patterns
import pxstore
from fetch_extra import GLOBAL_SYMBOLS as MARKETS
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

# From SEC filings: stock, day filed, dollars, who, role. The price runs from the first close after the filing,
# when anyone could have read it. Insider trades are Form 4; the funds' are the 13F that first showed the position.
BUYS = [("PANW", "2026-03-27", 9999705, "Nikesh Arora", "ceo"), ("MU", "2026-01-15", 7821723, "Teyin Liu", "director"), ("OSCR", "2026-04-07", 11920000, "Mark Bertolini", "ceo"),
        ("LUMN", "2025-08-07", 501360, "Kathleen Johnson", "ceo"), ("LSCC", "2025-11-10", 1892115, "Ford Tamer", "ceo"), ("LLY", "2025-08-12", 1052265, "David Ricks", "ceo")]
SALES = [("SMR", "2025-09-23", 200678996, "Fluor Corp", "owner"), ("MSTR", "2025-08-11", 7406250, "Andrew Kang", "cfo"), ("CRWV", "2026-05-28", 106347482, "Jack Cogen", "director")]
FUNDS = [("NVDA", "2023-02-14", 85187198, "Stanley Druckenmiller", ""), ("NVDA", "2023-05-15", 41665500, "David Tepper", ""), ("META", "2023-11-14", 330231000, "Dan Loeb", ""),
         ("GOOGL", "2023-05-15", 1065906130, "Bill Ackman", ""), ("HLT", "2019-02-14", 786029000, "Bill Ackman", ""), ("AMZN", "2019-05-15", 860637000, "Warren Buffett", "")]

# The falls of the S&P 500 of 15% or more in the past ten years: name, peak, low
WORLD = [("Rate hikes", "2018-09-20", "2018-12-24"), ("Covid", "2020-02-19", "2020-03-23"), ("Inflation", "2022-01-03", "2022-10-12"), ("Tariffs", "2025-02-19", "2025-04-08")]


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


def trade_case(t, day, value, who, role, n):
    """The price from 40 trading days before a filing to n days after it."""
    rows = px(t)
    i = bisect.bisect_right([r[0] for r in rows], day)
    a, step = max(0, i - 40), 3 if n > 200 else 2
    keep = sorted(set(range(i, a - 1, -step)) | set(range(i, i + n, step)) | {i + n})
    return {"t": t, "d": day, "v": value, "who": who, "role": role, "x": keep.index(i), "c": [float(f"{rows[k][1]:.5g}") for k in keep],
            "end": round((rows[i + n][1] / rows[i][1] - 1) * 100, 1)}


def trades():
    return {"buys": [trade_case(*x, 126) for x in BUYS], "sales": [trade_case(*x, 126) for x in SALES], "funds": [trade_case(*x, 252) for x in FUNDS]}


def world_falls():
    """Each market's change while the S&P 500 went from its peak to its low, in per cent and in its own currency."""
    rows = {}
    for k, sym in MARKETS.items():
        with open(os.path.join(ROOT, "data", "raw", "yahoo_extra", f"{sym.replace('^', '_')}.json"), encoding="utf-8") as f:
            r = json.load(f)["chart"]["result"][0]
        px = [(dt.datetime.fromtimestamp(t, dt.timezone.utc).date().isoformat(), c) for t, c in zip(r["timestamp"], r["indicators"]["quote"][0]["close"]) if c]
        days = [d for d, _ in px]
        got = []
        for _, a, b in WORLD:
            i, j = (bisect.bisect_right(days, d) - 1 for d in (a, b))
            assert all((dt.date.fromisoformat(d) - dt.date.fromisoformat(days[n])).days < 6 for d, n in ((a, i), (b, j))), (k, days[i], days[j])
            got.append(round((px[j][1] / px[i][1] - 1) * 100, 1))
        rows[k] = got
    return {"falls": WORLD, "rows": rows}


if __name__ == "__main__":
    parts = {"patterns": lambda: {k: [pattern_case(k, *x) for x in v] for k, v in PATTERNS.items()}, "falls": lambda: [fall_case(*x) for x in FALLS],
             "inversions": inversions, "sector_years": sector_years, "trades": trades, "world_falls": world_falls}
    data = {}
    if sys.argv[1:]:
        with open(OUT, encoding="utf-8") as f:
            data = json.load(f)
    data |= {k: f() for k, f in parts.items() if k in sys.argv[1:] or not sys.argv[1:]}
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(data, f, separators=(",", ":"))
    print(f"cases: {os.path.getsize(OUT) // 1024} KB")
