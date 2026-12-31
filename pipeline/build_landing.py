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
from datetime import date

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pxstore  # noqa: E402
import signal_log  # noqa: E402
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


def logo_file(t):
    return os.path.join(SITE_DATA, "..", "assets", "logos", f"{t}.webp")


def alerts(as_of, buys, sells):
    def side(rows):   # i: there is a logo file
        return {s["t"]: {"n": s.get("n"), "px": s.get("px"), "chg": s.get("chg"), "k": k, "i": int(os.path.exists(logo_file(s["t"])))} for s, k in rows}
    return {"as_of": as_of, "buy": side(buys), "sell": side(sells)}


# Past stretches shown in the product window: large companies, 378 sessions, at least three
# signals, every one of them close to a turn. They are a selection (about 3 in 10 signals of the
# 200 largest companies do this well).
EXAMPLES = [("BLK", "2025-02-24"), ("COST", "2025-01-03"), ("CSCO", "2022-05-02"), ("HSBC", "2022-01-07"), ("GOOGL", "2023-07-31")]
SHOWN, AFTER = 378, 60


def near_turn(c, i, side):
    """The next 60 sessions moved the signal's way by a tenth or more, and little the other way first or after."""
    w = c[i + 1:i + 1 + AFTER]
    up, down = max(w) / c[i] - 1, min(w) / c[i] - 1
    return up >= .12 and down >= -.06 if side == "buy" else down <= -.10 and up <= .05


def example(t, name, start):
    """One stretch with all of its signals, or None if the rules no longer place them near the turns."""
    rows = pxstore.read(os.path.join(SITE_DATA, "px", f"{t}.js")) or []
    dates, c = [r[0] for r in rows], [r[1] for r in rows]
    if start not in dates or dates.index(start) + SHOWN + AFTER > len(c):
        return None
    a, hits = dates.index(start), signal_log.signals(t, dates, c)
    marks = sorted((i, side) for side in ("buy", "sell") for i in hits[side] if a <= i < a + SHOWN)
    if len(marks) < 3 or not all(near_turn(c, i, side) for i, side in marks):
        return None
    # the largest move from one signal to the next of the other side
    legs = [(p[0], q[0]) for p, q in zip(marks, marks[1:]) if p[1] != q[1]]
    x, y = max(legs, key=lambda g: abs(c[g[1]] / c[g[0]] - 1))
    return {"t": t, "n": name, "from": dates[x], "to": dates[y], "move": round((c[y] / c[x] - 1) * 100, 1),
            "d0": start, "gaps": "".join(str((date.fromisoformat(q) - date.fromisoformat(p)).days) for p, q in zip(dates[a:], dates[a + 1:a + SHOWN])),
            "c": [float(f"{v:.4g}") for v in c[a:a + SHOWN]], "m": [[i - a, side] for i, side in marks]}


LEAD, LEG, TAIL = 10, 40, 4      # points drawn before a signal, up to the opposite one, and after it (modules.js: `trace`)


def shape(c, i, j):
    """The closes around the move from i to j as whole numbers from 0 (lowest) to 99 (highest). The two
    signals always fall on the same points, so every small chart has its marks in the same places."""
    out = []
    for k in range(-LEAD, LEG + TAIL + 1):
        x = i + (j - i) * k / LEG
        if x > len(c) - 1:
            break
        a = int(max(x, 0))
        b = min(a + 1, len(c) - 1)
        out.append(c[a] + (c[b] - c[a]) * (max(x, 0) - a))
    lo, hi = min(out), max(out)
    return [round((v - lo) / ((hi - lo) or 1) * 99) for v in out]


