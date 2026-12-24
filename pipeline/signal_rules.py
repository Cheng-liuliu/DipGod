"""The buy and sell rules, in one place for every Python script.

site/assets/app.js holds the only other copy; change both together.

  buy   strong   beat the S&P 500 by 40 points over the past year (the latest
                 month left out), above the 200-day average, at least 5% under
                 the 20-day high, and today's close moves back above the 5-day
                 average
  sell  over     overheated and turning down      (thresholds frozen per stock
        weak     stalling near the high             in signal_params.json)
        exit     below the 200-day average with the one-year lead gone

Chosen on data up to 2023-10-31, then checked once on later data. The reasons
and the rejected alternatives are in research/signals/trend-pullback.md.
"""
from __future__ import annotations

import bisect
import math

BUY = dict(rs=40.0, dip=-5.0, d200=0.0)
EXIT = dict(rs=0.0, d200=0.0)
SELL = dict(rsiP=73, pos52=78, d200=5, exRsi=58, exDD=-12, sellD5=0.0)
COOL_TREND = 20        # sessions, for "strong" and "exit"
COOL_SELL = 10         # default for "over" / "weak"; frozen per stock
WARMUP = 253           # the one-year comparison needs 252 earlier sessions
COST = 0.30            # percent, one round trip


def sma(v, n):
    out, s = [None] * len(v), 0.0
    for i, x in enumerate(v):
        s += x
        if i >= n:
            s -= v[i - n]
        if i >= n - 1:
            out[i] = s / n
    return out


def rsi_w(v, n=14):
    out = [None] * len(v)
    if len(v) <= n:
        return out
    g = l = 0.0
    for i in range(1, n + 1):
        ch = v[i] - v[i - 1]
        g += max(ch, 0.0)
        l += max(-ch, 0.0)
    ag, al = g / n, l / n
    out[n] = 100.0 if al == 0 else 100 - 100 / (1 + ag / al)
    for i in range(n + 1, len(v)):
        ch = v[i] - v[i - 1]
        ag = (ag * (n - 1) + max(ch, 0.0)) / n
        al = (al * (n - 1) + max(-ch, 0.0)) / n
        out[i] = 100.0 if al == 0 else 100 - 100 / (1 + ag / al)
    return out


def rolling(v, n, is_max):
    """Rolling max/min with a monotonic deque, O(n)."""
    out, dq, head = [None] * len(v), [], 0
    for i, x in enumerate(v):
        while len(dq) > head and (v[dq[-1]] <= x if is_max else v[dq[-1]] >= x):
            dq.pop()
        dq.append(i)
        if dq[head] <= i - n:
            head += 1
        if i >= n - 1:
            out[i] = v[dq[head]]
    return out


def r1(x):
    """JavaScript's Math.round(x * 10) / 10 (Python rounds halves to even)."""
    return math.floor(x * 10 + 0.5) / 10


def rel_strength(dates, c, bmap):
    """Return over the year ending a month ago, minus the S&P 500's, in points."""
    out = [None] * len(c)
    for i in range(252, len(c)):
        a, b = bmap.get(dates[i - 252]), bmap.get(dates[i - 21])
        if a and b and c[i - 252] > 0:
            out[i] = (c[i - 21] / c[i - 252] - b / a) * 100
    return out


def live_fields(dates, c, bmap):
    """What the browser needs, on top of the usual columns, to judge today."""
    n = len(c)
    ma5, ma200 = sma(c, 5), sma(c, 200)
    rs = rel_strength(dates, c, bmap)

    def off(ma, i):
        return round((c[i] / ma[i] - 1) * 100, 2) if ma[i] else None

    def rnd(x):
        return None if x is None else round(x, 2)
    return {"rs12": rnd(rs[-1]), "rs12p": rnd(rs[-2]), "d5p": off(ma5, n - 2),
            "d200p": off(ma200, n - 2),
            "offHigh": round((c[-1] / max(c[-20:]) - 1) * 100, 2)}


