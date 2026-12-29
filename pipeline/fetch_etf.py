#!/usr/bin/env python3
"""Mainstream ETFs (and a few Reddit-only tickers) as first-class screener rows.

Why only ~130 ETFs and not the 5,532 rows Nasdaq's screener returns?
See pipeline/validate_etf_source.py and data/raw/etf/source_validation.json:
that endpoint lists *all exchange-traded products* (ETNs, single-stock 2x/3x,
buffered notes, CLOs...), has no assets/volume columns, and the industry count
of real US ETFs is ~3.6-4.2k. We ship a curated, size-verified mainstream list.

This script:
  1. reads data/raw/etf/mainstream.json (129 verified ETFs, with category,
     net assets and 50-day volume from Nasdaq's summary endpoint);
  2. keeps a single copy of each daily history (from Yahoo, see
     pipeline/yahoo.py) in site/data/px/{T}.js - the
     same store individual stocks use, so the browser can open a full chart
     and backtest for an ETF without any special path;
  3. emits site/data/extra_rows.{json,js}: rows structurally identical to
     screener.json stocks, plus the Reddit top-100 ticker list for tagging;
  4. replays the same buy/sell rules over the ETFs for the evidence panel
     (site/data/etf_signals.{json,js});
  5. emits the small site/data/etf_list.{json,js} used by the dedup watchlist.

Usage:
  python3 pipeline/fetch_etf.py
  python3 pipeline/fetch_etf.py --refresh     # force a full refetch
"""
from __future__ import annotations

import bisect
import datetime
import json
import os
import statistics
import sys
from concurrent.futures import ThreadPoolExecutor

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import web_data  # noqa: E402
import pxstore  # noqa: E402
import yahoo  # noqa: E402
import signal_log  # noqa: E402
import signal_rules as sr  # noqa: E402
from build_screener import (sma as bs_sma, rsi_series, rolling_vol,  # noqa: E402
                            pct_rank, ret, spark_values)
from common import RAW, SITE_DATA, is_fresh, save_json, tidy_name  # noqa: E402
import etf_universe  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ETFDIR = os.path.join(RAW, "etf")
PX = os.path.join(SITE_DATA, "px")
FROM = "2016-01-01"
MIN_SESSIONS = 260          # same bar as build_screener.py (needs a 200DMA)


def history(sym, frm):
    """[(date, close, volume)] from Yahoo; [] when unreachable or unknown."""
    try:
        return yahoo.closes(sym, frm)
    except Exception:  # noqa: BLE001
        return []


def load_one(job, refresh):
    """job = (ticker, assetclass). Writes into the shared site/data/px store.

    The asset class mattered for Nasdaq's endpoint; Yahoo serves ETFs and stocks
    from the same URL, so it is kept only so callers need not change.
    """
    sym, _cls = job
    path = os.path.join(PX, f"{sym}.js")
    if not refresh and os.path.exists(path) and is_fresh(path):
        return sym, "fresh", len(pxstore.read(path))
    old = pxstore.read(path) if not refresh and os.path.exists(path) else []
    if old:
        frm = (datetime.date.fromisoformat(old[-1][0]) - datetime.timedelta(days=6)).isoformat()
        rows = history(sym, frm)
        if pxstore.merge(old, rows) is None:
            old, rows = [], history(sym, FROM)   # split: refetch in full
    else:
        rows = history(sym, FROM)
    if not rows:
        return sym, "no data", len(old)      # leave any stored copy untouched
    final = pxstore.merge(old, rows)
    if len(final) < MIN_SESSIONS:
        return sym, "too short", len(final)
    pxstore.write_js(path, sym, final)
    return sym, "ok", len(final)


