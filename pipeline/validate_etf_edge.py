#!/usr/bin/env python3
"""Strict check of the ETF buy-signal edge found in fetch_etf.py.

The naive comparison ("63.3% win vs 55.3% baseline") is not evidence: ETF
signals cluster on the same days, the sample is only ETFs that survived, and
no costs or out-of-sample split were applied. This script re-runs the same
rules and applies the project's P0 discipline:

  * pooled (not per-ETF-averaged) win rate and median
  * date-clustered bootstrap (all signals on one day = one cluster)
  * matched random-day control, drawn from the same ETF within +/-30 sessions
  * in/out-of-sample split at 2024-11-01
  * round-trip cost of 0.30% per 20-session trade
  * cluster count and effective sample size

Output: data/raw/etf_edge_validation.json
Usage:  python3 pipeline/validate_etf_edge.py
"""
from __future__ import annotations

import datetime
import json
import os
import random
import statistics
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pxstore  # noqa: E402
from signal_rules import sma, rsi_w, rolling  # noqa: E402
from common import RAW, SITE_DATA, save_json  # noqa: E402
from fetch_etf import ETF_PX, pct_fast  # noqa: E402

# This study covers the mean-reversion rules used until 2026-12, not today's.
BUY = dict(d20=-2.5, rsi=42, dd=-18, pos=30, offLow=3.0, d5=0.0)
SELL = dict(rsiP=73, pos52=78, d200=5, exhRsi=58, exhDD=-12, d5=0.0)
COOL, WARMUP = 10, 210

OOS_FROM = "2024-11-01"
COST = 0.30          # round trip, percent (15bp each way + impact)
REPS = 1000
SEED = 7


def signals_and_pool(tk, rows, bench):
    """Return buy signals [(date, r20, exc20)] and a matched-day pool."""
    if not rows or len(rows) < WARMUP + 21:
        return [], []
    dates = [r[0] for r in rows]
    c = [r[1] for r in rows]
    n = len(c)
    bmap = {b[0]: b[1] for b in bench}
    bdates = [b[0] for b in bench]
    bidx = {d: i for i, d in enumerate(bdates)}
    ma5, ma20, ma200 = sma(c, 5), sma(c, 20), sma(c, 200)
    rsi = rsi_w(c)
    hi252, lo252 = rolling(c, 252, True), rolling(c, 252, False)
    lo20 = rolling(c, 20, False)
    d20, d5, d200, dd52, pos52, offLow = ([None] * n for _ in range(6))
    for i in range(n):
        if ma20[i]:
            d20[i] = (c[i] / ma20[i] - 1) * 100
        if ma5[i]:
            d5[i] = (c[i] / ma5[i] - 1) * 100
        if ma200[i]:
            d200[i] = (c[i] / ma200[i] - 1) * 100
        if hi252[i]:
            dd52[i] = (c[i] / hi252[i] - 1) * 100
            if lo252[i] and hi252[i] > lo252[i]:
                pos52[i] = (c[i] - lo252[i]) / (hi252[i] - lo252[i]) * 100
        if lo20[i]:
            offLow[i] = (c[i] / lo20[i] - 1) * 100
    rsiP = pct_fast(rsi)

    def metrics(i):
        if i + 20 >= n:
            return None
        r = (c[i + 20] / c[i] - 1) * 100
        if not -90 < r < 300:
            return None
        ex = None
        j = bidx.get(dates[i])
        if j is not None and j + 20 < len(bdates):
            ex = r - (bmap[bdates[j + 20]] / bmap[bdates[j]] - 1) * 100
        return (dates[i], r, ex)

    sig, pool = [], []
    cool = -99
    for i in range(WARMUP, n):
        if i % 3 == 0:
            m = metrics(i)
            if m:
                pool.append((i, m[1]))
        chg = c[i] - c[i - 1]
        if (i - cool > COOL and chg > 0 and d5[i] is not None and d5[i] >= BUY["d5"]
                and offLow[i] is not None and offLow[i] >= BUY["offLow"]
                and ((d20[i] is not None and d20[i] <= BUY["d20"] and rsi[i] is not None
                      and rsi[i] <= BUY["rsi"])
                     or (dd52[i] is not None and dd52[i] <= BUY["dd"]
                         and pos52[i] is not None and pos52[i] <= BUY["pos"]))):
            m = metrics(i)
            if m:
                sig.append((dates[i], m[1], m[2], i))
            cool = i
    return sig, pool


def summarize(recs):
    if not recs:
        return None
    rs = [r[1] for r in recs]
    ex = [r[2] for r in recs if r[2] is not None]
    net = [x - COST for x in rs]
    return {
        "n": len(rs),
        "win": round(sum(1 for x in rs if x > 0) / len(rs) * 100, 2),
        "med": round(statistics.median(rs), 3),
        "mean": round(statistics.mean(rs), 3),
        "net_med": round(statistics.median(net), 3),
        "net_win": round(sum(1 for x in net if x > 0) / len(net) * 100, 2),
        "exc_med": round(statistics.median(ex), 3) if ex else None,
    }


