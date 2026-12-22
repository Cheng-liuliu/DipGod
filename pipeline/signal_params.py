#!/usr/bin/env python3
"""Pick one signal rule per stock, freeze it, and never change it automatically.

Why this exists
---------------
The same thresholds are used for all 2,882 stocks. Users asked for per-stock
rules fitted on each stock's own backtest, with two hard product constraints:

  * the chosen parameters are FROZEN. They are computed once from a fixed
    training window and written to a static file. The daily pipeline never
    regenerates them, so a user coming back tomorrow sees the same historical
    signals.
  * signal density is 4-6 buy+sell events per stock per year.

Method (deliberately conservative, because per-stock fitting is an
overfitting machine - see research/signals/adaptive-parameters-proposal.md)
------------------------------------------------------------------------
  * a small set of GLOBAL presets, not a free parameter grid (12 candidates)
  * fit only on 2016-10-31 .. 2023-10-31; 2023-11-01 onward is pure OOS
  * score = net 20-session expectancy (after 0.30% round-trip cost)
            + a small win-rate term - a density penalty
  * shrinkage: a stock keeps the global default unless its best preset beats
    the default by >= MARGIN and has enough in-sample signals. Most stocks
    therefore stay on the default rule.
  * OHLC-derived ATR / ADX filters are available as extra presets when
    data/raw/ohlc/{T}.json.gz exists (produced by backfill_ohlc.py)

Output
------
  site/data/signal_params.json / .js   FROZEN, consumed by the browser
  pipeline/seed/signal_params.json / .js   the committed copy update.sh restores
  data/raw/signal_params_validation.json   IS / OOS evidence

Usage
-----
  python3 pipeline/signal_params.py --freeze    # write the frozen file
  python3 pipeline/signal_params.py             # report only, write nothing
"""
from __future__ import annotations

import argparse
import datetime
import gzip
import json
import math
import os
import statistics
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pxstore  # noqa: E402
from backtest_signals import sma, rsi_w, rolling  # noqa: E402
from common import RAW, ROOT, SITE_DATA, save_json  # noqa: E402
from fetch_etf import pct_fast  # noqa: E402

PX = os.path.join(SITE_DATA, "px")
OHLC = os.path.join(RAW, "ohlc")
TRAIN_END = "2023-10-31"
OOS_FROM = "2023-11-01"
CV_SPLIT = "2020-06-30"       # training window is split in two for robustness
CV2_FROM = "2020-07-01"
COST = 0.30
TARGET_DENSITY = 5.0
MARGIN = 2.00             # pp of net expectancy required to personalise (shrinkage)
MIN_IS_SIGNALS = 12
WARMUP = 210

BASE = dict(d20=-2.5, rsi=42, dd=-18, pos=30, lowRise=3.0, d5=0.0,
            exRsi=58, exDD=-12, rsiP=73, pos52=78, d200=5,
            sellD5=0.0, cool=10, atrMax=None, adxMin=None)

PRESETS = [
    ("base",        {}),
    ("strict_dip",  dict(d20=-4.0, rsi=38, cool=15)),
    ("loose_dip",   dict(d20=-1.5, rsi=48, cool=15)),
    ("deep_rev",    dict(dd=-25, pos=20, cool=15)),
    ("shallow_rev", dict(dd=-12, pos=40, cool=15)),
    ("strong_conf", dict(lowRise=5.0, d5=0.5, cool=15)),
    ("slow",        dict(cool=25)),
    ("slow_strict", dict(d20=-4.0, rsi=38, cool=25)),
    ("sell_hot",    dict(rsiP=80, pos52=85, cool=20)),
    ("sell_early",  dict(exRsi=52, exDD=-16, cool=20)),
    ("atr_filter",  dict(atrMax=80, cool=15)),
    ("adx_trend",   dict(adxMin=20, cool=15)),
]
PRESET_MAP = {name: dict(BASE, **over) for name, over in PRESETS}


def wilder(vals, n):
    out = [None] * len(vals)
    if len(vals) < n:
        return out
    s = sum(vals[:n])
    out[n - 1] = s
    for i in range(n, len(vals)):
        s = s - s / n + vals[i]
        out[i] = s
    return [None if v is None else v / n for v in out]


