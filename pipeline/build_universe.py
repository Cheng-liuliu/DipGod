"""Build the stock universe: S&P 500 + Nasdaq-100 + Russell 1000 + Russell 2000.

Russell membership is not freely downloadable (iShares serves a bot challenge),
so the two Russell buckets are approximated by market-cap rank from Nasdaq's
public screener list: ranks 1-1000 stand in for the Russell 1000, ranks
1001-3000 for the Russell 2000. Membership is therefore close but not exact.

When Nasdaq cannot be reached (it does not answer cloud data centres, so the
scheduled GitHub run never reaches it) the last saved target is kept; on a
fresh machine the copy committed at pipeline/seed/universe_target.json is used.
Market caps in a kept copy are rolled forward with each stock's price change
(cap_px keeps the close each cap was last measured at),
so the cap column and the Russell ranks do not freeze; membership itself only
changes on a run that reaches Nasdaq.

Outputs:
  data/raw/universe_meta.json    full screener list (symbol, name, cap, sector)
  data/raw/universe_target.json  deduplicated union + per-ticker membership

Usage: python3 pipeline/build_universe.py [--refresh]
"""
from __future__ import annotations

import datetime
import json
import os
import re
import sys

import shutil

import pxstore
from common import RAW, SITE_DATA, http_get, is_fresh, nasdaq_reachable, save_json, seed_path

UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/120 Safari/537.36")
REFRESH = "--refresh" in sys.argv
AGE = 24.0

# names that are funds or derivatives rather than operating companies
SKIP_NAME = re.compile(
    r"\b(warrants?|units?|rights?|preferred|depositary|notes?|bonds?|funds?|etfs?)\b"
    r"|\btrust\b.*\b(fund|shares|series)\b"
    r"|\bacquisition corp", re.I)


def num(s):
    try:
        return float(str(s).replace("$", "").replace(",", "").strip())
    except (TypeError, ValueError):
        return 0.0


def norm(sym):
    """Normalise class-share separators to the dash form used everywhere else."""
    return str(sym).strip().upper().replace(".", "-").replace("/", "-")