def build_row(sym, meta, rows, bmap):
    """Same shape as a screener.json stock row, so the UI needs no special case."""
    if not rows or len(rows) < MIN_SESSIONS:
        return None
    dates = [r[0] for r in rows]
    c = [r[1] for r in rows]
    vol = [r[2] for r in rows]
    i = len(c) - 1
    ma5, ma20, ma200 = bs_sma(c, 5), bs_sma(c, 20), bs_sma(c, 200)
    if not ma200[i] or not ma20[i]:
        return None
    rsi = rsi_series(c, 14)
    rvol = rolling_vol(c, 20)
    d20 = [None if not ma20[k] else (c[k] / ma20[k] - 1) * 100 for k in range(len(c))]
    d5 = [None if not ma5[k] else (c[k] / ma5[k] - 1) * 100 for k in range(len(c))]
    d200 = [None if not ma200[k] else (c[k] / ma200[k] - 1) * 100 for k in range(len(c))]
    lo20 = [None] * len(c)
    for k in range(19, len(c)):
        lo20[k] = min(c[k - 19:k + 1])
    win = c[-252:] if len(c) >= 252 else c
    hi, lo = max(win), min(win)
    dd52 = (c[i] / hi - 1) * 100
    pos52 = (c[i] - lo) / (hi - lo) * 100 if hi > lo else 50.0
    return {
        "t": sym,
        "n": tidy_name(meta.get("n") or sym),
        "s": meta.get("cat") or "ETF",
        "g": list(meta.get("g") or ["etf"]),
        "cap": round((meta.get("net_assets") or 0) / 1e9, 1),
        "px": round(c[i], 2),
        "chg": round((c[i] / c[i - 1] - 1) * 100, 2) if i else None,
        "rsi": round(rsi[i], 1) if rsi[i] is not None else None,
        "rsiP": pct_rank(rsi, i),
        "d20": round(d20[i], 2),
        "d20P": pct_rank(d20, i),
        "d5": round(d5[i], 2) if d5[i] is not None else None,
        "offLow": round((c[i] / lo20[i] - 1) * 100, 2) if lo20[i] else None,
        **signal_log.today(sym, dates, c),
        "d200": round(d200[i], 2),
        "d200P": pct_rank(d200, i),
        "dd52": round(dd52, 2),
        "pos52": round(pos52, 1),
        "r1m": ret(c, i, 21),
        "r3m": ret(c, i, 63),
        "r6m": ret(c, i, 126),
        "r12m": ret(c, i, 252),
        "rs3m": None, "rs6m": None,
        "vol": round(rvol[i], 1) if rvol[i] is not None else None,
        "volP": pct_rank(rvol, i),
        "vr": None, "ma50gt200": None, "slope200": None,
        "hist": len(c),
        "spark": spark_values(c),
    }


def pct_fast(series, min_n=60):
    """Expanding percentile, O(n log n), share of past values at or below today's."""
    out, seen = [None] * len(series), []
    for i, x in enumerate(series):
        if x is None:
            continue
        bisect.insort(seen, x)
        if len(seen) >= min_n:
            out[i] = bisect.bisect_right(seen, x) / len(seen) * 100
    return out


def baseline_returns(rows):
    if not rows or len(rows) < sr.WARMUP + 21:
        return []
    c = [r[1] for r in rows]
    out = []
    for i in range(sr.WARMUP, len(c) - 20, 3):
        r = (c[i + 20] / c[i] - 1) * 100
        if -90 < r < 300:
            out.append(r)
    return out


def evaluate(sym, rows, bench):
    """Replay the stock rules over one ETF, return trade stats + today's state."""
    if not rows or len(rows) < sr.WARMUP + 61:
        return None
    dates = [r[0] for r in rows]
    c = [r[1] for r in rows]
    n = len(c)
    bmap = {b[0]: b[1] for b in bench}
    bdates = [b[0] for b in bench]
    bidx = {d: i for i, d in enumerate(bdates)}
    hits = signal_log.rule(dates, c)
    hits = {"buy": hits["buy"], "sell": hits["sell"]}

    def fwd(idxs):
        rs, ex = [], []
        for i in idxs:
            if i + 20 >= n:
                continue
            r = (c[i + 20] / c[i] - 1) * 100
            if not -90 < r < 300:
                continue
            rs.append(r)
            j = bidx.get(dates[i])
            if j is not None and j + 20 < len(bdates):
                ex.append(r - (bmap[bdates[j + 20]] / bmap[bdates[j]] - 1) * 100)
        if not rs:
            return None
        return {"n": len(rs),
                "win": round(sum(1 for x in rs if x > 0) / len(rs) * 100, 1),
                "med": round(statistics.median(rs), 2),
                "exc": round(statistics.median(ex), 2) if ex else None,
                "rs": rs}

    return {
        "stats": {k: fwd(v) for k, v in hits.items()},
        "triggers": {k: len(v) for k, v in hits.items()},
        "today": [k for k, v in signal_log.signals(sym, dates, c).items() if k in hits and v and v[-1] == n - 1],
        "as_of": dates[-1],
        "sessions": n,
    }