def atr_adx_from_ohlc(obj, n=14):
    """Return (atr_pct_percentile, adx) aligned with obj['d']."""
    h, l, c = obj["h"], obj["l"], obj["c"]
    m = len(c)
    tr = [None] * m
    pdm = [0.0] * m
    mdm = [0.0] * m
    for i in range(m):
        if i == 0:
            tr[i] = h[i] - l[i]
            continue
        tr[i] = max(h[i] - l[i], abs(h[i] - c[i - 1]), abs(l[i] - c[i - 1]))
        up, dn = h[i] - h[i - 1], l[i - 1] - l[i]
        pdm[i] = up if (up > dn and up > 0) else 0.0
        mdm[i] = dn if (dn > up and dn > 0) else 0.0
    a = wilder([x or 0 for x in tr], n)
    pd_s = wilder(pdm, n)
    md_s = wilder(mdm, n)
    pdi = [None if not a[i] else 100 * pd_s[i] / a[i] for i in range(m)]
    mdi = [None if not a[i] else 100 * md_s[i] / a[i] for i in range(m)]
    dx = [None if pdi[i] is None or not (pdi[i] + mdi[i]) else
          100 * abs(pdi[i] - mdi[i]) / (pdi[i] + mdi[i]) for i in range(m)]
    clean = [0.0 if x is None else x for x in dx]
    adx = wilder(clean, n)
    atr_pct = [None if not a[i] or not c[i] else a[i] / c[i] * 100 for i in range(m)]
    return pct_fast(atr_pct), adx


def build_ctx(tk):
    rows = pxstore.read(os.path.join(PX, f"{tk}.js"))
    if not rows or len(rows) < WARMUP + 61:
        return None
    dates = [r[0] for r in rows]
    c = [r[1] for r in rows]
    n = len(c)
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
    r20 = [None] * n
    for i in range(n - 20):
        r = (c[i + 20] / c[i] - 1) * 100
        r20[i] = r if -90 < r < 300 else None
    atrP, adx = [None] * n, [None] * n
    op = os.path.join(OHLC, f"{tk}.json.gz")
    if os.path.exists(op):
        try:
            with gzip.open(op, "rt", encoding="utf-8") as f:
                obj = json.load(f)
            if obj.get("d") and obj["d"][0] == dates[0]:
                ap, ax = atr_adx_from_ohlc(obj)
                by_date = {d: k for k, d in enumerate(obj["d"])}
                for i, d in enumerate(dates):
                    j = by_date.get(d)
                    if j is not None and j < len(ap):
                        atrP[i], adx[i] = ap[j], ax[j]
        except (OSError, json.JSONDecodeError, KeyError):
            pass
    return dict(dates=dates, c=c, n=n, rsi=rsi, rsiP=pct_fast(rsi),
                d20=d20, d5=d5, d200=d200, dd52=dd52, pos52=pos52,
                offLow=offLow, r20=r20, atrP=atrP, adx=adx)


