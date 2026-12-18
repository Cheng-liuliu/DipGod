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
  2. keeps a single copy of each daily history in site/data/px/{T}.js - the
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
import pxstore  # noqa: E402
from backtest_signals import BUY, SELL, COOL, WARMUP, sma, rsi_w, rolling  # noqa: E402
from build_screener import (sma as bs_sma, rsi_series, rolling_vol,  # noqa: E402
                            pct_rank, ret, spark_values)
from common import RAW, SITE_DATA, is_fresh, save_json  # noqa: E402
import etf_universe  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ETFDIR = os.path.join(RAW, "etf")
PX = os.path.join(SITE_DATA, "px")
UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/124.0 Safari/537.36")
FROM = "2016-01-01"
MIN_SESSIONS = 260          # same bar as build_screener.py (needs a 200DMA)


def headers():
    return {"Accept": "application/json", "Origin": "https://www.nasdaq.com",
            "Referer": "https://www.nasdaq.com/"}


def fetch_json(url, timeout=45):
    # curl backend: urllib truncates Nasdaq's larger responses (IncompleteRead)
    import subprocess
    cmd = ["curl", "-sL", "--compressed", "--http1.1", "--retry", "1",
           "--retry-delay", "1", "--max-time", str(timeout), "-A", UA]
    for k, v in headers().items():
        cmd += ["-H", f"{k}: {v}"]
    cmd.append(url)
    p = subprocess.run(cmd, capture_output=True)
    if p.returncode != 0 or not p.stdout:
        raise RuntimeError((p.stderr or b"").decode("utf-8", "ignore")[:120] or "empty response")
    return json.loads(p.stdout.decode("utf-8", "ignore"))


def num(s):
    try:
        return float(str(s).replace("$", "").replace(",", "").strip())
    except (TypeError, ValueError):
        return 0.0


def parse_rows(payload):
    rows = ((payload.get("data") or {}).get("tradesTable") or {}).get("rows") or []
    out = []
    for r in rows:
        try:
            d = datetime.datetime.strptime(r["date"], "%m/%d/%Y").strftime("%Y-%m-%d")
            c = num(r.get("close"))
            v = int(num(r.get("volume", 0)))
        except (KeyError, ValueError, TypeError):
            continue
        if c > 0:
            out.append((d, c, v))
    out.sort(key=lambda x: x[0])
    return out


def history_url(sym, frm, assetclass):
    to = datetime.date.today().isoformat()
    return (f"https://api.nasdaq.com/api/quote/{sym}/historical?assetclass={assetclass}"
            f"&fromdate={frm}&todate={to}&limit=9999")


def load_one(job, refresh):
    """job = (ticker, assetclass). Writes into the shared site/data/px store.

    A Reddit ticker can be an ETF under a name that does not look like one, so
    when the primary asset class returns nothing we try the other one too.
    """
    sym, cls = job
    path = os.path.join(PX, f"{sym}.js")
    if not refresh and os.path.exists(path) and is_fresh(path, 20.0):
        return sym, "fresh", len(pxstore.read(path))
    frm = FROM
    if not refresh and os.path.exists(path):
        last = pxstore.last_date(path)
        if last:
            frm = (datetime.date.fromisoformat(last) - datetime.timedelta(days=6)).isoformat()
    rows = []
    windows = [frm] if frm == FROM else [frm, FROM]
    for window in windows:
        for asset in (cls, "stocks" if cls == "etf" else "etf"):
            try:
                rows = parse_rows(fetch_json(history_url(sym, window, asset)))
            except Exception:  # noqa: BLE001
                rows = []
            if rows:
                break
        if rows:
            frm = window
            break
    if not rows:
        return sym, "no data", 0
    old = pxstore.read(path) if os.path.exists(path) else []
    have = {r[0]: r[1] for r in old}
    for day, close, _ in rows:
        if day in have and abs(close - have[day]) > max(0.01, have[day] * 0.01):
            if frm != FROM:
                rows = parse_rows(fetch_json(history_url(sym, FROM, cls)))
            break
    merged = {r[0]: r for r in old}
    for r in rows:
        merged[r[0]] = r
    final = sorted(merged.values(), key=lambda x: x[0])
    if len(final) < MIN_SESSIONS:
        return sym, "too short", len(final)
    pxstore.write_js(path, sym, final)
    return sym, "ok", len(final)