def cached_json(name, url, headers):
    path = os.path.join(RAW, name)
    if not REFRESH and is_fresh(path, AGE):
        try:
            return json.load(open(path, encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            pass
    raw = http_get(url, tries=3, timeout=60, ua=UA, headers=headers)
    js = json.loads(raw)
    save_json(path, js)
    return js


def load_screener():
    js = cached_json("nasdaq_screener.json",
                     "https://api.nasdaq.com/api/screener/stocks"
                     "?tableonly=true&limit=10000&offset=0&download=true",
                     {"Accept": "application/json", "Referer": "https://www.nasdaq.com/"})
    rows = ((js.get("data") or {}).get("rows")) or []
    out = []
    for r in rows:
        sym = norm(r.get("symbol") or "")
        if not re.fullmatch(r"[A-Z]{1,5}(-[A-Z]{1,2})?", sym):
            continue
        name = (r.get("name") or "").strip()
        # strip the suffixes Nasdaq appends; ADR wording first, or the generic
        # "Shares" rule would leave a stray "… Depositary" behind
        name = re.sub(r"\s+(American Depositary Shares?|Depositary Shares?|Ordinary Shares?|ADR)\b.*$",
                      "", name, flags=re.I).strip()
        name = re.sub(r"\s+(Class [A-Z]\s+)?(Common\s+)?(Stock|Shares?)\b.*$", "", name,
                      flags=re.I).strip()
        name = re.sub(r"\s*\((?:DE|MD|New|Pa|Va|Ohio|Wash|Tex)\)\s*$", "", name,
                      flags=re.I).strip()
        name = name.rstrip(",.").strip()
        if SKIP_NAME.search(name):
            continue
        out.append({"t": sym, "n": name, "cap": num(r.get("marketCap")),
                    "sec": (r.get("sector") or "").strip(),
                    "ind": (r.get("industry") or "").strip(),
                    "ctry": (r.get("country") or "").strip(),
                    "px": num(r.get("lastsale"))})
    out.sort(key=lambda x: -x["cap"])
    return out


def load_ndx():
    js = cached_json("nasdaq100.json",
                     "https://api.nasdaq.com/api/quote/list-type/nasdaq100",
                     {"Accept": "application/json", "Referer": "https://www.nasdaq.com/"})
    rows = (((js.get("data") or {}).get("data") or {}).get("rows")) or []
    return [norm(r.get("symbol")) for r in rows if r.get("symbol")]


def load_sp500():
    path = os.path.join(RAW, "wiki_sp500.html")
    if not os.path.exists(path):
        return []
    h = open(path, encoding="utf-8", errors="ignore").read()
    i = h.find('id="constituents"')
    if i < 0:
        return []
    seg = h[i:h.find("</table>", i)]
    out = []
    for row in seg.split("<tr")[1:]:
        tds = re.findall(r"<td[^>]*>(.*?)</td>", row, re.S)
        if not tds:
            continue
        sym = re.sub(r"<[^>]+>", "", tds[0]).strip()
        sym = norm(sym)
        if re.fullmatch(r"[A-Z]{1,5}(-[A-Z]{1,2})?", sym):
            out.append(sym)
    return out


TARGET = os.path.join(RAW, "universe_target.json")
PX = os.path.join(SITE_DATA, "px")


def close_on_or_before(rows, day):
    last = None
    for d, c, _ in rows:
        if d > day:
            break
        last = c
    return last


def keep_saved(reason):
    """Nasdaq is out of reach: reuse the last target, caps rolled forward by price."""
    try:
        tgt = json.load(open(TARGET, encoding="utf-8"))
    except (OSError, ValueError):
        tgt = {}
    if len(tgt.get("tickers") or []) < 2000:
        shutil.copyfile(seed_path("universe_target.json"), TARGET)
        tgt = json.load(open(TARGET, encoding="utf-8"))
        reason += "; restored from pipeline/seed"
    # cap_px[t] = the close each cap was last measured at; a ticker without one
    # (no price file yet) is measured from the close on the list's own date
    base = tgt.get("as_of")
    caps = tgt.get("caps") or {}
    cap_px = tgt.get("cap_px") or {}
    moved = 0
    for t, cap in list(caps.items()):
        rows = pxstore.read(os.path.join(PX, f"{t}.js"))
        if not rows or not cap:
            continue
        then = cap_px.get(t) or close_on_or_before(rows, base)
        now = rows[-1][1]
        if then and now != then:
            caps[t] = cap * now / then
            moved += 1
        if then:
            cap_px[t] = now
    tgt["caps"], tgt["cap_px"] = caps, cap_px
    tgt.pop("caps_as_of", None)
    save_json(TARGET, tgt)
    print(f"universe: {reason}; keeping {tgt['count']} tickers from {base} "
          f"(caps rolled forward by price for {moved})")


def main():
    if not REFRESH and is_fresh(os.path.join(RAW, "nasdaq_screener.json"), AGE):
        pass                       # today's list is already on disk
    elif not nasdaq_reachable():
        keep_saved("Nasdaq unreachable")
        return
    try:
        rows = load_screener()
    except Exception as exc:  # noqa: BLE001
        keep_saved(f"screener failed ({str(exc)[:60]})")
        return
    if len(rows) < 2000:
        keep_saved(f"screener returned only {len(rows)} rows")
        return
    try:
        ndx = set(load_ndx())
    except Exception:  # noqa: BLE001
        prev = (json.load(open(TARGET, encoding="utf-8")).get("membership") or {}) \
            if os.path.exists(TARGET) else {}
        ndx = {t for t, g in prev.items() if "ndx" in g}

    spx = set(load_sp500())

    meta = {"as_of": datetime.date.today().isoformat(), "count": len(rows),
            "source": "nasdaq-screener", "rows": rows}
    save_json(os.path.join(RAW, "universe_meta.json"), meta)

    by_sym = {r["t"]: r for r in rows}
    # cap ranking drives the Russell buckets, so only priced rows are ranked
    ranked = [r["t"] for r in rows if r["cap"] > 0]
    rank = {t: i + 1 for i, t in enumerate(ranked)}
    r1000 = {t for t, k in rank.items() if k <= 1000}
    r2000 = {t for t, k in rank.items() if 1000 < k <= 3000}

    groups = {
        "sp500": sorted(spx & set(by_sym)),
        "ndx": sorted(ndx & set(by_sym)),
        "r1000": sorted(r1000),
        "r2000": sorted(r2000),
    }
    # a ticker can belong to several indices
    membership = {}
    for g, syms in groups.items():
        for t in syms:
            membership.setdefault(t, []).append(g)

    missing_spx = sorted(spx - set(by_sym))
    missing_ndx = sorted(ndx - set(by_sym))
    tickers = sorted(membership)
    out = {
        "as_of": meta["as_of"],
        "count": len(tickers),
        "groups": {g: len(v) for g, v in groups.items()},
        "membership": membership,
        "tickers": tickers,
        "names": {t: by_sym[t]["n"] for t in tickers},
        "sectors": {t: by_sym[t]["sec"] for t in tickers if by_sym[t]["sec"]},
        "industries": {t: by_sym[t]["ind"] for t in tickers if by_sym[t]["ind"]},
        "caps": {t: by_sym[t]["cap"] for t in tickers},
    }
    save_json(os.path.join(RAW, "universe_target.json"), out)

    print(f"universe: {len(tickers)} unique "
          f"(sp500 {len(groups['sp500'])}, ndx {len(groups['ndx'])}, "
          f"r1000 {len(groups['r1000'])}, r2000 {len(groups['r2000'])})")
    if missing_spx:
        print(f"  S&P 500 not in screener list ({len(missing_spx)}): {missing_spx[:8]}")
    if missing_ndx:
        print(f"  Nasdaq-100 not in screener list ({len(missing_ndx)}): {missing_ndx[:8]}")
    print(f"  cap range ${rows[-1]['cap'] / 1e9:.2f}B – ${rows[0]['cap'] / 1e9:.0f}B"
          if rows[-1]["cap"] else "  cap range: n/a")


if __name__ == "__main__":
    main()