def replay(ctx, p, start=None, end=None):
    """Return (n, win, mean_net, density_per_year) for one preset on a window."""
    n = ctx["n"]
    dates = ctx["dates"]
    lo = WARMUP
    hi = n - 21
    if start:
        while lo < n and dates[lo] < start:
            lo += 1
    if end:
        while hi > lo and dates[hi] > end:
            hi -= 1
    if hi - lo < 30:
        return None
    cool_b = cool_s = -10 ** 6
    hits = 0
    rs = []
    for i in range(lo, hi):
        if ctx["r20"][i] is None:
            continue
        chg = ctx["c"][i] - ctx["c"][i - 1]
        extra_ok = True
        if p["atrMax"] is not None and ctx["atrP"][i] is not None:
            extra_ok = ctx["atrP"][i] <= p["atrMax"]
        if p["adxMin"] is not None and ctx["adx"][i] is not None:
            extra_ok = extra_ok and ctx["adx"][i] >= p["adxMin"]
        buy = (i - cool_b > p["cool"] and chg > 0 and extra_ok
               and ctx["d5"][i] is not None and ctx["d5"][i] >= p["d5"]
               and ctx["offLow"][i] is not None and ctx["offLow"][i] >= p["lowRise"]
               and ((ctx["d20"][i] is not None and ctx["d20"][i] <= p["d20"]
                     and ctx["rsi"][i] is not None and ctx["rsi"][i] <= p["rsi"])
                    or (ctx["dd52"][i] is not None and ctx["dd52"][i] <= p["dd"]
                        and ctx["pos52"][i] is not None and ctx["pos52"][i] <= p["pos"])))
        sell = (i - cool_s > p["cool"] and chg < 0
                and ctx["d5"][i] is not None and ctx["d5"][i] <= p["sellD5"]
                and ((ctx["rsiP"][i] is not None and ctx["rsiP"][i] >= p["rsiP"]
                      and ctx["pos52"][i] is not None and ctx["pos52"][i] >= p["pos52"]
                      and ctx["d200"][i] is not None and ctx["d200"][i] >= p["d200"])
                     or (ctx["rsi"][i] is not None and ctx["rsi"][i] >= p["exRsi"]
                         and ctx["dd52"][i] is not None and ctx["dd52"][i] >= p["exDD"])))
        if buy:
            cool_b = i
        if sell:
            cool_s = i
        if buy or sell:
            hits += 1
            rs.append(ctx["r20"][i] - COST)
    if not rs:
        return None
    years = max(0.5, (hi - lo) / 252.0)
    return dict(n=len(rs),
                win=sum(1 for x in rs if x > 0) / len(rs) * 100,
                mean_net=statistics.mean(rs),
                med_net=statistics.median(rs),
                density=hits / years)


def score_of(st):
    if not st or st["n"] < 3:
        return -99.0
    return (st["mean_net"]
            + 0.03 * (st["win"] - 50.0)
            - 1.00 * abs(st["density"] - TARGET_DENSITY))


COOL_CHOICES = (10, 15, 20, 25, 30, 35, 40, 50, 60, 75)


