"""The few signal, holdings and drawdown figures shown on the landing page.

Also writes site/data/signals_today.json, every buy and sell signal of the day
by ticker, which api/ reads to send watchlist alerts.

The workspace loads the full screener (about 2 MB). The landing page must open
fast, so this script picks the rows and charts it shows and writes about 25 KB to
site/data/landing.js. verify.py recounts the signals.

Usage: python3 pipeline/build_landing.py   (after recent_signals)
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pxstore  # noqa: E402
import signal_log  # noqa: E402
import signal_rules as sr  # noqa: E402
from common import SITE_DATA  # noqa: E402


def load(name):
    with open(os.path.join(SITE_DATA, f"{name}.json"), encoding="utf-8") as f:
        return json.load(f)


def today():
    """(screener date, buys, sells); each entry is (row, kinds)."""
    scr, extra = load("screener"), load("extra_rows")
    pool = {s["t"]: s for s in scr["stocks"]}
    for r in extra["rows"]:
        pool.setdefault(r["t"], r)
    buys = [(s, ["low"]) for s in pool.values() if s.get("sig") == "low"]
    sells = [(s, ["over"]) for s in pool.values() if s.get("sig") == "over"]
    buys.sort(key=lambda r: r[0]["z"])
    sells.sort(key=lambda r: -r[0]["z"])
    return scr["as_of"], buys, sells


def alerts(as_of, buys, sells):
    def side(rows):
        return {s["t"]: {"n": s.get("n"), "px": s.get("px"), "chg": s.get("chg"), "k": k} for s, k in rows}
    return {"as_of": as_of, "buy": side(buys), "sell": side(sells)}


SHOWN = 252      # sessions on the chart


def history(s, as_of):
    """One year of closes with the signals on them, or None without enough prices."""
    rows = [r for r in pxstore.read(os.path.join(SITE_DATA, "px", f"{s['t']}.js")) or [] if r[0] <= as_of]
    if len(rows) <= sr.WARMUP + SHOWN or rows[-1][0] != as_of or abs(rows[-1][1] / s["px"] - 1) > 0.01:
        return None
    dates, c = [r[0] for r in rows], [r[1] for r in rows]
    hits = signal_log.signals(s["t"], dates, c)
    first = len(c) - SHOWN
    return {"d": dates[first:], "c": [float(f"{x:.5g}") for x in c[first:]],
            "m": [[i - first, k] for k in ("buy", "sell") for i in hits[k] if i >= first]}


UP = ("flag", "cup", "ihs", "dbot", "atri")


def breakout(pool):
    """The newest breakout with a target, in the order of the patterns page: flags first, then large companies."""
    rows = [r for r in load("patterns")["rows"] if r["t"] in pool and r.get("goal") and r["k"] in UP]
    if not rows:
        return None
    r = max(rows, key=lambda r: (r["k"] == "flag", r["d"], pool[r["t"]].get("cap") or 0))
    return {"n": pool[r["t"]].get("n"), "y": [p[1] for p in r["points"]]} | {f: r[f] for f in ("t", "k", "c", "x", "goal", "fail")}


def purchases(pool, n=5):
    """The month's largest insider purchases, one per company: ticker, who, role, dollars."""
    out = {}
    for _, t, who, role, usd, _ in load("insiders")["big"]:
        if t in pool and t not in out:
            out[t] = [t, who, role, usd]
    return list(out.values())[:n]


def figures(pool, t="AAPL"):
    """Six fiscal years of revenue, net income and free cash flow."""
    with open(os.path.join(SITE_DATA, "co", f"{t}.js"), encoding="utf-8") as f:
        years = json.loads(f.read().split("=", 2)[2].rstrip().rstrip(";"))["a"]
    return {"t": t, "n": pool[t]["n"], "rows": [[y[0][:4]] + y[1:4] for y in years[-6:]]}


def compute(as_of):
    """Few signals fall on any one day, so the page shows the month: newest first, among names people know."""
    scr, extra, recent = load("screener"), load("extra_rows"), load("recent")["rows"]
    pool = {s["t"]: s for s in extra["rows"]} | {s["t"]: s for s in scr["stocks"]}
    month = {way: [t for t, r in recent.items() if r[1] == way and t in pool] for way in ("buy", "sell")}

    def picks(way, n):
        known = [t for t in month[way] if {"sp500", "ndx"} & set(pool[t].get("g") or [])]
        known.sort(key=lambda t: -(pool[t].get("cap") or 0))
        rest = sorted(set(month[way]) - set(known), key=lambda t: (recent[t][0], pool[t].get("cap") or 0), reverse=True)
        out = []
        for t in sorted(known[:40], key=lambda t: recent[t][0], reverse=True) + known[40:] + rest:
            s, h = pool[t], history(pool[t], as_of)
            if h:
                out.append({f: s.get(f) for f in ("t", "n", "px", "chg", "r1m", "spark")} | {"k": [recent[t][2]], "sd": recent[t][0]} | h)
            if len(out) == n:
                break
        return out

    top = picks("buy", 4) + picks("sell", 4)
    days = top[0]["d"] if top else []
    # stocks share one trading calendar; a row with its own dates (a halted day) keeps them
    for r in top:
        if r["d"] == days:
            del r["d"]
    filer = next(f for f in load("holdings")["filers"] if f["id"] == "berkshire")
    spx = load("panic")["markets"][0]
    # only falls that were over within the 120 sessions drawn, so every line ends at its low
    past = sorted((p for p in spx["past"] if p["days"] <= 120), key=lambda p: p["peak"], reverse=True)[:9]
    return {
        "as_of": as_of, "buy": len(month["buy"]), "sell": len(month["sell"]),
        "days": days, "top": top,
        "filer": {"name": filer["name"], "quarter": filer["quarter"],
                  "top": [{"t": p["ticker"], "w": p["weight"]} for p in filer["top"] if p.get("ticker")][:7]},
        "falls": {"now": spx["current"]["path"] if spx["current"] else [],
                  "past": [p["path"] for p in past]},
        "pattern": breakout(pool), "insiders": purchases(pool), "fin": figures(pool),
    }


def main():
    day = today()
    with open(os.path.join(SITE_DATA, "signals_today.json"), "w", encoding="utf-8") as f:
        json.dump(alerts(*day), f, ensure_ascii=False, separators=(",", ":"))
    body = json.dumps(compute(day[0]), ensure_ascii=False, separators=(",", ":"))
    for ext, text in (("json", body), ("js", f"window.DIPGOD_LANDING={body};\n")):
        with open(os.path.join(SITE_DATA, f"landing.{ext}"), "w", encoding="utf-8") as f:
            f.write(text)
    print(f"landing: {len(body) / 1024:.1f} KB")


if __name__ == "__main__":
    main()
