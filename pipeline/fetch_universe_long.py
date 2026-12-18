"""Fetch split-adjusted daily history for the whole universe, in batches.

Yahoo and Stooq block bulk requests, but Nasdaq's public quote API is keyless
and returns full daily history. Two modes keep the load polite:

  * missing tickers are fetched in full (ten years)
  * tickers already on disk only ask for the days since their last session,
    and the response is appended. A five-day overlap is compared against the
    stored series, so a split or a re-adjusted dividend triggers a full refetch
    instead of silently stitching two incompatible price bases together.

The default batch covers the whole universe in one daily run (Nasdaq has no
documented per-day or per-batch cap; 8 workers x 24 requests measured 24/200).
Progress is resumable: whatever is left stays pending for the next run.

Output: site/data/px/{T}.js (single copy, see pipeline/pxstore.py)

Usage:
  python3 pipeline/fetch_universe_long.py                 # 400 tickers, 8 workers
  python3 pipeline/fetch_universe_long.py --batch 1200 --workers 12
  python3 pipeline/fetch_universe_long.py --status        # coverage report only
  python3 pipeline/fetch_universe_long.py --force --batch 50
"""
from __future__ import annotations

import datetime
import json
import os
import sys
import threading
import time
from concurrent.futures import ThreadPoolExecutor

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pxstore  # noqa: E402
from common import RAW, save_json  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PX = os.path.join(ROOT, "site", "data", "px")
STATE = os.path.join(RAW, "universe_state.json")
UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/120 Safari/537.36")

FROM = "2016-01-01"
BATCH = 3200          # whole universe in one run; override with --batch N
WORKERS = 8
FORCE = "--force" in sys.argv
STATUS_ONLY = "--status" in sys.argv
for flag, default in (("--batch", BATCH), ("--workers", WORKERS)):
    if flag in sys.argv:
        val = int(sys.argv[sys.argv.index(flag) + 1])
        if flag == "--batch":
            BATCH = val
        else:
            WORKERS = val
if "--from" in sys.argv:
    FROM = sys.argv[sys.argv.index("--from") + 1]


def num(s):
    return float(str(s).replace("$", "").replace(",", "").strip() or 0)


def fetch(sym, frm, to):
    import urllib.request
    url = (f"https://api.nasdaq.com/api/quote/{sym}/historical?assetclass=stocks"
           f"&fromdate={frm}&todate={to}&limit=9999")
    req = urllib.request.Request(url, headers={
        "User-Agent": UA, "Accept": "application/json",
        "Origin": "https://www.nasdaq.com", "Referer": "https://www.nasdaq.com/",
    })
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode("utf-8", "ignore"))


def parse(payload):
    rows = ((payload.get("data") or {}).get("tradesTable") or {}).get("rows") or []
    out = []
    for r in rows:
        try:
            d = datetime.datetime.strptime(r["date"], "%m/%d/%Y").strftime("%Y-%m-%d")
            c = num(r["close"])
            v = int(num(r.get("volume", 0)))
        except (KeyError, ValueError, TypeError):
            continue
        if c > 0:
            out.append((d, c, v))
    out.sort(key=lambda x: x[0])
    return out


def symbols_for(t):
    """Nasdaq spells class shares three ways: BRK-A, BRK.A, BRK/A."""
    if "-" not in t:
        return [t]
    return [t, t.replace("-", "."), t.replace("-", "/")]


def fetch_any(t, frm, to):
    """Try every spelling; an empty payload for one does not mean no data."""
    had_error = False
    for sym in symbols_for(t):
        for attempt in range(2):
            try:
                rows = parse(fetch(sym, frm, to))
                if rows:
                    return rows
                break                      # valid response, just no rows: next spelling
            except Exception:  # noqa: BLE001
                had_error = True
                time.sleep(1.0 * (attempt + 1))
    # None = could not reach the endpoint, [] = reached it and there is nothing
    return None if had_error else []


def full_fetch(t):
    rows = fetch_any(t, FROM, datetime.date.today().isoformat())
    if not rows or len(rows) < 200:
        return 0
    pxstore.write_js(os.path.join(PX, f"{t}.js"), t, rows)
    return len(rows)


def inc_fetch(t, path, last):
    """Append sessions after `last`; refetch fully when the price basis changed."""
    overlap_start = (datetime.date.fromisoformat(last) - datetime.timedelta(days=6)).isoformat()
    rows = fetch_any(t, overlap_start, datetime.date.today().isoformat())
    if rows is None:
        return -1
    if not rows:
        os.utime(path, None)          # nothing new (weekend/holiday): mark checked
        return 0

    have = {r[0]: r[1] for r in pxstore.read(path)}
    # compare the overlapping sessions; a mismatch means the series was re-based
    for day, close, _ in rows:
        if day in have and abs(close - have[day]) > max(0.01, have[day] * 0.01):
            return full_fetch(t)

    merged = pxstore.read(path)
    seen = {r[0] for r in merged}
    added = 0
    for day, close, vol in rows:
        if day not in seen:
            merged.append((day, close, vol))
            added += 1
    merged.sort(key=lambda x: x[0])
    pxstore.write_js(path, t, merged)
    return added


