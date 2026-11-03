#!/usr/bin/env python3
"""Turn the signals into an actual portfolio and compare it with the S&P 500.

Three rules are simulated on the same signal dates the site uses:

  hold20   enter at the signal close, exit 20 sessions later
  hold60   enter at the signal close, exit 60 sessions later
  paired   enter on a buy signal, exit on the next sell signal (max 250 sessions)

Positions are equal-weighted and rebalanced daily; when there are no open
positions the book sits in cash (0%). That is deliberately naive — no sizing,
no stops, no costs — so the numbers are an upper bound on what the screen can
do, not a strategy proposal.

Output: trade-level stats and equity-curve stats versus SPY, plus
site/data/signal_portfolio.json for the docs/UI.

Usage:
  python3 pipeline/backtest_trades.py            # full universe
  python3 pipeline/backtest_trades.py --n 500    # quick sample
"""
from __future__ import annotations

import argparse
import json
import math
import os
import random
import statistics
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pxstore  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PX = os.path.join(ROOT, "site", "data", "px")
SITE_DATA = os.path.join(ROOT, "site", "data")

BUY = dict(d20=-2.5, rsi=42, dd=-18, pos=30, offLow=3.0, d5=0.0)
SELL = dict(rsiP=73, pos52=78, d200=5, exhRsi=58, exhDD=-12, d5=0.0)
COOL = 10
WARMUP = 210
MAX_HOLD = 250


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
    out = [None] * len(v)
    dq = []
    for i, x in enumerate(v):
        while dq and (v[dq[-1]] <= x if is_max else v[dq[-1]] >= x):
            dq.pop()
        dq.append(i)
        if dq[0] <= i - n:
            dq.pop(0)
        if i >= n - 1:
            out[i] = v[dq[0]]
    return out


def expanding_pct(series):
    out, seen = [None] * len(series), []
    for i, x in enumerate(series):
        if x is None:
            continue
        seen.append(x)
        if len(seen) >= 60:
            out[i] = sum(1 for y in seen if y <= x) / len(seen) * 100
    return out


def signals(dates, c, d5, offLow, d20, rsi, dd52, pos52, rsiP, d200):
    n = len(c)
    buy, sell = [], []
    cool_b = cool_s = -99
    for i in range(WARMUP, n):
        chg = c[i] - c[i - 1]
        if (i - cool_b > COOL and chg > 0 and d5[i] is not None and d5[i] >= BUY["d5"]
                and offLow[i] is not None and offLow[i] >= BUY["offLow"]
                and ((d20[i] is not None and d20[i] <= BUY["d20"] and rsi[i] is not None
                      and rsi[i] <= BUY["rsi"])
                     or (dd52[i] is not None and dd52[i] <= BUY["dd"]
                         and pos52[i] is not None and pos52[i] <= BUY["pos"]))):
            buy.append(i)
            cool_b = i
        if (i - cool_s > COOL and chg < 0 and d5[i] is not None and d5[i] <= SELL["d5"]
                and ((rsiP[i] is not None and rsiP[i] >= SELL["rsiP"]
                      and pos52[i] is not None and pos52[i] >= SELL["pos52"]
                      and d200[i] is not None and d200[i] >= SELL["d200"])
                     or (rsi[i] is not None and rsi[i] >= SELL["exhRsi"]
                         and dd52[i] is not None and dd52[i] >= SELL["exhDD"]))):
            sell.append(i)
            cool_s = i
    return buy, sell


