"""Chart patterns: which stocks have just completed one, and what followed every past one.

Works on closing prices. Swing points come from a zigzag whose reversal size follows the stock's
own volatility, and a pattern counts on the day the close breaks its level, using nothing later than
that day. The limits below are the textbook ones, set once before any result was looked at.

Each break has two targets, half a pattern height and a full one past it, and has failed half a
height the other way. Nearer targets are reached more often, on random days too: the two levels
say what to expect, they are not an edge (research/signals/pattern-targets.md).

Output: site/data/patterns.{json,js}
Usage:  python3 pipeline/patterns.py [--n 400]
"""
from __future__ import annotations

import argparse
import json
import math
import os
import random
import statistics
import sys
from multiprocessing import Pool

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pxstore  # noqa: E402
from common import SITE_DATA, save_json  # noqa: E402

PX = os.path.join(SITE_DATA, "px")
BUY = ("cup", "ihs", "dbot", "atri", "flag")
SELL = ("hs", "dtop", "dtri")
HOLD = (20, 60)            # sessions after the break
RECENT = 10                # a break stays on the page for two weeks
TALL = (.02, .8)           # pattern heights, as a share of the price, that give a usable target
SPAN = 60                  # a target further off than the stock's normal move over this many sessions is not listed
GAP = 20                   # the same pattern again within a month is the same event
DRAWS = 20                 # random days each past break is compared with
CTX = {}


def swings(c):
    """Yields (day, confirmed pivots so far). A pivot is [index, price, +1 high / -1 low]."""
    piv, side, ext = [], 0, 0
    lr = [0.0] + [math.log(b / a) for a, b in zip(c, c[1:])]
    s2 = 0.0
    for i, x in enumerate(c):
        s2 += lr[i] ** 2 - (lr[i - 60] ** 2 if i >= 60 else 0)
        thr = min(.12, max(.04, 3 * math.sqrt(max(s2, 0) / min(i + 1, 60))))
        if side >= 0 and x > c[ext] or side <= 0 and x < c[ext]:
            if side or i == 0:
                ext = i
        if side == 0:
            if abs(x / c[0] - 1) > thr:
                side, ext = (1 if x > c[0] else -1), i
        elif side == 1 and x < c[ext] * (1 - thr):
            piv.append([ext, c[ext], 1])
            side, ext = -1, i
        elif side == -1 and x > c[ext] * (1 + thr):
            piv.append([ext, c[ext], -1])
            side, ext = 1, i
        yield i, piv


def near(a, b, tol):
    return abs(a / b - 1) <= tol