def main():
    refresh = "--refresh" in sys.argv
    os.makedirs(PX, exist_ok=True)

    ms_path = os.path.join(ETFDIR, "mainstream.json")
    if not os.path.exists(ms_path):
        print("etf: mainstream.json missing - run validate_etf_source.py first", flush=True)
        return
    ms = json.load(open(ms_path, encoding="utf-8"))
    mainstream = ms["etfs"]

    # Reddit tickers that are neither in the stock universe nor an ETF need a
    # row of their own, otherwise "Reddit 100" would silently show fewer names.
    scr_path = os.path.join(SITE_DATA, "screener.json")
    # update.sh runs us before build_screener.py, so a fresh checkout may not
    # have yesterday's index yet; fall back to the universe target instead.
    if os.path.exists(scr_path):
        scr = json.load(open(scr_path, encoding="utf-8"))
        stock_set = {s["t"] for s in scr["stocks"]}
        tgt_path = os.path.join(RAW, "universe_target.json")
        if os.path.exists(tgt_path):      # a stock that joined the list today gets its row from build_screener
            stock_set |= {t for t in json.load(open(tgt_path, encoding="utf-8"))["tickers"]
                          if os.path.exists(os.path.join(PX, f"{t}.js"))}
    else:
        scr = {"as_of": ms.get("as_of")}
        tgt_path = os.path.join(RAW, "universe_target.json")
        stock_set = set(json.load(open(tgt_path, encoding="utf-8"))["tickers"]) \
            if os.path.exists(tgt_path) else set()
    reddit_path = os.path.join(RAW, "reddit", "latest.json")
    reddit = json.load(open(reddit_path, encoding="utf-8")) if os.path.exists(reddit_path) else {}
    reddit_tickers = [r["t"] for r in (reddit.get("stocks") or [])]
    reddit_names = {r["t"]: r.get("n") or r["t"] for r in (reddit.get("stocks") or [])}
    reddit_set = set(reddit_tickers)
    etf_set = set(mainstream)
    reddit_only = [t for t in reddit_tickers if t not in stock_set and t not in etf_set]

    meta = {t: dict(m, g=["etf", "reddit"] if t in reddit_set else ["etf"])
            for t, m in mainstream.items()}
    for t in reddit_only:
        meta.setdefault(t, {"t": t, "cat": "Reddit", "n": reddit_names.get(t, t),
                            "net_assets": 0, "g": ["reddit"]})

    jobs = [(t, "stocks" if t in reddit_only else "etf") for t in meta]
    with ThreadPoolExecutor(max_workers=8) as ex:
        results = list(ex.map(lambda j: load_one(j, refresh), jobs))
    ok = sum(1 for _, st, n in results if st in ("ok", "fresh") and n >= MIN_SESSIONS)
    print(f"etf: history {ok}/{len(jobs)} ready (ETF {len(mainstream)} + "
          f"Reddit-only {len(reddit_only)})", flush=True)
    failed = [(s, st) for s, st, n in results if n < MIN_SESSIONS]
    if failed:
        print("  no usable history:", ", ".join(f"{s}({st})" for s, st in failed[:12]), flush=True)

    # ---- 1. small mainstream ETF list (browser copy for the watchlist)
    quoted = {}
    for t, m in mainstream.items():
        p = os.path.join(PX, f"{t}.js")
        rows = pxstore.read(p) if os.path.exists(p) else []
        quoted[t] = (rows[-1][1], rows[-1][2]) if rows else (0, 0)
    listing = [[t, m["n"], round(quoted[t][0], 2), None, None,
                m["cat"], round((m.get("net_assets") or 0) / 1e9, 2)]
               for t, m in mainstream.items()]
    web = {"as_of": ms.get("as_of"), "source": "Nasdaq screener, size-verified "
           "(see source_validation.json)", "count": len(listing),
           "listed_count": ms.get("listed_count"), "etfs": listing}
    wtext = json.dumps(web, ensure_ascii=False, separators=(",", ":"))
    with open(os.path.join(SITE_DATA, "etf_list.json"), "w", encoding="utf-8") as f:
        f.write(wtext)
    with open(os.path.join(SITE_DATA, "etf_list.js"), "w", encoding="utf-8") as f:
        f.write("window.DIPGOD_ETFLIST=" + wtext + ";")
    print(f"etf: list {len(listing)} mainstream ETFs (+ browser copy)", flush=True)

    # ---- 2. rows for the main screener table
    bench = pxstore.read(os.path.join(PX, "_BENCH.js"))
    bmap = {b[0]: b[1] for b in bench}
    rows_out = []
    for t, m in meta.items():
        r = build_row(t, m, pxstore.read(os.path.join(PX, f"{t}.js")), bmap)
        if r:
            rows_out.append(r)
    rows_out.sort(key=lambda x: x["t"])
    extra = {
        "generated_at": datetime.datetime.now(datetime.timezone.utc)
                        .isoformat(timespec="seconds").replace("+00:00", "Z"),
        "as_of": scr.get("as_of"),
        "count": len(rows_out),
        "etf_count": sum(1 for r in rows_out if "etf" in r["g"]),
        "reddit": reddit_tickers,
        "categories": etf_universe.CATEGORY_ZH,
        "rows": rows_out,
    }
    def write_extra():
        etext = json.dumps(extra, ensure_ascii=False, separators=(",", ":"))
        with open(os.path.join(SITE_DATA, "extra_rows.json"), "w", encoding="utf-8") as f:
            f.write(etext)
        web_data.write("extra_rows")

    write_extra()
    print(f"etf: {len(rows_out)} screener rows ({extra['etf_count']} ETF + "
          f"{len(rows_out) - extra['etf_count']} Reddit-only)", flush=True)

    # ---- 3. replay the stock rules over ETFs only
    by_etf, agg, base_rs = [], {"buy": [], "sell": []}, []
    pooled = {"buy": [], "sell": []}
    for t in mainstream:
        rows = pxstore.read(os.path.join(PX, f"{t}.js"))
        if len(rows) < MIN_SESSIONS:
            continue
        base_rs.extend(baseline_returns(rows))
        ev = evaluate(t, rows, bench)
        if not ev:
            continue
        for k in ("buy", "sell"):
            st = ev["stats"][k]
            if st:
                pooled[k].extend(st.pop("rs"))
        by_etf.append({"t": t, **ev})
        for k in ("buy", "sell"):
            st = ev["stats"][k]
            if st:
                agg[k].append(st)
    summary = {}
    for k, parts in agg.items():
        if not parts or not pooled[k]:
            summary[k] = None
            continue
        rs = pooled[k]
        summary[k] = {
            "etfs": len(parts),
            "signals": len(rs),
            "win20": round(sum(1 for x in rs if x > 0) / len(rs) * 100, 1),
            "med20": round(statistics.median(rs), 2),
            "win20_per_etf_mean": round(statistics.mean(p["win"] for p in parts), 1),
        }
    baseline = ({"n": len(base_rs),
                 "win20": round(sum(1 for x in base_rs if x > 0) / len(base_rs) * 100, 1),
                 "med20": round(statistics.median(base_rs), 2)} if base_rs else None)
    out = {
        "generated_at": datetime.datetime.now(datetime.timezone.utc)
                        .isoformat(timespec="seconds").replace("+00:00", "Z"),
        "source": "Yahoo ETF daily history; rules from signal_rules.py",
        "list_count": len(listing),
        "listed_count": ms.get("listed_count"),
        "history_count": len(by_etf),
        "rules": {"span": sr.SPAN, "low": sr.LOW, "high": sr.HIGH, "move": sr.MOVE, "climb": sr.CLIMB, "alone": sr.ALONE, "dip": sr.DIP, "up_low": sr.UP_LOW, "up_fall": sr.UP_FALL, "up_dip": sr.UP_DIP, "up_further": sr.UP_FURTHER, "z20": sr.Z20, "quiet": sr.QUIET, "further": sr.FURTHER},
        "baseline": baseline,
        "summary": summary,
        "note": "win20 pools every signal; per-ETF averaging inflates tiny samples. "
                "The rules were chosen on stocks and not validated on ETFs.",
        "today": {
            "buy": [x["t"] for x in by_etf if "buy" in x["today"]],
            "sell": [x["t"] for x in by_etf if "sell" in x["today"]],
        },
        "etfs": by_etf,
    }
    text = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
    with open(os.path.join(SITE_DATA, "etf_signals.json"), "w", encoding="utf-8") as f:
        f.write(text)
    with open(os.path.join(SITE_DATA, "etf_signals.js"), "w", encoding="utf-8") as f:
        f.write("window.DIPGOD_ETF=" + text + ";")
    # the ETF chip needs its own evidence numbers available synchronously
    extra["evidence"] = {"baseline": baseline, "summary": summary,
                         "note": out["note"]}
    write_extra()
    save_json(os.path.join(ETFDIR, "etf_stats.json"), {
        "generated_at": out["generated_at"], "list_count": len(listing),
        "history_count": len(by_etf), "summary": summary, "baseline": baseline,
    }, indent=1)
    print(f"etf: rules replayed on {len(by_etf)} ETFs · "
          f"today buy {len(out['today']['buy'])} / sell {len(out['today']['sell'])}", flush=True)
    if baseline:
        print(f"  baseline (random day): {baseline['n']} samples, 20d win "
              f"{baseline['win20']}%, median {baseline['med20']}%", flush=True)
    for k in ("buy", "sell"):
        if summary[k]:
            gap = round(summary[k]["win20"] - baseline["win20"], 1) if baseline else None
            print(f"  {k}: {summary[k]['signals']} signals, 20d win "
                  f"{summary[k]['win20']}%, median {summary[k]['med20']}%"
                  f" · vs baseline {gap:+}pp" if gap is not None else "", flush=True)


if __name__ == "__main__":
    main()