def load_tickers():
    p = os.path.join(RAW, "universe_target.json")
    if os.path.exists(p):
        return json.load(open(p, encoding="utf-8"))["tickers"]
    return json.load(open(os.path.join(RAW, "universe.json"), encoding="utf-8"))["tickers"]


def load_state():
    if not os.path.exists(STATE):
        return {}
    try:
        return json.load(open(STATE, encoding="utf-8"))
    except json.JSONDecodeError:
        return {}


def plan(tickers, cooldown=None):
    """Split the universe into full fetches and incremental updates."""
    today = datetime.date.today().isoformat()
    full, inc = [], []
    for t in tickers:
        if cooldown and cooldown.get(t, "") > today:
            continue          # recently failed; retry after the cooldown
        path = os.path.join(PX, f"{t}.js")
        if not os.path.exists(path):
            full.append(t)
            continue
        last = pxstore.last_date(path)
        if not last:
            full.append(t)
            continue
        if FORCE:
            full.append(t)
            continue
        age = (time.time() - os.path.getmtime(path)) / 3600.0
        if age < 20:
            continue
        inc.append((last, t))
    inc.sort()
    return full, [t for _, t in inc]


def main():
    os.makedirs(PX, exist_ok=True)
    tickers = load_tickers()
    prev = load_state()
    cooldown = prev.get("cooldown") or {}
    full, inc = plan(tickers, cooldown)
    skipped_cd = sum(1 for t in tickers if cooldown.get(t, "") > datetime.date.today().isoformat())
    have = len([f for f in os.listdir(PX) if f.endswith(".js")]) - 1   # minus _BENCH

    if STATUS_ONLY:
        print(f"universe {len(tickers)} · on disk {have} · missing {len(full)} · "
              f"stale {len(inc)} · cooling {skipped_cd}")
        return

    todo = ([(t, "full") for t in full] + [(t, "inc") for t in inc])[:BATCH]
    if not todo:
        print(f"universe {len(tickers)} · nothing to do (all {have} files fresh)")
        return

    print(f"universe {len(tickers)} · on disk {have} · missing {len(full)} · "
          f"stale {len(inc)} · cooling {skipped_cd} → fetching {len(todo)} this batch", flush=True)

    lock = threading.Lock()
    st = {"ok": 0, "fail": 0, "rows": 0, "n": 0, "done": 0}
    fails = []
    t0 = time.time()

    def work(item):
        t, kind = item
        try:
            if kind == "full":
                n = full_fetch(t)
            else:
                n = inc_fetch(t, os.path.join(PX, f"{t}.js"), pxstore.last_date(os.path.join(PX, f"{t}.js")))
        except Exception:  # noqa: BLE001
            n = -1
        with lock:
            st["n"] += 1
            if n > 0 or (n == 0 and kind == "inc"):
                st["ok"] += 1
                st["rows"] += max(0, n)
            else:
                st["fail"] += 1
                fails.append(t)
            if st["n"] % 50 == 0:
                el = time.time() - t0
                rate = st["n"] / el * 60 if el else 0
                print(f"  {st['n']}/{len(todo)} ok={st['ok']} fail={st['fail']} "
                      f"rows={st['rows']} {rate:.0f}/min", flush=True)

    with ThreadPoolExecutor(max_workers=WORKERS) as ex:
        list(ex.map(work, todo))

    elapsed = time.time() - t0
    remaining = len(full) + len(inc) - len(todo)
    retry = (datetime.date.today() + datetime.timedelta(days=7)).isoformat()
    for t in fails:
        cooldown[t] = retry
    for t, _ in todo:
        if t not in fails:
            cooldown.pop(t, None)
    save_json(STATE, {
        "updated": datetime.datetime.now().isoformat(timespec="seconds"),
        "universe": len(tickers),
        "on_disk": len([f for f in os.listdir(PX) if f.endswith(".js")]) - 1,
        "batch": len(todo),
        "remaining": remaining,
        "failed_total": sorted(set(prev.get("failed_total") or []) | set(fails))[:200],
        "cooldown": cooldown,
        "last_batch": {"ok": st["ok"], "fail": st["fail"], "rows": st["rows"],
                       "seconds": round(elapsed)},
    })
    print(f"done {st['ok']}/{len(todo)} in {elapsed / 60:.1f} min · "
          f"{st['rows']} new rows · remaining {remaining}", flush=True)
    if fails:
        print("failed:", ",".join(fails[:30]), flush=True)


if __name__ == "__main__":
    main()