def tune_density(ctx, p):
    """Pick a cooldown that lands the stock at 4-6 signals/year, using IS only."""
    best = None
    for cool in COOL_CHOICES:
        st = replay(ctx, dict(p, cool=cool), end=TRAIN_END)
        if not st:
            continue
        gap = abs(st["density"] - TARGET_DENSITY)
        if best is None or gap < best[0]:
            best = (gap, cool, st)
        if 4.0 <= st["density"] <= 6.0:
            return cool, st
    return (best[1], best[2]) if best else (p["cool"], None)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--freeze", action="store_true", help="write the frozen parameter file")
    ap.add_argument("--limit", type=int, default=0)
    args = ap.parse_args()

    scr = json.load(open(os.path.join(SITE_DATA, "screener.json"), encoding="utf-8"))
    tickers = [s["t"] for s in scr["stocks"]]
    if args.limit:
        tickers = tickers[:args.limit]

    chosen, ohlc_count = {}, 0
    is_rows, oos_rows, pairs, ohlc_preset_rows = [], [], [], []
    for tk in tickers:
        ctx = build_ctx(tk)
        if not ctx:
            continue
        if any(x is not None for x in ctx["atrP"][WARMUP:]):
            ohlc_count += 1
        has_ohlc = any(x is not None for x in ctx["adx"][WARMUP:])
        candidates, ohlc_reports = [], []
        for name, p in PRESET_MAP.items():
            st = replay(ctx, p, end=TRAIN_END)
            if not st:
                continue
            if p["atrMax"] is not None or p["adxMin"] is not None:
                # ATR/ADX need OHLC that the browser does not load. Keep them
                # in the research report but NEVER in the frozen rule set,
                # otherwise the page could not reproduce its own signals.
                if has_ohlc:
                    oos_extra = replay(ctx, p, start=OOS_FROM)
                    ohlc_reports.append((name, st, oos_extra))
                continue
            # cross-validation inside the training window: a preset only wins
            # if it holds up in BOTH halves, judged by its worse half
            s1 = score_of(replay(ctx, p, end=CV_SPLIT))
            s2 = score_of(replay(ctx, p, start=CV2_FROM, end=TRAIN_END))
            candidates.append((min(s1, s2), name, st))
        if not candidates:
            continue
        candidates.sort(key=lambda x: -x[0])
        best_score, best_name, best_st = candidates[0]
        base_entry = next((x for x in candidates if x[1] == "base"), None)
        base_score = base_entry[0] if base_entry else None
        base_st = base_entry[2] if base_entry else None
        for name, st, oos_extra in ohlc_reports:
            ohlc_preset_rows.append((name, st, oos_extra))
        personalise = (base_score is not None and best_name != "base"
                       and best_st["n"] >= MIN_IS_SIGNALS
                       and best_score - base_score >= MARGIN)
        name = best_name if personalise else "base"
        p = dict(PRESET_MAP[name])
        tuned_cool, tuned_st = tune_density(ctx, p)
        p["cool"] = tuned_cool
        chosen[tk] = {
            "preset": name,
            "buy": {k: p[k] for k in ("d20", "rsi", "dd", "pos", "lowRise", "d5")},
            "sell": {k: p[k] for k in ("rsiP", "pos52", "d200", "exRsi", "exDD", "sellD5")},
            "cooldown": tuned_cool,
            "is": {"n": tuned_st["n"], "win": round(tuned_st["win"], 1),
                   "mean_net": round(tuned_st["mean_net"], 2),
                   "density": round(tuned_st["density"], 1)} if tuned_st
                  else {"n": best_st["n"], "density": None},
        }
        if tuned_st:
            is_rows.append((tk, tuned_st))
        oos = replay(ctx, p, start=OOS_FROM)
        # control for the tuned cooldown, so the pair isolates threshold choice
        oos_base = replay(ctx, dict(PRESET_MAP["base"], cool=tuned_cool), start=OOS_FROM)
        if oos:
            oos_rows.append(oos)
        if oos and oos_base:
            pairs.append((oos["mean_net"] - oos_base["mean_net"],
                          oos["win"] - oos_base["win"]))

    personalised = sum(1 for v in chosen.values() if v["preset"] != "base")
    preset_counts = {}
    for v in chosen.values():
        preset_counts[v["preset"]] = preset_counts.get(v["preset"], 0) + 1

    validation = {
        "generated_at": datetime.datetime.now(datetime.timezone.utc)
                        .isoformat(timespec="seconds").replace("+00:00", "Z"),
        "train_end": TRAIN_END, "oos_from": OOS_FROM,
        "settings": {"presets": len(PRESET_MAP), "margin_pp": MARGIN,
                     "min_is_signals": MIN_IS_SIGNALS, "cost_pct": COST,
                     "target_density": TARGET_DENSITY,
                     "cv_split": CV_SPLIT,
                     "selection": "worse of the two training halves (min score)"},
        "stocks": len(chosen), "ohlc_available": ohlc_count,
        "personalised": personalised,
        "personalised_pct": round(personalised / max(1, len(chosen)) * 100, 1),
        "preset_counts": preset_counts,
        "ohlc_presets_research_only": {
            "note": "ATR/ADX filters need OHLC the browser does not load, so "
                    "these are measured here but excluded from the frozen set.",
            "by_preset": {
                name: {
                    "stocks": sum(1 for x in ohlc_preset_rows if x[0] == name),
                    "is_net": round(statistics.mean(x[1]["mean_net"]
                                                    for x in ohlc_preset_rows if x[0] == name), 3),
                    "is_win": round(statistics.mean(x[1]["win"]
                                                    for x in ohlc_preset_rows if x[0] == name), 2),
                    "oos_net": round(statistics.mean(x[2]["mean_net"]
                                                     for x in ohlc_preset_rows
                                                     if x[0] == name and x[2]), 3)
                    if any(x[0] == name and x[2] for x in ohlc_preset_rows) else None,
                }
                for name in ("atr_filter", "adx_trend")
                if any(x[0] == name for x in ohlc_preset_rows)
            },
        },
        "in_sample": {
            "mean_density": round(statistics.mean(x[1]["density"] for x in is_rows
                                                  if x[1]), 2),
            "density_in_target_pct": round(sum(1 for x in is_rows
                                               if 4.0 <= x[1]["density"] <= 6.0)
                                           / max(1, len(is_rows)) * 100, 1),
            "mean_win": round(statistics.mean(x[1]["win"] for x in is_rows if x[1]), 2),
            "mean_net": round(statistics.mean(x[1]["mean_net"] for x in is_rows if x[1]), 3),
        },
        "out_of_sample": {
            "mean_win": round(statistics.mean(x["win"] for x in oos_rows), 2) if oos_rows else None,
            "mean_net": round(statistics.mean(x["mean_net"] for x in oos_rows), 3)
            if oos_rows else None,
            "mean_density": round(statistics.mean(x["density"] for x in oos_rows), 2)
            if oos_rows else None,
            "paired_vs_base_mean_net": round(statistics.mean(x[0] for x in pairs), 3)
            if pairs else None,
            "paired_vs_base_win": round(statistics.mean(x[1] for x in pairs), 2)
            if pairs else None,
            "paired_positive_pct": round(sum(1 for x in pairs if x[0] > 0)
                                         / len(pairs) * 100, 1) if pairs else None,
        },
        "note": "Parameters are chosen only on the training window. OOS is "
                "reported, never used for selection. A stock stays on the global "
                "default unless its best preset beats it by the margin, which "
                "shrinks most stocks to the default.",
    }
    save_json(os.path.join(RAW, "signal_params_validation.json"), validation, indent=1)

    if args.freeze:
        # Compact on purpose: one [preset_index, cooldown] pair per stock.
        # Presets are shared, so a 2,882-stock file stays a few tens of KB and
        # does not hurt first paint.
        names = [n for n, _ in PRESETS
                 if PRESET_MAP[n]["atrMax"] is None and PRESET_MAP[n]["adxMin"] is None]
        idx = {n: i for i, n in enumerate(names)}
        presets = {}
        for n in names:
            p = PRESET_MAP[n]
            presets[n] = {
                "buy": {k: p[k] for k in ("d20", "rsi", "dd", "pos", "lowRise", "d5")},
                "sell": {k: p[k] for k in ("rsiP", "pos52", "d200", "exRsi", "exDD", "sellD5")},
                "cooldown": p["cool"],
            }
        compact = {tk: [idx.get(v["preset"], 0), v["cooldown"]]
                   for tk, v in chosen.items()}
        out = {
            "version": 1,
            "frozen_at": datetime.datetime.now(datetime.timezone.utc)
                         .isoformat(timespec="seconds").replace("+00:00", "Z"),
            "train_start": "2016-10-31", "train_end": TRAIN_END,
            "source": "pipeline/signal_params.py --freeze",
            "frozen": True,
            "note": "FROZEN. The daily pipeline must NOT regenerate this file; "
                    "historical signals would otherwise change under the user. "
                    "Regenerate only by an explicit manual run.",
            "preset_names": names,
            "presets": presets,
            "defaults": {"preset": "base", "cooldown": BASE["cool"]},
            "stocks": compact,
        }
        text = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
        # site/data is not in git, so the frozen copy lives in pipeline/seed and
        # update.sh copies it into site/data on every run (CI starts empty)
        for folder in (SITE_DATA, os.path.join(ROOT, "pipeline", "seed")):
            with open(os.path.join(folder, "signal_params.json"), "w", encoding="utf-8") as f:
                f.write(text)
            with open(os.path.join(folder, "signal_params.js"), "w", encoding="utf-8") as f:
                f.write("window.SIGNALREGIME_PARAMS=" + text + ";")

    v = validation
    print(f"stocks {v['stocks']} · OHLC available {v['ohlc_available']} · "
          f"personalised {personalised} ({v['personalised_pct']}%)")
    print("presets:", ", ".join(f"{k} {n}" for k, n in
                                sorted(preset_counts.items(), key=lambda x: -x[1])))
    print(f"IS  density {v['in_sample']['mean_density']}/yr · "
          f"达标(4-6) {v['in_sample']['density_in_target_pct']}% · "
          f"win {v['in_sample']['mean_win']}% · net {v['in_sample']['mean_net']}%")
    o = v["out_of_sample"]
    print(f"OOS density {o['mean_density']}/yr · win {o['mean_win']}% · "
          f"net {o['mean_net']}% · vs base {o['paired_vs_base_mean_net']}pp "
          f"(win {o['paired_vs_base_win']}pp, positive {o['paired_positive_pct']}%)")
    print("frozen file written" if args.freeze else "report only (no file written)")


if __name__ == "__main__":
    main()