def wins(since="2020-01-01", names=150, buys=24, sells=12):
    """The best past signals of the largest companies for the running line: one per company and side,
    measured to the next opposite signal, as [ticker, side, move %, from, to, shape]. Two buys, then a sell."""
    rows = [s for s in load("screener")["stocks"] if {"sp500", "ndx"} & set(s.get("g") or [])]
    best = {"buy": [], "sell": []}
    for s in sorted(rows, key=lambda s: -(s.get("cap") or 0))[:names]:
        px = pxstore.read(os.path.join(SITE_DATA, "px", f"{s['t']}.js")) or []
        d, c = [r[0] for r in px], [r[1] for r in px]
        hits = signal_log.signals(s["t"], d, c) if len(c) > 600 else {"buy": [], "sell": []}
        for side, other in (("buy", "sell"), ("sell", "buy")):
            legs = [(i, next((j for j in hits[other] if j > i), None)) for i in hits[side] if d[i] >= since]
            moves = [(c[j] / c[i] - 1, s["t"], d[i], d[j], i, j) for i, j in legs if j]
            if moves:
                *top, i, j = (max if side == "buy" else min)(moves)
                best[side].append((*top, shape(c, i, j)))
    up = sorted(best["buy"], reverse=True)[:buys]
    held = {r[1] for r in up}
    down = [r for r in sorted(best["sell"]) if r[1] not in held][:sells]
    out = []
    for i, r in enumerate(up):
        out.append(("buy", r))
        if i % 2 and i // 2 < len(down):
            out.append(("sell", down[i // 2]))
    return [[t, side, round(m * 100), a, b, line] for side, (m, t, a, b, line) in out]


UP = ("flag", "cup", "ihs", "dbot", "atri")


def breakout(pool):
    """The newest breakout with a target, in the order of the patterns page: flags first, then large companies.
    A bearish one only when nothing has broken upwards."""
    rows = [r for r in load("patterns")["rows"] if r["t"] in pool]
    rows = [r for r in rows if r["k"] in UP] or rows
    if not rows:
        return None
    r = max(rows, key=lambda r: (r["k"] == "flag", r["d"], pool[r["t"]].get("cap") or 0))
    return {"n": pool[r["t"]].get("n"), "y": [p[1] for p in r["points"]]} | {f: r[f] for f in ("t", "k", "c", "x", "goal1", "goal", "fail")}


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


def wall(pool, n=168):
    """The largest companies for the wall on the landing page, each logo once: share classes use the same file."""
    seen, out = set(), []
    for s in sorted(pool.values(), key=lambda s: -(s.get("cap") or 0)):
        path = logo_file(s["t"])
        if "etf" in (s.get("g") or []) or not os.path.exists(path):
            continue
        with open(path, "rb") as f:
            image, name = f.read(), " ".join((s.get("n") or s["t"]).split()[:2])
        if image not in seen and name not in seen:
            seen |= {image, name}
            out.append(s["t"])
        if len(out) == n:
            break
    return out


def board(pool, n=200):
    """The board behind the landing page: large companies with the day's move, as many up as down where possible."""
    rows = [s for s in sorted(pool.values(), key=lambda s: -(s.get("cap") or 0))
            if s.get("chg") is not None and "etf" not in (s.get("g") or []) and s["t"] not in ("GOOG", "BRK-A", "FOX", "NWS")]
    up, down = [s for s in rows if s["chg"] >= 0], [s for s in rows if s["chg"] < 0]
    half = min(n // 2, len(up), len(down)) or n
    return [[s["t"], round(s["chg"], 2)] for s in up[:half] + down[:half]]


def compute(as_of):
    scr, extra, recent = load("screener"), load("extra_rows"), load("recent")["rows"]
    pool = {s["t"]: s for s in extra["rows"]} | {s["t"]: s for s in scr["stocks"]}
    known = [(r[0], pool[t].get("cap") or 0, t, r[2]) for t, r in recent.items() if t in pool and {"sp500", "ndx"} & set(pool[t].get("g") or [])]
    # the sample email: the newest signals among names people know
    mail = [{f: pool[t].get(f) for f in ("t", "n", "px", "chg")} | {"k": [kind]} for _, _, t, kind in sorted(known, reverse=True)[:3]]
    shown = [e for e in (example(t, pool[t]["n"], start) for t, start in EXAMPLES if t in pool) if e]
    filer = next(f for f in load("holdings")["filers"] if f["id"] == "berkshire")
    spx = load("panic")["markets"][0]
    # only falls that were over within the 120 sessions drawn, so every line ends at its low
    past = sorted((p for p in spx["past"] if p["days"] <= 120), key=lambda p: p["peak"], reverse=True)[:9]
    return {
        "as_of": as_of, "examples": shown, "mail": mail, "wall": wall(pool), "board": board(pool),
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
    line = json.dumps(wins(), separators=(",", ":"))
    for name, text in (("landing.json", body), ("landing.js", f"window.DIPGOD_LANDING={body};\n"),
                       ("wins.json", line), ("wins.js", f"window.DIPGOD_WINS={line};\n")):
        with open(os.path.join(SITE_DATA, name), "w", encoding="utf-8") as f:
            f.write(text)
    print(f"landing: {len(body) / 1024:.1f} KB")


if __name__ == "__main__":
    main()
