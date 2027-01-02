"""How today's price-to-earnings and price-to-sales compare with the same company's last five years.

The value of the company in a past week is today's market value moved by the price and by the number of
shares. Share counts come from the quarterly reports, where a later split may or may not have been worked
in: a count that jumps is set against the splits Yahoo lists. A quarter counts from the day it can have
been public: 45 days after it ended, 75 for the one that closes a year.

data/raw/splits/{T}.json   [[date, new shares per old share]], only for companies whose count jumps
"""
from __future__ import annotations

import datetime as dt
import math
import os
import time
from concurrent.futures import ThreadPoolExecutor

import yahoo
from common import RAW, is_fresh, load_json, save_json

DIR = os.path.join(RAW, "splits")
YEARS, WEEKS = 5, 150             # the time looked at, and the weeks with a ratio it takes
_known, _failed = {}, [0]


def splits(t, recent):
    """Splits of the last years, [] for none, None when they cannot be read."""
    p = os.path.join(DIR, f"{t}.json")
    if os.path.exists(p) and (not recent or is_fresh(p, 24 * 7)):
        return load_json(p, [])
    if _failed[0] >= 8:                       # Yahoo is not answering: leave the rest for tomorrow
        return load_json(p, None)
    now = int(time.time())
    js = yahoo._json(f"/v8/finance/chart/{t}?interval=3mo&period1={now - 9 * 366 * 86400}&period2={now}&events=split")
    res = ((js or {}).get("chart") or {}).get("result")
    _failed[0] = 0 if res else _failed[0] + 1
    if not res:
        return load_json(p, None)
    rows = sorted([dt.datetime.fromtimestamp(x["date"], dt.timezone.utc).date().isoformat(), x["numerator"] / x["denominator"]]
                  for x in ((res[0].get("events") or {}).get("splits") or {}).values() if x.get("numerator") and x.get("denominator"))
    os.makedirs(DIR, exist_ok=True)
    save_json(p, rows)
    return rows


def jumps(q):
    """Ends of the quarters after which the share count changes by a third or more."""
    s = [r for r in q if r[3]]
    return [a[0] for a, b in zip(s, s[1:]) if not .74 < b[3] / a[3] < 1.35]


def prepare(todo):
    """Reads the splits of every [(ticker, quarters)] that needs them, a few at a time."""
    need = [(t, j[-1] >= q[max(0, len(q) - 5)][0]) for t, q in todo if len(q) >= 8 for j in [jumps(q)] if j]
    with ThreadPoolExecutor(6) as ex:
        _known.update(zip([t for t, _ in need], ex.map(lambda x: splits(*x), need)))


def counts(q, known, now):
    """{quarter end: shares in today's terms}, back to the first change no split explains."""
    out, ref = {}, now if known and q and any(d > q[-1][0] for d, _ in known) else None
    for end, _, _, n, _ in reversed(q):
        if not n:
            continue
        f, choice = 1.0, [1.0]
        for d, k in reversed(known):          # newest first: what a report misses are the latest splits
            if d <= end:
                break
            f *= k
            choice.append(f)
        n *= min(choice, key=lambda c: abs(math.log(n * c / ref))) if ref else 1
        if ref and not .4 < n / ref < 2.5:
            break
        out[end] = ref = n
    return out


def spread(v):
    """[low, median, high], the outermost twentieth on either side left out."""
    if len(v) < WEEKS:
        return None
    v = sorted(v)
    at = lambda p: v[round(p * (len(v) - 1))]  # noqa: E731
    return [round(at(p), 1 if v[0] > 10 else 2) for p in (.05, .5, .95)]


def ranges(t, q, px, cap, last):
    """{"pe": [low, median, high], "ps": ...} for q = [[end, revenue, profit, shares, closes a year]], an unbroken run.
    prepare() comes first."""
    if len(q) < 8 or not cap or not px or not last:
        return {}
    known = _known.get(t) if jumps(q) else []
    if known is None:
        return {}
    sh = counts(q, known, cap / last)
    if not sh:
        return {}
    newest = sh[max(sh)]
    ready = [(dt.date.fromisoformat(r[0]) + dt.timedelta(days=75 if r[4] else 45)).isoformat() for r in q]
    first = (dt.date.fromisoformat(px[-1][0]) - dt.timedelta(days=round(YEARS * 365.25))).isoformat()
    weeks = {}
    for d, c, *_ in px:
        if d >= first:
            weeks[dt.date.fromisoformat(d).isocalendar()[:2]] = (d, c)
    pe, ps = [], []
    for d, c in weeks.values():
        k = sum(x <= d for x in ready) - 1
        if k < 3:
            continue
        n = next((sh[q[i][0]] for i in (k, k - 1) if q[i][0] in sh), None)
        if not n:
            continue
        four = q[k - 3:k + 1]
        value = cap * c / last * n / newest
        for out, i in ((ps, 1), (pe, 2)):
            if all(r[i] is not None for r in four) and sum(r[i] for r in four) > value / 1000:      # below that there is no profit to speak of
                out.append(value / sum(r[i] for r in four))
    return {k: v for k, v in (("pe", spread(pe)), ("ps", spread(ps))) if v}
