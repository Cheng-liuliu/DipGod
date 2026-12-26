"""What followed an indicator's past readings, for the panel each indicator opens.

study(id, points, chg, lag, market, steps) returns the two blocks stored in site/data/series/{id}.js:
  after  the market's median return and share of gains after readings in each fifth of the
         indicator's history, one reading a month so that every year weighs the same
  runs   each stay in a zone of site/assets/zones.js and what the market did from its first day
The market is the S&P 500, or Bitcoin for the crypto indicators. A reading counts from the day it
was published (`lag` days after its date), at the next close.
"""
from __future__ import annotations

import bisect
import json
import os
import statistics
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import ROOT, add_days  # noqa: E402

STOCKS, BITCOIN = (63, 126, 252), (91, 182, 365)      # 3, 6 and 12 months in sessions, and in days
TREND = {"buffett", "civpart", "debt_gdp", "btc_adr_act"}         # drift one way for decades: a fifth is an era, not a state
MIN_MONTHS, MIN_CELL, MAX_RUNS = 96, 8, 40
_zones = None


def zones(sid, pts):
    """[(level, name, is upper)], by the browser's own rules."""
    global _zones
    if _zones is None:
        js = ('const fs=require("fs"),s=fs.readFileSync("site/assets/zones.js","utf8");global.window={};eval(s);'
              'const own=s.match(/var OWN = \\(([^;]*)\\)\\.split/)[1],ids=[...s.matchAll(/(\\w+): \\[/g)].map(m=>m[1]);'
              'process.stdout.write(JSON.stringify({own:eval("("+own+")").split(" "),'
              'fixed:Object.fromEntries(ids.map(i=>[i,window.DIPGOD_ZONES.of(i).map(z=>[z.at,z.key,z.up])]))}))')
        r = subprocess.run(["node", "-e", js], capture_output=True, text=True, cwd=ROOT)
        if r.returncode:
            sys.exit("readings: node could not read zones.js\n" + r.stderr[:400])
        _zones = json.loads(r.stdout)
    if _zones["fixed"].get(sid):
        return _zones["fixed"][sid]
    v = sorted(x for _, x in month_ends(pts))
    if sid not in _zones["own"] or len(v) < 24:
        return []
    return [[v[int(len(v) * .9)], "high", True], [v[int(len(v) * .1)], "low", False]]


def month_ends(pts):
    return [p for i, p in enumerate(pts) if i + 1 == len(pts) or pts[i + 1][0][:7] != p[0][:7]]


def study(sid, pts, chg, lag, market, steps):
    days, px = [p[0] for p in market], [p[1] for p in market]

    def ahead(day):
        """Returns over the three horizons from the first close on or after publication."""
        i = bisect.bisect_left(days, add_days(day, lag) if lag else day)
        return [(px[i + n] / px[i] - 1) * 100 if i + n < len(px) else None for n in steps]

    out = {}
    if chg != "pct" and sid not in TREND:
        rows = [(v, ahead(d)) for d, v in month_ends(pts) if d >= days[0]]
        rows = [r for r in rows if r[1][0] is not None]
        if len(rows) >= MIN_MONTHS:
            v = sorted(r[0] for r in rows)
            cuts = sorted({v[len(v) * k // 5] for k in range(1, 5)} - {v[0]})
            edges = [None] + cuts + [None]

            def cells(sel):
                got = [[r[1][k] for r in sel if r[1][k] is not None] for k in range(3)]
                return [[round(statistics.median(g), 1), round(sum(x > 0 for x in g) / len(g) * 100)] if len(g) >= MIN_CELL else None for g in got]
            table = [[lo, hi, cells([r for r in rows if (lo is None or r[0] >= lo) and (hi is None or r[0] < hi)])] for lo, hi in zip(edges, edges[1:])]
            if len(table) > 2:
                out["after"] = {"rows": table, "any": cells(rows), "from": min(d for d, _ in pts if d >= days[0])[:4]}
    runs = []
    for level, key, up in zones(sid, pts):
        stays, was = [], False
        for d, v in pts:
            if (v >= level) if up else (v <= level):
                # a month outside ends a stay; shorter breaks do not
                if was or (stays and add_days(stays[-1][1], 31) >= d):
                    s = stays[-1]
                    s[1], s[2] = d, max(s[2], v) if up else min(s[2], v)
                else:
                    stays.append([d, d, v])
                was = True
            else:
                was = False
        last = pts[-1][0]
        rows = []
        for a, b, x in stays[-MAX_RUNS:]:
            r = ahead(a) if a >= days[0] else [None] * 3
            rows.append([a, None if b == last else b, round(x, 4)] + [None if r[k] is None else round(r[k], 1) for k in (0, 2)])
        if rows:
            runs.append({"at": level, "key": key, "up": up, "n": len(stays), "rows": rows[::-1]})
    if runs:
        out["runs"] = runs
    return out