def rules_for(params, ticker):
    """The frozen sell thresholds and cooldown of one stock."""
    rec = params["stocks"].get(ticker)
    preset = params["preset_names"][rec[0]] if rec else params["defaults"]["preset"]
    p = params["presets"][preset]
    return dict(p["sell"]), (rec[1] if rec else p.get("cooldown") or COOL_SELL)


def signals(dates, c, bmap, sell=SELL, cool=COOL_SELL):
    """{"buy": [index], "sell": [index]} plus the kind of each, one per episode."""
    n = len(c)
    ma5, ma200, rsi = sma(c, 5), sma(c, 200), rsi_w(c)
    hi20, hi252, lo252 = rolling(c, 20, True), rolling(c, 252, True), rolling(c, 252, False)
    rs = rel_strength(dates, c, bmap)
    seen, rsi_p = [], [None] * n
    for i, x in enumerate(rsi):
        if x is not None:
            k = bisect.bisect_left(seen, x)
            seen.insert(k, x)
            rsi_p[i] = r1(k / (len(seen) - 1) * 100) if len(seen) > 1 else 50
    out = {"buy": [], "sell": [], "kind": {}}
    last = {"buy": -99, "sell": -99, "exit": -99}
    was_gone = False
    for i in range(WARMUP - 1, n):
        d200 = (c[i] / ma200[i] - 1) * 100
        gone = rs[i] is not None and rs[i] < EXIT["rs"] and d200 < EXIT["d200"]
        fresh, was_gone = gone and not was_gone, gone
        if i < WARMUP:
            continue
        if (i - last["buy"] > COOL_TREND and rs[i] is not None and rs[i] > BUY["rs"]
                and d200 > BUY["d200"] and (c[i] / hi20[i] - 1) * 100 <= BUY["dip"]
                and c[i] > ma5[i] and c[i - 1] <= ma5[i - 1]):
            out["buy"].append(i)
            out["kind"][i] = "strong"
            last["buy"] = i
        kind = None
        if fresh and i - last["exit"] > COOL_TREND:
            kind, last["exit"] = "exit", i
        if (i - last["sell"] > cool and c[i] < c[i - 1]
                and (c[i] / ma5[i] - 1) * 100 <= sell["sellD5"]):
            pos = (c[i] - lo252[i]) / (hi252[i] - lo252[i]) * 100 if hi252[i] > lo252[i] else 50
            over = rsi_p[i] >= sell["rsiP"] and pos >= sell["pos52"] and d200 >= sell["d200"]
            weak = r1(rsi[i]) >= sell["exRsi"] and (c[i] / hi252[i] - 1) * 100 >= sell["exDD"]
            if over or weak:
                kind, last["sell"] = kind or ("over" if over else "weak"), i
        if kind:
            out["sell"].append(i)
            out["kind"][i] = kind
    return out


def trades(dates, c, bmap, buys, sells, start="", end="9999"):
    """Buy at the close after a buy signal, sell at the close after the next
    sell signal, one position at a time, costs included. A position still open
    is valued at the last close, so unsold losers are not left out.
    -> [(entry index, return %, return minus S&P 500 %, sessions held, open)]"""
    stop = len(c) - 1
    while stop > 0 and dates[stop] > end:
        stop -= 1
    out, free, k = [], 0, 0
    for b in buys:
        e = b + 1
        if b < free or dates[b] < start or e >= stop:
            continue
        while k < len(sells) and sells[k] <= b:
            k += 1
        x = sells[k] + 1 if k < len(sells) else stop + 1
        still_open = x > stop
        x = min(x, stop)
        if x <= e:            # sold on the very next session: nothing was held
            continue
        r = (c[x] / c[e] - 1) * 100
        m0, m1 = bmap.get(dates[e]), bmap.get(dates[x])
        if m0 and m1 and -95 < r < 1000:
            out.append((b, r - COST, r - COST - (m1 / m0 - 1) * 100, x - e, still_open))
        free = x
    return out