def bullish(c, i, piv):
    """The pattern completed by day i's close above the last swing high, or None."""
    if len(piv) < 4 or piv[-1][2] != -1:
        return None
    h0, l1, h1, l2 = piv[-4:]
    lvl = max(h0[1], h1[1])
    if i - l2[0] > 60:
        return None

    def broke(level, since):
        return c[i] > level and max(c[since:i]) <= level

    if len(piv) >= 6:                                       # shoulder, head, shoulder upside down
        l0 = piv[-5]
        if broke(lvl, l2[0]) and l1[1] < l0[1] * .95 and l1[1] < l2[1] * .95 and near(l0[1], l2[1], .07) and \
                near(h0[1], h1[1], .06) and 20 <= i - l0[0] <= 200 and piv[-6][1] > lvl * 1.08:
            return "ihs", [l0, h0, l1, h1, l2], lvl
    up = h1[1] / l1[1] - 1
    cup = h1[0] - h0[0]
    if broke(lvl, l2[0]) and near(h0[1], h1[1], .05) and 35 <= cup <= 260 and .12 <= 1 - l1[1] / lvl <= .45 and \
            l2[1] > (lvl + l1[1]) / 2 and i - h1[0] <= max(10, cup // 3):
        return "cup", [h0, l1, h1, l2], lvl
    if broke(lvl, l2[0]) and near(h0[1], h1[1], .025) and l2[1] > l1[1] * 1.03 and l1[1] < lvl * .94 and 20 <= i - h0[0] <= 130:
        return "atri", [h0, l1, h1, l2], lvl
    if broke(h1[1], l2[0]):
        if near(l1[1], l2[1], .035) and up >= .08 and 15 <= l2[0] - l1[0] <= 130 and max(c[max(0, l1[0] - 120):l1[0] + 1]) > h1[1] * 1.08:
            return "dbot", [l1, h1, l2], h1[1]
        if up >= .20 and h1[0] - l1[0] <= 25 and i - h1[0] <= 25 and 1 - l2[1] / h1[1] <= up / (1 + up) / 2:
            return "flag", [l1, h1, l2], h1[1]
    return None


def bearish(c, i, piv):
    if len(piv) < 4 or piv[-1][2] != 1:
        return None
    l0, h1, l1, h2 = piv[-4:]
    lvl = min(l0[1], l1[1])
    if i - h2[0] > 60:
        return None

    def broke(level, since):
        return c[i] < level and min(c[since:i]) >= level

    if len(piv) >= 6:
        h0 = piv[-5]
        if broke(lvl, h2[0]) and h1[1] > h0[1] * 1.05 and h1[1] > h2[1] * 1.05 and near(h0[1], h2[1], .07) and \
                near(l0[1], l1[1], .06) and 20 <= i - h0[0] <= 200 and piv[-6][1] < lvl * .92:
            return "hs", [h0, l0, h1, l1, h2], lvl
    if broke(lvl, h2[0]) and near(l0[1], l1[1], .025) and h2[1] < h1[1] * .97 and h1[1] > lvl * 1.06 and 20 <= i - l0[0] <= 130:
        return "dtri", [l0, h1, l1, h2], lvl
    if broke(l1[1], h2[0]) and near(h1[1], h2[1], .035) and h1[1] / l1[1] >= 1.08 and 15 <= h2[0] - h1[0] <= 130 and \
            min(c[max(0, h1[0] - 120):h1[0] + 1]) < l1[1] * .92:
        return "dtop", [h1, l1, h2], l1[1]
    return None


def find(c):
    """Every completed pattern: [(day of the break, kind, swing points, level)]."""
    out, last = [], {}
    for i, piv in swings(c):
        hit = bullish(c, i, piv) or bearish(c, i, piv)
        if hit and i - last.get(hit[0], -99) > GAP:
            last[hit[0]] = i
            out.append((i, hit[0], [p[:2] for p in hit[1]], hit[2]))
    return out


def aims(c, i, k, pts, lvl):
    """The textbook target, one pattern height past the break, and the price half a height the
    other way at which the pattern has failed. A flag's height is the rise before it."""
    v = [p for _, p in pts]
    tall = v[1] - v[0] if k == "flag" else lvl - min(v) if k in BUY else max(v) - lvl
    if not TALL[0] < tall / c[i] < TALL[1]:
        return None
    s = 1 if k in BUY else -1
    return c[i] + s * tall, c[i] - s * tall / 2


def first(price, goal):
    """The first target: half the way to the full one."""
    return (price + goal) / 2


def reach(c):
    """Per day, the stock's normal move over SPAN sessions, as a share of the price."""
    out, s2, sq = [], 0.0, [0.0] + [math.log(b / a) ** 2 for a, b in zip(c, c[1:])]
    for i, x in enumerate(sq):
        s2 += x - (sq[i - SPAN] if i >= SPAN else 0)
        out.append(math.sqrt(max(s2, 0)))
    return out


def listed(c, far):
    """Every completed pattern with a usable target within reach (`far`): find()'s fields and aims()."""
    out = []
    for i, k, pts, lvl in find(c):
        aim = aims(c, i, k, pts, lvl)
        if aim and abs(aim[0] / c[i] - 1) <= far[i]:
            out.append((i, k, pts, lvl, aim))
    return out


def race(c, i, goal, fail):
    """Which close came first within the holding time: (1 target / -1 failure / 0 neither, sessions)."""
    s = 1 if goal > fail else -1
    for j in range(i + 1, min(len(c), i + HOLD[1] + 1)):
        if (c[j] - goal) * s >= 0:
            return 1, j - i
        if (c[j] - fail) * s <= 0:
            return -1, j - i
    return 0, min(len(c) - 1 - i, HOLD[1])


def init(bench, as_of):
    CTX.update(b=bench, as_of=as_of)


def scan(tk):
    rows = [r for r in pxstore.read(os.path.join(PX, f"{tk}.js")) if r[0] <= CTX["as_of"]]
    if len(rows) < 300 or min(r[1] for r in rows) <= 0:
        return None
    d, c, b, n = [r[0] for r in rows], [r[1] for r in rows], CTX["b"], len(rows)

    def after(i):
        """Return less the S&P 500's, bought at the close after the break."""
        e, out = i + 1, []
        for k in HOLD:
            x = e + k
            ok = x < n and d[e] in b and d[x] in b
            r = (c[x] / c[e] - 1) * 100 if ok else 0
            out.append((r, r - (b[d[x]] / b[d[e]] - 1) * 100) if ok and -95 < r < 400 else None)
        return out
    far = reach(c)
    hits = listed(c, far)

    def card(i, k, pts, lvl, aim, end):
        """What one card on the page draws: closes from just before the pattern to index `end`.
        goal1 and hit1 are the first target and what came of it, goal and hit the full one."""
        a, (goal, fail), px = max(0, pts[0][0] - 12), aim, c[:end + 1]
        near1 = first(c[i], goal)
        return {"goal1": float(f"{near1:.4g}"), "goal": float(f"{goal:.4g}"), "fail": float(f"{fail:.4g}"),
                "hit1": race(px, i, near1, fail), "hit": race(px, i, goal, fail), "t": tk, "k": k, "d": d[i], "since": round((c[end] / c[i] - 1) * 100, 2),
                "points": [[d[j], round(v, 4)] for j, v in pts] + [[d[i], round(c[i], 4)]],
                "level": [[d[pts[0][0]], round(lvl, 4)], [d[end], round(lvl, 4)]],
                "c": [float(f"{v:.4g}") for v in c[a:end + 1]], "x": [j - a for j, _ in pts] + [i - a]}
    past = [(k, d[i][:7], after(i)) for i, k, *_ in hits]
    rng = random.Random(tk)
    past += [("any", d[i][:7], after(i)) for i in range(60, n - 1) if rng.random() < .01]
    # each past break against the same target and failure distances from random days of the same stock,
    # days on which that target was within reach too: calm days would make every pattern look good
    races, pick = [], random.Random(tk + "race")
    for i, k, _, _, (goal, fail) in hits:
        if i + HOLD[1] < n:
            tall = abs(goal / c[i] - 1)
            days, row = [j for j in range(60, n - HOLD[1]) if far[j] >= tall], [k, d[i][:7]]
            days = pick.sample(days, min(DRAWS, len(days)))
            for g in (goal, first(c[i], goal)):
                rnd = [race(c, j, c[j] * g / c[i], c[j] * fail / c[i])[0] for j in days]
                row += [race(c, i, g, fail)[0], rnd.count(1) / len(rnd), rnd.count(-1) / len(rnd)]
            races.append(row)
    live, done = [], []
    if d[-1] == CTX["as_of"]:
        for i, k, pts, lvl, aim in hits:
            if i >= n - RECENT and (c[-1] > lvl if k in BUY else c[-1] < lvl):
                live.append(card(i, k, pts, lvl, aim, n - 1))
            elif 0 <= n - 1 - HOLD[1] - i < RECENT:           # every break of two weeks, 60 sessions on
                done.append(card(i, k, pts, lvl, aim, i + HOLD[1]))
    return past, live, done, races


def summarise(ev, side):
    """Share that beat the index (or, after a sell pattern, fell behind it) and the average gap,
    with a 95% range from resampling whole months, because breaks bunch up in time."""
    out = {}
    for h, k in enumerate(HOLD):
        rows = [(m, a[h][1] * side, a[h][0] * side) for m, a in ev if a[h]]
        if len(rows) < 50:
            return None
        months = {}
        for m, x, _ in rows:
            e = months.setdefault(m, [0.0, 0])
            e[0] += x
            e[1] += 1
        rng, ms, boot = random.Random(1), list(months.values()), []
        for _ in range(500):
            pick = rng.choices(ms, k=len(ms))
            boot.append(sum(a for a, _ in pick) / sum(n for _, n in pick))
        boot.sort()
        out[str(k)] = {"n": len(rows), "win": round(sum(r > 0 for _, _, r in rows) / len(rows) * 100, 1),
                       "beat": round(sum(x > 0 for _, x, _ in rows) / len(rows) * 100, 1),
                       "avg": round(statistics.mean(x for _, x, _ in rows), 2), "med": round(statistics.median(x for _, x, _ in rows), 2),
                       "ci": [round(boot[12], 2), round(boot[487], 2)]}
    return out


def odds(rows):
    """How often the target came before the failure price, next to random days. `edge` is set only
    when the gain per case (two for a target, minus one for a failure) beats the random days' in
    99% of resamplings by month: eight patterns are tested, so one would pass 95% by luck too often.
    hit1, fail1 and any1 are the same shares for the first target."""
    if len(rows) < 50:
        return None
    pct = lambda xs: round(sum(xs) / len(rows) * 100, 1)  # noqa: E731
    gain, months = {1: 2, -1: -1, 0: 0}, {}
    for m, a, up, down, *_ in rows:
        e = months.setdefault(m, [0, 0])
        e[0] += gain[a] - (2 * up - down)
        e[1] += 1
    rng, ms, boot = random.Random(1), list(months.values()), []
    for _ in range(1000):
        pick = rng.choices(ms, k=len(ms))
        boot.append(sum(a for a, _ in pick) / sum(n for _, n in pick))
    boot.sort()
    return {"n": len(rows), "hit": pct(r[1] == 1 for r in rows), "fail": pct(r[1] == -1 for r in rows),
            "any": pct(r[2] for r in rows), "any_fail": pct(r[3] for r in rows),
            "hit1": pct(r[4] == 1 for r in rows), "fail1": pct(r[4] == -1 for r in rows), "any1": pct(r[5] for r in rows),
            "ci": [round(boot[5], 3), round(boot[994], 3)], "edge": boot[5] > 0}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--n", type=int, default=0, help="sample size (0 = all)")
    n = ap.parse_args().n
    load = lambda f: json.load(open(os.path.join(SITE_DATA, f), encoding="utf-8"))  # noqa: E731
    scr, extra = load("screener.json"), load("extra_rows.json")
    tickers = [s["t"] for s in scr["stocks"]]
    etfs = [r["t"] for r in extra["rows"] if r["t"] not in set(tickers)]
    if n:
        tickers = random.Random(7).sample(tickers, min(n, len(tickers)))
    with Pool(min(4, os.cpu_count() or 1), init, (dict(scr["bench"]), scr["as_of"])) as pool:
        res = [r for r in pool.map(scan, tickers, chunksize=25) if r]
        funds = [r for r in pool.map(scan, etfs) if r]
    live, done = ([x for r in res + funds for x in r[j]] for j in (1, 2))
    events, races = {}, {}
    for past, _, _, raced in res:
        for k, m, a in past:
            events.setdefault(k, []).append((m, a))
        for k, *r in raced:
            races.setdefault(k, []).append(r)
    stats = {k: summarise(events.get(k, []), -1 if k in SELL else 1) for k in (*BUY, *SELL, "any")}
    race_stats = {k: o for k in (*BUY, *SELL) if (o := odds(races.get(k, [])))}
    for rows in (live, done):
        rows.sort(key=lambda x: x["d"], reverse=True)
    out = {"as_of": scr["as_of"], "stocks": len(res), "stats": stats, "odds": race_stats, "rows": live, "done": done}
    save_json(os.path.join(SITE_DATA, "patterns.json"), out)
    with open(os.path.join(SITE_DATA, "patterns.js"), "w", encoding="utf-8") as f:
        f.write("window.DIPGOD_PATTERNS=" + json.dumps({k: v for k, v in out.items() if k != "stats"}, ensure_ascii=False, separators=(",", ":")) + ";")
    print(f"patterns: {len(res)} stocks, {len(live)} live, {len(done)} from {HOLD[1]} sessions ago")
    for k, s in stats.items():
        print(f"  {k:5}", *(f"{h}d n={v['n']} win {v['win']} beat {v['beat']} avg {v['avg']} {v['ci']}" for h, v in (s or {}).items()), sep="  ")

    for k, o in race_stats.items():
        print(f"  {k:5} first target {o['hit1']}% (random day {o['any1']}%), full target {o['hit']}% / failed {o['fail']}%, random day {o['any']}% / {o['any_fail']}%, 99% {o['ci']}{'  EDGE' if o['edge'] else ''}")


if __name__ == "__main__":
    main()