def main():
    bench = pxstore.read(os.path.join(SITE_DATA, "px", "_BENCH.js"))
    all_sig, pools, by_tk = [], {}, {}
    for fname in sorted(os.listdir(ETF_PX)):
        if not fname.endswith(".js"):
            continue
        tk = fname[:-3]
        rows = pxstore.read(os.path.join(ETF_PX, fname))
        sig, pool = signals_and_pool(tk, rows, bench)
        all_sig.extend(sig)
        pools[tk] = pool
        by_tk[tk] = sig

    by_date = {}
    for d, r, ex, i in all_sig:
        by_date.setdefault(d, []).append(r)
    dates = sorted(by_date)
    rng = random.Random(SEED)

    # 1. date-clustered bootstrap: resample whole days, not individual signals
    boot = []
    n_dates = len(dates)
    for _ in range(REPS):
        sample = []
        for _ in range(n_dates):
            sample.extend(by_date[rng.choice(dates)])
        boot.append(sum(1 for x in sample if x > 0) / len(sample) * 100)
    boot.sort()
    sig_summary = summarize(all_sig)

    # 2. matched random-day control: same ETF, same neighbourhood of time.
    # Precompute the candidate pools once; the bootstrap only draws from them.
    match_pairs = []
    for tk, sigs in by_tk.items():
        pool = pools.get(tk) or []
        for s in sigs:
            near = [p[1] for p in pool if abs(p[0] - s[3]) <= 30]
            if near:
                match_pairs.append((s[1], near))
    delta = []
    for _ in range(REPS):
        if match_pairs:
            delta.append(statistics.mean(s - rng.choice(near) for s, near in match_pairs))
    delta.sort()

    # 3. in / out of sample
    is_recs = [r for r in all_sig if r[0] < OOS_FROM]
    oos_recs = [r for r in all_sig if r[0] >= OOS_FROM]

    out = {
        "generated_at": datetime.datetime.now(datetime.timezone.utc)
                        .isoformat(timespec="seconds").replace("+00:00", "Z"),
        "settings": {"oos_from": OOS_FROM, "cost_pct": COST, "reps": REPS, "seed": SEED},
        "clusters": {
            "distinct_dates": n_dates,
            "signals": len(all_sig),
            "avg_per_date": round(len(all_sig) / max(1, n_dates), 2),
            "max_per_date": max(len(v) for v in by_date.values()),
            "effective_n_ratio": round(n_dates / max(1, len(all_sig)), 3),
        },
        "signals": sig_summary,
        "bootstrap_ci95": [round(boot[int(REPS * 0.025)], 2),
                           round(boot[int(REPS * 0.975)], 2)],
        "matched_random_day": {
            "mean_excess_pp": round(statistics.mean(delta), 3) if delta else None,
            "ci95": [round(delta[int(REPS * 0.025)], 3), round(delta[int(REPS * 0.975)], 3)]
            if delta else None,
            "positive_prob": round(sum(1 for x in delta if x > 0) / len(delta), 3)
            if delta else None,
        },
        "in_sample": summarize(is_recs),
        "out_of_sample": summarize(oos_recs),
        "note": "Pooled signals. Clustered bootstrap accounts for cross-sectional "
                "correlation; matched control accounts for the same ETF and market "
                "regime. Still no delisted ETFs, no walk-forward, no multiple-testing "
                "correction across the wider research programme.",
    }
    save_json(os.path.join(RAW, "etf_edge_validation.json"), out, indent=1)

    print(f"ETF 买入信号 {len(all_sig)} 次，分布在 {n_dates} 个交易日"
          f"（同日最多 {out['clusters']['max_per_date']} 只，有效样本比例 "
          f"{out['clusters']['effective_n_ratio']}）")
    print(f"合并胜率 {sig_summary['win']}% · 聚类 bootstrap 95% CI "
          f"{out['bootstrap_ci95']}")
    print(f"配对随机日超额 {out['matched_random_day']['mean_excess_pp']}pp · CI "
          f"{out['matched_random_day']['ci95']} · 为正概率 "
          f"{out['matched_random_day']['positive_prob']}")
    print(f"扣 {COST}% 成本后：中位 {sig_summary['net_med']}% · "
          f"胜率 {sig_summary['net_win']}%")
    for k in ("in_sample", "out_of_sample"):
        s = out[k]
        if s:
            print(f"  {k}: n={s['n']} win={s['win']}% med={s['med']}% "
                  f"net_med={s['net_med']}%")


if __name__ == "__main__":
    main()