def stats(eq, dates):
    """CAGR, vol, Sharpe, max drawdown from a daily equity curve."""
    n = len(eq)
    if n < 30:
        return None
    yrs = n / 252.0
    cagr = (eq[-1] / eq[0]) ** (1 / yrs) - 1
    rets = [eq[i] / eq[i - 1] - 1 for i in range(1, n)]
    vol = statistics.pstdev(rets) * math.sqrt(252)
    sharpe = (statistics.mean(rets) * 252 - 0.02) / vol if vol else 0
    peak, mdd = eq[0], 0.0
    for v in eq:
        peak = max(peak, v)
        mdd = min(mdd, v / peak - 1)
    return dict(cagr=cagr * 100, vol=vol * 100, sharpe=sharpe, mdd=mdd * 100,
                total=(eq[-1] / eq[0] - 1) * 100, years=yrs)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--n", type=int, default=400,
                    help="sample size (default 400; 0 = full universe, ~5 min)")
    args = ap.parse_args()

    scr = json.load(open(os.path.join(SITE_DATA, "screener.json"), encoding="utf-8"))
    bench = scr["bench"]
    bdates = [b[0] for b in bench]
    bmap = {b[0]: b[1] for b in bench}
    bidx = {d: i for i, d in enumerate(bdates)}
    tickers = [s["t"] for s in scr["stocks"]]
    if args.n:
        random.seed(7)
        tickers = random.sample(tickers, min(args.n, len(tickers)))

    # ---- collect positions per rule: date -> list of (ticker, entry_index)
    rules = {"hold20": 20, "hold60": 60, "paired": MAX_HOLD}
    opens = {k: {} for k in rules}          # date -> [(tk, entry_i)]
    closes = {k: {} for k in rules}         # date -> [(tk, entry_i, exit_i)]
    trades = {k: [] for k in rules}
    px_cache = {}

    for tk in tickers:
        p = os.path.join(PX, f"{tk}.js")
        if not os.path.exists(p):
            continue
        rows = pxstore.read(p)
        if not rows or len(rows) < 420:
            continue
        dates = [r[0] for r in rows]
        c = [r[1] for r in rows]
        v = [r[2] for r in rows]
        if min(c) <= 0:
            continue
        n = len(c)
        ma5, ma20, ma200 = sma(c, 5), sma(c, 20), sma(c, 200)
        rsi = rsi_w(c)
        hi252, lo252 = rolling(c, 252, True), rolling(c, 252, False)
        lo20 = rolling(c, 20, False)
        d20 = [None] * n
        d5 = [None] * n
        d200 = [None] * n
        dd52 = [None] * n
        pos52 = [None] * n
        offLow = [None] * n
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
        rsiP = expanding_pct(rsi)
        buys, sells = signals(dates, c, d5, offLow, d20, rsi, dd52, pos52, rsiP, d200)
        if not buys:
            continue
        didx = {d: k for k, d in enumerate(dates)}
        rets = [0.0] + [c[k] / c[k - 1] - 1 for k in range(1, n)]
        # a single unadjusted split would otherwise blow up the whole curve
        bad = [1 if (r > 0.6 or r < -0.5) else 0 for r in rets]
        rets = [0.0 if b else r for r, b in zip(rets, bad)]
        px_cache[tk] = (dates, c, didx, rets, bad)

        sell_set = set(sells)
        for i in buys:
            # fixed-horizon rules
            for k, hold in (("hold20", 20), ("hold60", 60)):
                if i + hold >= n:
                    continue
                opens[k].setdefault(dates[i], []).append((tk, i))
                closes[k].setdefault(dates[i + hold], []).append((tk, i, i + hold))
                trades[k].append((tk, i, i + hold))
            # paired: exit at the first sell signal after entry (or max hold)
            j = i + 1
            exit_i = None
            while j < n and j - i <= MAX_HOLD:
                if j in sell_set:
                    exit_i = j
                    break
                j += 1
            if exit_i is None:
                exit_i = min(n - 1, i + MAX_HOLD)
            opens["paired"].setdefault(dates[i], []).append((tk, i))
            closes["paired"].setdefault(dates[exit_i], []).append((tk, i, exit_i))
            trades["paired"].append((tk, i, exit_i))

    # ---- equal-weight buy & hold of the same universe: the honest baseline
    #      for an equal-weight rule (SPY is cap-weighted, so it is a harder,
    #      different comparison)
    ew_sum, ew_cnt = {}, {}
    for tk, (dates, c, didx, rets, bad) in px_cache.items():
        for k in range(1, len(dates)):
            d = dates[k]
            ew_sum[d] = ew_sum.get(d, 0.0) + rets[k]
            ew_cnt[d] = ew_cnt.get(d, 0) + 1

    # ---- walk the calendar, hold equal-weighted open positions
    all_dates = sorted({d for k in closes for d in list(opens[k]) + list(closes[k])})
    out = {"period": [all_dates[0], all_dates[-1]], "stocks": len(tickers),
           "rules": {}, "bench": None}

    # benchmark equity on the same calendar
    bc = [bmap[d] for d in all_dates if d in bmap]
    b_curve = [bc[0]]
    for i in range(1, len(bc)):
        b_curve.append(b_curve[-1] * bc[i] / bc[i - 1])
    bs = stats(b_curve, all_dates)
    out["bench"] = {k: round(v, 2) for k, v in bs.items()}

    ew_eq = [1.0]
    for d in all_dates[1:]:
        n_d = ew_cnt.get(d, 0)
        ew_eq.append(ew_eq[-1] * (1 + (ew_sum.get(d, 0.0) / n_d if n_d >= 30 else 0.0)))
    ews = stats(ew_eq, all_dates)
    out["bench_ew"] = {k: round(v, 2) for k, v in ews.items()}

    for k, hold in rules.items():
        book = {}                 # (ticker, entry_index) -> exit_index
        eq = [1.0]
        invested_days = 0
        for d in all_dates:
            # 1) today's P&L belongs to positions that were already open at
            #    yesterday's close; entries happen at today's close, so they
            #    must not earn today's return (that would be look-ahead)
            if len(book) >= 5:
                invested_days += 1
                r = 0.0
                for tk, e_i in book:
                    _, _, didx, rets, _ = px_cache[tk]
                    j = didx.get(d)
                    if j:
                        r += rets[j]
                eq.append(eq[-1] * (1 + r / len(book)))
            else:
                eq.append(eq[-1])
            # 2) exits at today's close
            for tk, e_i, x_i in closes[k].get(d, []):
                book.pop((tk, e_i), None)
            # 3) entries at today's close, live from tomorrow
            for tk, e_i in opens[k].get(d, []):
                book[(tk, e_i)] = e_i + hold

        tr, dirty = [], 0
        for tk, i, j in trades[k]:
            _, _, _, rets, bad = px_cache[tk]
            if any(bad[i + 1:j + 1]):
                dirty += 1
                continue                       # a bad print inside the window: skip the trade
            v = 1.0
            for r in rets[i + 1:j + 1]:
                v *= 1 + r
            tr.append((v - 1) * 100)
        tr.sort()
        wins = sum(1 for x in tr if x > 0)
        s = stats(eq, all_dates)
        out["rules"][k] = {
            "trades": len(tr), "dropped": dirty,
            "win_rate": round(wins / len(tr) * 100, 1) if tr else None,
            "median_trade": round(statistics.median(tr), 2) if tr else None,
            "mean_trade": round(statistics.mean(tr), 2) if tr else None,
            "best": round(tr[-1], 1) if tr else None,
            "worst": round(tr[0], 1) if tr else None,
            "invested": round(invested_days / len(all_dates) * 100, 1),
            "cagr": round(s["cagr"], 2), "vol": round(s["vol"], 2),
            "sharpe": round(s["sharpe"], 2), "mdd": round(s["mdd"], 2),
            "total": round(s["total"], 1),
        }

    print(f"period {all_dates[0]} → {all_dates[-1]}  ({out['bench']['years']:.1f} years, "
          f"{len(tickers)} stocks)")
    print(f"{'':10}{'trades':>8}{'win%':>7}{'med trade':>11}{'mean':>8}"
          f"{'CAGR':>8}{'vol':>7}{'Sharpe':>8}{'maxDD':>8}{'invested':>10}")
    b = out["bench"]
    print(f"{'S&P 500':10}{'—':>8}{'—':>7}{'—':>11}{'—':>8}"
          f"{b['cagr']:8.2f}{b['vol']:7.2f}{b['sharpe']:8.2f}{b['mdd']:8.2f}{'—':>10}")
    e = out["bench_ew"]
    print(f"{'EW universe':10}{'—':>8}{'—':>7}{'—':>11}{'—':>8}"
          f"{e['cagr']:8.2f}{e['vol']:7.2f}{e['sharpe']:8.2f}{e['mdd']:8.2f}{'—':>10}")
    for k, r in out["rules"].items():
        print(f"{k:10}{r['trades']:8d}{r['win_rate']:7.1f}{r['median_trade']:11.2f}"
              f"{r['mean_trade']:8.2f}{r['cagr']:8.2f}{r['vol']:7.2f}{r['sharpe']:8.2f}"
              f"{r['mdd']:8.2f}{r['invested']:10.1f}")

    with open(os.path.join(SITE_DATA, "signal_portfolio.json"), "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