def build_row(sym, meta, rows):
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
        "n": meta.get("n") or sym,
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
        "offHigh": None,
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
    """Expanding percentile, O(n log n), equivalent to backtest_signals.expanding_pct."""
    out, seen = [None] * len(series), []
    for i, x in enumerate(series):
        if x is None:
            continue
        bisect.insort(seen, x)
        if len(seen) >= min_n:
            out[i] = bisect.bisect_right(seen, x) / len(seen) * 100
    return out


def baseline_returns(rows):
    if not rows or len(rows) < WARMUP + 21:
        return []
    c = [r[1] for r in rows]
    out = []
    for i in range(WARMUP, len(c) - 20, 3):
        r = (c[i + 20] / c[i] - 1) * 100
        if -90 < r < 300:
            out.append(r)
    return out


def evaluate(rows, bench):
    """Replay the stock rules over one ETF, return trade stats + today's state."""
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
    rsiP = pct_fast(rsi)
    bmap = {b[0]: b[1] for b in bench}
    bdates = [b[0] for b in bench]
    bidx = {d: i for i, d in enumerate(bdates)}

    hits = {"buy": [], "sell": []}
    cool = {"buy": -99, "sell": -99}
    for i in range(WARMUP, n):
        chg = c[i] - c[i - 1]
        if (i - cool["buy"] > COOL and chg > 0 and d5[i] is not None and d5[i] >= BUY["d5"]
                and offLow[i] is not None and offLow[i] >= BUY["offLow"]
                and ((d20[i] is not None and d20[i] <= BUY["d20"] and rsi[i] is not None
                      and rsi[i] <= BUY["rsi"])
                     or (dd52[i] is not None and dd52[i] <= BUY["dd"]
                         and pos52[i] is not None and pos52[i] <= BUY["pos"]))):
            hits["buy"].append(i)
            cool["buy"] = i
        if (i - cool["sell"] > COOL and chg < 0 and d5[i] is not None and d5[i] <= SELL["d5"]
                and ((rsiP[i] is not None and rsiP[i] >= SELL["rsiP"]
                      and pos52[i] is not None and pos52[i] >= SELL["pos52"]
                      and d200[i] is not None and d200[i] >= SELL["d200"])
                     or (rsi[i] is not None and rsi[i] >= SELL["exhRsi"]
                         and dd52[i] is not None and dd52[i] >= SELL["exhDD"]))):
            hits["sell"].append(i)
            cool["sell"] = i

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
        "today": [k for k, v in hits.items() if v and v[-1] == n - 1],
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
        f.write("window.SIGNALYST_ETFLIST=" + wtext + ";")
    print(f"etf: list {len(listing)} mainstream ETFs (+ browser copy)", flush=True)

    # ---- 2. rows for the main screener table
    rows_out = []
    for t, m in meta.items():
        r = build_row(t, m, pxstore.read(os.path.join(PX, f"{t}.js")))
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
        with open(os.path.join(SITE_DATA, "extra_rows.js"), "w", encoding="utf-8") as f:
            f.write("window.SIGNALYST_EXTRA=" + etext + ";")

    write_extra()
    print(f"etf: {len(rows_out)} screener rows ({extra['etf_count']} ETF + "
          f"{len(rows_out) - extra['etf_count']} Reddit-only)", flush=True)

    # ---- 3. replay the stock rules over ETFs only
    bench = pxstore.read(os.path.join(PX, "_BENCH.js"))
    by_etf, agg, base_rs = [], {"buy": [], "sell": []}, []
    pooled = {"buy": [], "sell": []}
    for t in mainstream:
        rows = pxstore.read(os.path.join(PX, f"{t}.js"))
        if len(rows) < MIN_SESSIONS:
            continue
        base_rs.extend(baseline_returns(rows))
        ev = evaluate(rows, bench)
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
        "source": "Nasdaq ETF daily history; rules imported from backtest_signals.py",
        "list_count": len(listing),
        "listed_count": ms.get("listed_count"),
        "history_count": len(by_etf),
        "rules": {"buy": BUY, "sell": SELL, "cooldown": COOL},
        "baseline": baseline,
        "summary": summary,
        "note": "win20 pools every signal; per-ETF averaging inflates tiny samples. "
                "See data/raw/etf_edge_validation.json for clustered bootstrap, "
                "matched random-day control, costs and the out-of-sample split.",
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
        f.write("window.SIGNALYST_ETF=" + text + ";")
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
