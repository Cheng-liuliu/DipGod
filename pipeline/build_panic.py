#!/usr/bin/env python3
"""Drawdown-path data for the "how far from the peak" chart.

One episode = a peak-to-trough fall of at least THR percent. An episode opens
when the index trades THR below its running high, its trough is the lowest close
before the index regains that high, and it closes on full recovery. The episode
still running today is kept apart as `current`.

That definition deliberately does NOT split a bear market into legs: without a
new high, 2000-2002 is one episode, not three. The alternative (count every 10%
swing) inflates the count and shortens the median, which is why the reference
product reports a different episode count from the same index. The number we
show must be reproducible from `data/raw/panic/*.csv` alone, so the rule above
is the one that ships, and every episode is listed in the table for audit.

Output: site/data/panic.json (+ .js) consumed by the research page.

Usage: python3 pipeline/build_panic.py
"""
from __future__ import annotations

import json
import os
import statistics
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common  # noqa: E402

RAW = os.path.join(common.RAW, "panic")
SITE_DATA = common.SITE_DATA

THR = 10.0        # a fall counts at 10% or worse
MAX_DAY = 150     # the chart's x-axis ends here; longer episodes are clipped
MARKETS = [("spx", "S&P 500", "^GSPC"), ("ndx", "Nasdaq Composite", "^IXIC"),
           ("dji", "Dow Jones", "^DJI")]


def episodes(px, thr=THR):
    """px: [[date, close], ...] ascending -> (past, current_or_None)."""
    n = len(px)
    out = []
    peak_i, peak = 0, px[0][1]
    state = "up"
    i = 1
    while i < n:
        p = px[i][1]
        if p > peak:
            peak, peak_i = p, i
        dd = (p / peak - 1) * 100
        if state == "up" and dd <= -thr:
            state = "down"
            ep = {"pi": peak_i, "pp": peak, "ti": i, "tp": p, "ri": None}
        elif state == "down":
            if p < ep["tp"]:
                ep["ti"], ep["tp"] = i, p
            if p >= ep["pp"]:                     # full recovery -> close
                ep["ri"] = i
                out.append(ep)
                state = "up"
                peak, peak_i = p, i
        i += 1
    cur = ep if state == "down" else None
    return out, cur


def path(px, a, b, peak):
    """[trading day offset, % from peak] from index a to b inclusive."""
    out = []
    for k in range(a, min(b, a + MAX_DAY) + 1):
        out.append([k - a, round((px[k][1] / peak - 1) * 100, 1)])
    return out


def value_at(p, day):
    """% from peak at trading-day `day`, from a path that may be shorter."""
    if not p:
        return None
    if day < 0:
        return None
    if day < len(p):
        return p[day][1]
    return p[-1][1]


def main():
    markets = []
    for key, name, sym in MARKETS:
        f = os.path.join(RAW, f"{key}.csv")
        if not os.path.exists(f):
            print(f"  {key}: missing {f} — run fetch_panic.py")
            continue
        px = common.csv_series(open(f, encoding="utf-8").read())
        px = [[d, v] for d, v in px if v and v > 0]
        if len(px) < 500:
            print(f"  {key}: only {len(px)} bars, skipped")
            continue
        past, cur = episodes(px)

        past_out = []
        for e in past:
            past_out.append({
                "peak": px[e["pi"]][0], "low": px[e["ti"]][0],
                "depth": round((e["tp"] / e["pp"] - 1) * 100, 1),
                "days": e["ti"] - e["pi"],
                "rec": (e["ri"] - e["ti"]) if e["ri"] is not None else None,
                "path": path(px, e["pi"], e["ri"] if e["ri"] is not None else e["pi"] + MAX_DAY, e["pp"]),
            })

        cur_out = None
        if cur:
            cur_out = {
                "peak": px[cur["pi"]][0], "low": px[cur["ti"]][0],
                "depth": round((px[-1][1] / cur["pp"] - 1) * 100, 1),
                "trough": round((cur["tp"] / cur["pp"] - 1) * 100, 1),
                "days": (len(px) - 1) - cur["pi"],
                "daysToLow": cur["ti"] - cur["pi"],
                "path": path(px, cur["pi"], len(px) - 1, cur["pp"]),
            }

        now_days = cur_out["days"] if cur_out else 0
        now_depth = cur_out["depth"] if cur_out else 0.0
        depths = [e["depth"] for e in past_out]
        # how many past falls were already at least this deep by the same day?
        deeper = 0
        for e in past_out:
            v = value_at(e["path"], now_days)
            if v is not None and v <= now_depth:
                deeper += 1

        stats = {
            "n": len(past_out),
            "medDepth": round(statistics.median(depths), 1) if depths else None,
            "medDays": int(statistics.median([e["days"] for e in past_out])) if past_out else None,
            "worst20": sum(1 for d in depths if d <= -20),
            "bottomedBy": sum(1 for e in past_out if e["days"] <= now_days) if cur_out else None,
            "deeperNow": deeper if cur_out else None,
            "nowDays": now_days,
            "nowDepth": now_depth,
        }

        markets.append({
            "k": key, "name": name, "sym": sym,
            "from": px[0][0], "last": round(px[-1][1], 2), "n": len(px),
            "current": cur_out, "past": past_out, "stats": stats,
        })
        print(f"  {key:4} {len(px):6d} bars  {px[0][0]}→{px[-1][0]}  "
              f"episodes {len(past_out)} past + {'current' if cur_out else 'none'}  "
              f"med depth {stats['medDepth']}%  med days {stats['medDays']}")

    out = {
        "as_of": max((m["past"][-1]["low"] if m["past"] else m["from"]) for m in markets) if markets else None,
        "as_of_last": markets[0]["last"] if markets else None,
        "thr": THR, "maxDay": MAX_DAY,
        "source": "Yahoo Finance daily close (^GSPC / ^IXIC / ^DJI)",
        "markets": markets,
    }
    if markets:
        # the as-of date is the newest bar across markets
        dates = []
        for m, (k, _, _) in zip(markets, MARKETS):
            f = os.path.join(RAW, f"{k}.csv")
            s = common.csv_series(open(f, encoding="utf-8").read())
            if s:
                dates.append(s[-1][0])
        out["as_of"] = max(dates)

    os.makedirs(SITE_DATA, exist_ok=True)
    with open(os.path.join(SITE_DATA, "panic.json"), "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    with open(os.path.join(SITE_DATA, "panic.js"), "w", encoding="utf-8") as f:
        f.write("window.SIGNALREGIME_PANIC=")
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";")
    kb = os.path.getsize(os.path.join(SITE_DATA, "panic.json")) / 1024
    print(f"  -> panic.json as_of {out['as_of']}  {kb:.0f} KB")


if __name__ == "__main__":
    main()
