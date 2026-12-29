"""The buy and sell rules, in one place for every Python script.

Everything shown to users goes through signal_log.py, which keeps published
markers fixed. Changing anything here needs a new RULE number and an entry in
CHANGES; signal_log.py refuses to run otherwise once markers are published.

  buy   low    the lowest close in 120 sessions, after a deep fall from the 120-session high
  sell  over   the highest close in 250 sessions, after a steep climb from the 120-session low

Deep means three times the stock's own monthly volatility and steep four times, so
a utility and a chip maker are judged alike. A stock that falls while the market does not
often keeps falling: unless the S&P 500 is itself well below its 120-session high,
a buy needs a fall of four times.

A stock in an up-trend rarely gets that low, so its buys ask for less: the lowest
close in 60 sessions and a fall of three times, or of 30% (for the most volatile
stocks three times would be far more than that), once the market has slipped 3%.
While the market sits near its high these buys need four times as well: the stock
falling alone is often the end of its up-trend.

The same side then stays quiet for a while,
unless the price moves clearly beyond the last marker; a buy held back by the
market condition starts that quiet period too. A signal uses only prices up to
its own day.

Chosen on data up to 2023-10-31 for two things together: markers sit near real
lows and highs, and obvious lows and highs are not missed. Results and rejected
alternatives are in research/signals/signal-position.md.
"""
from __future__ import annotations

import math

RULE = "1"             # number of the rule version below
# Shown on the signals page: version, first session it applies to, and what changed.
# "" stands for signal_log.START. Later versions never touch earlier sessions.
CHANGES = [
    {"v": "1", "from": "", "text": {
        "en": "Rules set. Signals from this day on are recorded and never changed.",
        "zh-TW": "規則定稿。此日起的訊號都會存檔，不再更改。",
        "ja": "ルールを確定。この日以降のシグナルは記録し、変更しません。",
        "ko": "규칙 확정. 이날부터의 신호는 기록되며 변경되지 않습니다.",
        "de": "Regeln festgelegt. Signale ab diesem Tag werden gespeichert und nie geändert.",
        "fr": "Règles fixées. Les signaux à partir de ce jour sont enregistrés et jamais modifiés.",
        "nl": "Regels vastgelegd. Signalen vanaf deze dag worden bewaard en nooit gewijzigd.",
        "es": "Reglas fijadas. Las señales desde este día se guardan y no se modifican."}},
]

SPAN = 120             # sessions behind the fall and the climb
LOW, HIGH = 120, 250   # a buy needs the lowest close in LOW sessions, a sell the highest in HIGH
MOVE = 3.0             # size of the fall before a buy, in monthly volatilities
CLIMB = 4.0            # size of the climb before a sell
ALONE = 4.0            # size of the fall when the market is not down with the stock
DIP = 0.06             # the market is down when SPY is this far below its SPAN-session high
UP_LOW = 60            # in an up-trend a buy needs the lowest close in this many sessions
UP_DIP = 0.03          # DIP for buys in an up-trend; from there a fall of MOVE is enough ...
UP_FALL, UP_MIN = 0.30, 2.0          # ... or one of 30% and 2 volatilities
UP_FURTHER = 0.7       # FURTHER for buys in an up-trend
TREND, RISE = 200, 60  # up-trend: the 200-day average is above where it was 60 sessions ago, after a new HIGH-session high within SPAN
Z20 = {"buy": 0.8, "sell": 0.5}      # distance beyond the 20-day average, in monthly volatilities
QUIET = {"buy": 60, "sell": 60}      # sessions before the same side may signal again ...
FURTHER = {"buy": 1.5, "sell": 2.0}  # ... unless price is this many volatilities beyond the last marker
APART = 10             # and even then more than this many sessions later
VOL = 126              # sessions behind the volatility estimate
WARMUP = 253           # sessions of history needed before the first signal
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


KIND = {"buy": "low", "sell": "over"}


def market_fall(spy):
    """Per SPY close: how far the market is below its recent high, 0.06 for 6%."""
    seen = [-math.inf] * (SPAN - 1) + list(spy)          # the first sessions use what there is
    return [1 - x / h for x, h in zip(spy, rolling(seen, SPAN, True)[SPAN - 1:])]


def signals(c, market, kept=None, done=-1):
    """{"buy": [index], "sell": [index], "kind": {index: kind}, "z": [stretch]}

    `market` is market_fall() for each session (signal_log.rule fills it in).
    Sessions up to index `done` were decided before: their markers are exactly
    `kept` ({"buy": [index], "sell": [index]}), and the rule only decides later ones."""
    n = len(c)
    out = {"buy": [], "sell": [], "kind": {}, "z": [None] * n}
    fixed = {}
    for side in KIND:
        for i in (kept or {}).get(side, []):
            out[side].append(i)
            out["kind"][i] = KIND[side]
            fixed[i] = side
    if n <= WARMUP or min(c) <= 0:
        return out
    lc = [math.log(x) for x in c]
    ma = sma(lc, 20)
    top, bottom = rolling(lc, SPAN, True), rolling(lc, SPAN, False)
    low, high = rolling(lc, LOW, False), rolling(lc, HIGH, True)
    low_up, trend = rolling(lc, UP_LOW, False), sma(lc, TREND)
    r = [0.0] + [lc[i] - lc[i - 1] for i in range(1, n)]
    m1, m2 = sma(r, VOL), sma([x * x for x in r], VOL)
    last = {}
    for i in range(WARMUP, n):
        vol = math.sqrt(max(m2[i] - m1[i] ** 2, 1e-8) * 21)
        z = out["z"][i] = (lc[i] - ma[i]) / vol
        if i in fixed:
            last[fixed[i]] = i
            continue
        fall = top[i] - lc[i]
        up = i >= TREND + RISE - 1 and trend[i] > trend[i - RISE] and top[i] >= high[i]
        slipped = market[i] >= UP_DIP and fall >= UP_MIN * vol and 1 - math.exp(-fall) >= UP_FALL
        pullback = up and lc[i] <= low_up[i] and (fall >= MOVE * vol or slipped)
        if z < -Z20["buy"] and (pullback or lc[i] <= low[i] and fall >= MOVE * vol):
            side, sign = "buy", -1
        elif lc[i] >= high[i] and z > Z20["sell"] and lc[i] - bottom[i] >= CLIMB * vol:
            side, sign = "sell", 1
        else:
            continue
        if side in last:
            gap, further = i - last[side], sign * (lc[i] - lc[last[side]])
            if gap <= QUIET[side] and (gap <= APART or further < (UP_FURTHER if side == "buy" and up else FURTHER[side]) * vol):
                continue
        held = side == "buy" and market[i] < (UP_DIP if pullback else DIP) and fall < ALONE * vol
        if held:
            last[side] = i
        elif i > done:
            out[side].append(i)
            out["kind"][i] = KIND[side]
            last[side] = i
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
