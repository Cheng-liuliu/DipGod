"""Long index history for the research page: every month, every year, and what followed notable days.

Output: site/data/history.{json,js}, one entry per index in data/raw/panic:
  start, m    first month and every month-end close since, without gaps (the last one is today's)
  years       [year, return %, deepest fall inside the year %]
  events      [{k, n, last, fwd: {"1m": [median %, share that rose %]}, list: [[date, 1m, 3m, 6m, 12m]]}]
Closing prices without dividends. An event counts once a month at most, so one crash is
not twenty cases; "any" is every session, the yardstick for the rest.

Usage: python3 pipeline/build_history.py   (after fetch_panic)
"""
from __future__ import annotations

import json
import os
import statistics
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_extra import HORIZONS, raw_cboe  # noqa: E402
from build_panic import MARKETS, RAW  # noqa: E402
from common import SITE_DATA, csv_series, save_json, sma  # noqa: E402

GAP = 21


def months(px):
    end = {}
    for d, v in px:
        end[d[:7]] = v
    y, m = map(int, px[0][0].split("-")[:2])
    out, last = [], px[-1][0][:7]
    while f"{y}-{m:02d}" <= last:
        out.append(end[f"{y}-{m:02d}"])            # a KeyError here means the source lost a month
        y, m = (y, m + 1) if m < 12 else (y + 1, 1)
    return out


def years(px):
    out, prev, by = [], None, {}
    for d, v in px:
        by.setdefault(d[:4], []).append(v)
    for y, vals in by.items():
        if prev:
            top, worst = prev, 0.0
            for v in vals:
                top = max(top, v)
                worst = min(worst, v / top - 1)
            out.append([int(y), round((vals[-1] / prev - 1) * 100, 2), round(worst * 100, 2)])
        prev = vals[-1]
    return out


def tests(d, c, vix):
    """{event: test of session i}; each looks at nothing later than that session."""
    n, m50, m200 = len(c), sma(c, 50), sma(c, 200)
    chg = [0.0] + [b / a - 1 for a, b in zip(c, c[1:])]
    top, high_at, dd = c[0], [0] * n, [0.0] * n
    for i in range(n):
        if c[i] >= top:
            top = c[i]
        dd[i] = c[i] / top - 1
        high_at[i] = i if c[i] == top else high_at[i - 1]
    v = [vix.get(x) for x in d]

    def cross(a, b, i):
        return i > 0 and a[i - 1] is not None and b[i - 1] is not None and a[i] > b[i] and a[i - 1] <= b[i - 1]
    return {
        "drop3": lambda i: chg[i] <= -.03,
        "gain3": lambda i: chg[i] >= .03,
        "down5": lambda i: i >= 5 and all(x < 0 for x in chg[i - 4:i + 1]),
        "week5": lambda i: i >= 5 and c[i] / c[i - 5] - 1 <= -.05,
        "off10": lambda i: i > 0 and dd[i] <= -.10 < dd[i - 1] and min(dd[high_at[i]:i]) > -.10,
        "off20": lambda i: i > 0 and dd[i] <= -.20 < dd[i - 1] and min(dd[high_at[i]:i]) > -.20,
        "high": lambda i: i >= 126 and high_at[i] == i and i - high_at[i - 1] >= 126,
        "golden": lambda i: cross(m50, m200, i),
        "death": lambda i: cross(m200, m50, i),
        "vix30": lambda i: i > 0 and v[i] is not None and v[i - 1] is not None and v[i] >= 30 > v[i - 1],
    }


def events(px, vix):
    d, c = [x[0] for x in px], [x[1] for x in px]
    n = len(c)

    def after(i):
        return [round((c[i + h] / c[i] - 1) * 100, 1) if i + h < n else None for _, h in HORIZONS]

    def summary(k, rows, dates):
        fwd = {}
        for j, (key, _) in enumerate(HORIZONS):
            r = [x[j] for x in rows if x[j] is not None]
            fwd[key] = [round(statistics.median(r), 1), round(sum(x > 0 for x in r) / len(r) * 100)] if len(r) >= 5 else None
        return {"k": k, "n": len(rows), "last": dates[-1] if dates else None, "fwd": fwd}
    out = [summary("any", [after(i) for i in range(n)], [])]
    for k, test in tests(d, c, vix).items():
        hits = []
        for i in range(n):
            if test(i) and (not hits or i - hits[-1] > GAP):
                hits.append(i)
        rows = [after(i) for i in hits]
        out.append(summary(k, rows, [d[i] for i in hits]) | {"list": [[d[i], *r] for i, r in zip(hits, rows)][::-1]})
    return out


def main():
    vix, markets = dict(raw_cboe("VIX")), []
    for key, name, _ in MARKETS:
        with open(os.path.join(RAW, f"{key}.csv"), encoding="utf-8") as f:
            px = [[d, v] for d, v in csv_series(f.read()) if v and v > 0]
        markets.append({"k": key, "name": name, "start": px[0][0][:7], "as_of": px[-1][0],
                        "m": [float(f"{v:.6g}") for v in months(px)], "years": years(px), "events": events(px, vix)})
    out = {"markets": markets}
    save_json(os.path.join(SITE_DATA, "history.json"), out)
    with open(os.path.join(SITE_DATA, "history.js"), "w", encoding="utf-8") as f:
        f.write("window.DIPGOD_HISTORY=" + json.dumps(out, separators=(",", ":")) + ";")
    for m in markets:
        print(f"  {m['k']} {m['start']} → {m['as_of']}  {len(m['years'])} years  "
              + " ".join(f"{e['k']}:{e['n']}" for e in m["events"]))


if __name__ == "__main__":
    main()
