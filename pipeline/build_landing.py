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
import signal_rules as sr  # noqa: E402
from common import SITE_DATA  # noqa: E402


def load(name):
    with open(os.path.join(SITE_DATA, f"{name}.json"), encoding="utf-8") as f:
        return json.load(f)


def today():
    """(date, buys, sells); each entry is (row, kinds). The signals are the markers dated today on the charts."""
    scr, extra, recent = load("screener"), load("extra_rows"), load("recent")
    pool = {s["t"]: s for s in scr["stocks"]}
    for r in extra["rows"]:
        pool.setdefault(r["t"], r)
    side = {"buy": [], "sell": []}
    for t, (d, way, kind, _) in recent["rows"].items():
        if d == scr["as_of"] and t in pool:
            side[way].append((pool[t], [kind]))
    side["buy"].sort(key=lambda r: -(r[0].get("rs12") or 0))
    side["sell"].sort(key=lambda r: -(r[0].get("dd52") or 0))
    return scr["as_of"], side["buy"], side["sell"]


def alerts(as_of, buys, sells):
    def side(rows):
        return {s["t"]: {"n": s.get("n"), "px": s.get("px"), "chg": s.get("chg"), "k": k} for s, k in rows}
    return {"as_of": as_of, "buy": side(buys), "sell": side(sells)}


SHOWN = 252      # sessions on the chart


def history(s, as_of, bmap, params):
    """One year of closes with the signals on them, or None without enough prices."""
    rows = [r for r in pxstore.read(os.path.join(SITE_DATA, "px", f"{s['t']}.js")) or [] if r[0] <= as_of]
    if len(rows) <= sr.WARMUP + SHOWN or rows[-1][0] != as_of or abs(rows[-1][1] / s["px"] - 1) > 0.01:
        return None
    dates, c = [r[0] for r in rows], [r[1] for r in rows]
    hits = sr.signals(dates, c, bmap, *sr.rules_for(params, s["t"]))
    first = len(c) - SHOWN
    return {"d": dates[first:], "c": [float(f"{x:.5g}") for x in c[first:]],
            "m": [[i - first, k] for k in ("buy", "sell") for i in hits[k] if i >= first]}


def compute(as_of, buys, sells):
    bmap, params = dict(load("screener")["bench"]), load("signal_params")

    def picks(rows, n):
        """Names people know first: index members, then the rest, each in signal order."""
        out = []
        for s, k in sorted(rows, key=lambda r: not {"sp500", "ndx"} & set(r[0].get("g") or [])):
            h = history(s, as_of, bmap, params)
            if h:
                out.append({f: s.get(f) for f in ("t", "n", "px", "chg", "r1m", "spark")} | {"k": k} | h)
            if len(out) == n:
                break
        return out

    top = picks(buys, 4) + picks(sells, 4)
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
        "as_of": as_of, "buy": len(buys), "sell": len(sells),
        "days": days, "top": top,
        "filer": {"name": filer["name"], "quarter": filer["quarter"],
                  "top": [{"t": p["ticker"], "w": p["weight"]} for p in filer["top"] if p.get("ticker")][:7]},
        "falls": {"now": spx["current"]["path"] if spx["current"] else [],
                  "past": [p["path"] for p in past]},
    }


def main():
    day = today()
    with open(os.path.join(SITE_DATA, "signals_today.json"), "w", encoding="utf-8") as f:
        json.dump(alerts(*day), f, ensure_ascii=False, separators=(",", ":"))
    body = json.dumps(compute(*day), ensure_ascii=False, separators=(",", ":"))
    for ext, text in (("json", body), ("js", f"window.DIPGOD_LANDING={body};\n")):
        with open(os.path.join(SITE_DATA, f"landing.{ext}"), "w", encoding="utf-8") as f:
            f.write(text)
    print(f"landing: {len(body) / 1024:.1f} KB")


if __name__ == "__main__":
    main()
