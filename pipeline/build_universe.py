"""Build the stock universe: S&P 500 + Nasdaq-100 + Russell 1000 + Russell 2000.

Russell membership is not freely downloadable (iShares serves a bot challenge),
so the two Russell buckets are approximated by market-cap rank from Nasdaq's
public screener list: ranks 1-1000 stand in for the Russell 1000, ranks
1001-3000 for the Russell 2000. Membership is therefore close but not exact.

When Nasdaq cannot be reached (it does not answer cloud data centres, so the
scheduled GitHub run never reaches it) the last saved target is kept; on a
fresh machine the copy committed at pipeline/seed/universe_target.json is used.
Market caps belong to the close of cap_day; caps_now() moves them to the latest
close, so the cap column does not freeze.

A kept target is still brought up to date on every run (see refresh()):
  * S&P 500 and Nasdaq-100 membership from Wikipedia, new members included;
  * companies listed since the target was made, from the exchanges' own symbol
    directory (nasdaqtrader.com), once they are worth BIG or more.
Their share count, sector and industry come from Yahoo. The two Russell buckets
of the other stocks only change on a run that reaches Nasdaq.

Outputs:
  data/raw/universe_meta.json    full screener list (symbol, name, cap, sector)
  data/raw/universe_target.json  deduplicated union + per-ticker membership

Usage: python3 pipeline/build_universe.py [--refresh]
"""
from __future__ import annotations

import datetime
import html
import json
import os
import re
import sys
from concurrent.futures import ThreadPoolExecutor

import pxstore
import yahoo
from common import MAX_AGE, RAW, SITE_DATA, http_get, is_fresh, nasdaq_reachable, save_json, seed_path

UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/120 Safari/537.36")
REFRESH = "--refresh" in sys.argv
AGE = 24.0

# names that are funds or derivatives rather than operating companies
SKIP_NAME = re.compile(
    r"\b(warrants?|units?|rights?|preferred|depositary|notes?|bonds?|funds?|etfs?)\b"
    r"|\btrust\b.*\b(fund|shares|series)\b"
    r"|\bacquisition corp", re.I)


# preferred shares and notes, whose price is not the price of the company. A foreign company's
# "Depositary Shares" are its stock; an American one's are its preferred
NOT_COMMON = re.compile(r"(?<!American )(?<!Global )deposit[ao]ry shares|debenture|subordinated|\bnotes?\b|\bzones\b", re.I)


def num(s):
    try:
        return float(str(s).replace("$", "").replace(",", "").strip())
    except (TypeError, ValueError):
        return 0.0


def norm(sym):
    """Normalise class-share separators to the dash form used everywhere else."""
    return str(sym).strip().upper().replace(".", "-").replace("/", "-")


def company(name):
    """The company's name without the security type the exchanges append to it."""
    # ADR wording first, or the generic "Shares" rule would leave a stray "… Depositary" behind
    name = re.sub(r"\s+(American Depositary Shares?|Depositary Shares?|Ordinary Shares?|ADR)\b.*$",
                  "", name, flags=re.I).strip()
    name = re.sub(r"\s+(Class [A-Z]\s+)?(Common\s+)?(Stock|Shares?)\b.*$", "", name,
                  flags=re.I).strip()
    name = re.sub(r"\s*\((?:DE|MD|New|Pa|Va|Ohio|Wash|Tex)\)\s*$", "", name,
                  flags=re.I).strip()
    return name.rstrip(",.- ")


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
        name = company((r.get("name") or "").strip())
        if SKIP_NAME.search(name):
            continue
        out.append({"t": sym, "n": name, "cap": num(r.get("marketCap")), "other": bool(NOT_COMMON.search(r.get("name") or "")),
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


def load_wiki(name):
    """{symbol: company} from the member table of a saved Wikipedia page (fetch_extra.py saves both)."""
    path = os.path.join(RAW, name)
    if not os.path.exists(path):
        return {}
    h = open(path, encoding="utf-8", errors="ignore").read()
    i = h.find('id="constituents"')
    if i < 0:
        return {}
    out = {}
    for row in h[i:h.find("</table>", i)].split("<tr")[1:]:
        tds = [html.unescape(re.sub(r"<[^>]+>", "", x)).strip() for x in re.findall(r"<td[^>]*>(.*?)</td>", row, re.S)]
        if len(tds) > 1 and re.fullmatch(r"[A-Z]{1,5}(-[A-Z]{1,2})?", norm(tds[0])):
            out[norm(tds[0])] = tds[1]
    return out


# how many members a page must list before it is believed
INDEXES = {"sp500": ("wiki_sp500.html", 495, 510), "ndx": ("wiki_ndx.html", 98, 110)}


def load_index(g):
    """{symbol: company} of an index, or {} when the page is missing or does not look right."""
    name, lo, hi = INDEXES[g]
    got = load_wiki(name)
    if lo <= len(got) <= hi:
        return got
    print(f"universe: {name} lists {len(got)} members, keeping the saved {g} list")
    return {}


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
    """Nasdaq is out of reach: reuse the last target. build_screener brings the caps up to date."""
    try:
        tgt = json.load(open(TARGET, encoding="utf-8"))
    except (OSError, ValueError):
        tgt = {}
    seed = json.load(open(seed_path("universe_target.json"), encoding="utf-8"))
    if len(tgt.get("tickers") or []) < 2000:
        tgt = seed
        reason += "; restored from pipeline/seed"
    elif not tgt.get("cap_day"):      # lists saved before 2026-12-25 rolled their caps from the wrong day
        tgt.update({k: seed[k] for k in ("caps", "cap_day", "not_common")})
        tgt.pop("cap_px", None)
    print(f"universe: {reason}; keeping {tgt['count']} tickers from {tgt['as_of']}, caps of {tgt['cap_day']}")
    refresh(tgt)
    save_json(TARGET, tgt)


# ------------------------------------------------------------- keeping a saved target current
BIG = 1e9              # a newly listed company joins once it is worth this much
SEEN = os.path.join(RAW, "new_listings.json")
DIRECTORY = "https://www.nasdaqtrader.com/dynamic/SymDir/"
# blank-cheque companies and exchange-traded notes, which SKIP_NAME lets through
NOT_COMPANY = re.compile(r"acquisition|\bSPAC\b|\bETNs?\b|\btrust [IVX]+\b|%", re.I)
# Yahoo's sector and industry names -> the ones Nasdaq's list uses. An industry that is
# not here stays empty: the page then leaves out the block of similar companies
SECTOR = {"Technology": "Technology", "Financial Services": "Finance", "Healthcare": "Health Care",
          "Consumer Cyclical": "Consumer Discretionary", "Consumer Defensive": "Consumer Staples",
          "Industrials": "Industrials", "Energy": "Energy", "Utilities": "Utilities", "Real Estate": "Real Estate",
          "Basic Materials": "Basic Materials", "Communication Services": "Telecommunications"}
INDUSTRY = {"Software—Application": "Computer Software: Prepackaged Software",
            "Software—Infrastructure": "Computer Software: Prepackaged Software",
            "Semiconductors": "Semiconductors", "Banks—Regional": "Major Banks", "Banks—Diversified": "Major Banks",
            "Biotechnology": "Biotechnology: Pharmaceutical Preparations", "Aerospace & Defense": "Aerospace",
            "Restaurants": "Restaurants", "Auto Manufacturers": "Auto Manufacturing",
            "Department Stores": "Department/Specialty Retail Stores", "Asset Management": "Investment Managers",
            "Oil & Gas E&P": "Oil & Gas Production", "Medical Devices": "Medical/Dental Instruments"}


def directory():
    """{symbol: security name} of every listed share, from the exchanges' daily symbol files.
    {} when either file cannot be had."""
    out = {}
    for name in ("nasdaqlisted.txt", "otherlisted.txt"):
        try:
            lines = http_get(DIRECTORY + name, tries=2, timeout=20, ua=yahoo.UA).decode("utf-8", "ignore").splitlines()
        except RuntimeError as exc:
            print(f"universe: no symbol directory ({str(exc)[:80]}); no new listings this run")
            return {}
        rows = [line.split("|") for line in lines]
        try:
            sec, test, etf = (rows[0].index(k) for k in ("Security Name", "Test Issue", "ETF"))
        except (ValueError, IndexError):      # an error page
            print(f"universe: {name} is not a symbol file; no new listings this run")
            return {}
        out |= {norm(r[0]): r[sec].strip() for r in rows[1:] if len(r) == len(rows[0]) and r[test] == r[etf] == "N"}
    if len(out) < 5000:
        print(f"universe: symbol directory has only {len(out)} names; no new listings this run")
        return {}
    return out


def size(t):
    """(market cap, day of the price it uses), or (None, None) while Yahoo has no share count or price."""
    try:
        shares = yahoo.shares(t)
        px = yahoo.closes(t, (datetime.date.today() - datetime.timedelta(days=14)).isoformat()) if shares else []
    except Exception:  # noqa: BLE001
        return None, None
    return (shares * px[-1][1], px[-1][0]) if px else (None, None)


def newcomers(tgt, listed):
    """{symbol: (cap, day)} of the companies listed since the target was made that are worth BIG or more."""
    known = set(open(seed_path("known_symbols.txt"), encoding="utf-8").read().split()) | set(tgt["tickers"])
    names = {t: n for t, n in listed.items() if t not in known and re.fullmatch(r"[A-Z]{1,5}", t)
             # an ADR stands for several shares or part of one, so shares times price is not its size
             and not re.search(r"deposit[ao]ry", n, re.I) and not SKIP_NAME.search(n) and not NOT_COMPANY.search(n)}
    try:
        seen = json.load(open(SEEN, encoding="utf-8"))
    except (OSError, ValueError):
        seen = {}
    today = datetime.date.today()
    week = (today - datetime.timedelta(days=7)).isoformat()
    ask = [t for t in names if t not in seen or seen[t][1] < week]
    with ThreadPoolExecutor(max_workers=8) as ex:
        got = dict(zip(ask, ex.map(size, ask)))
    # the small ones are asked again a week later, those without a figure on the next run
    save_json(SEEN, {t: s for t, s in seen.items() if t in names and t not in got}
              | {t: [cap, today.isoformat()] for t, (cap, _) in got.items() if cap and cap < BIG})
    return {t: v for t, v in got.items() if v[0] and v[0] >= BIG}


def refresh(tgt):
    """Bring a saved target up to date in place: index members and newly listed companies."""
    index = {g: load_index(g) for g in INDEXES}
    listed = directory()
    member, have = tgt["membership"], set(tgt["tickers"])
    add = newcomers(tgt, listed) if listed else {}
    extra = sorted({t for got in index.values() for t in got} - have - set(add))
    if listed:             # anyone can edit the page: a member must also be listed
        extra = [t for t in extra if t in listed]
    add |= dict(zip(extra, map(size, extra)))
    big = sorted(tgt["caps"].values(), reverse=True)
    for t, (cap, day) in sorted(add.items()):
        name = company(listed.get(t) or index["sp500"].get(t) or index["ndx"].get(t) or t)
        sector, industry = yahoo.profile(t)
        tgt["tickers"].append(t)
        tgt["names"][t] = name
        tgt["caps"][t] = cap or 0
        if day:
            tgt.setdefault("cap_days", {})[t] = day
        if SECTOR.get(sector):
            tgt["sectors"][t] = SECTOR[sector]
        if INDUSTRY.get(industry):
            tgt.setdefault("industries", {})[t] = INDUSTRY[industry]
        member[t] = ["r1000" if not cap or cap >= big[999] else "r2000"]
    changed = []
    for g, got in index.items():
        if not got:
            continue
        was = {t for t, gs in member.items() if g in gs}
        got = {t for t in got if t in member}
        for t in was ^ got:
            member[t] = [k for k in ("sp500", "ndx", "r1000", "r2000") if (k in member[t] or k == g) and (k != g or t in got)]
        changed += [f"{g} +{','.join(sorted(got - was)) or '-'} -{','.join(sorted(was - got)) or '-'}"] if was ^ got else []
    tgt["tickers"].sort()
    tgt["count"] = len(tgt["tickers"])
    tgt["groups"] = {g: sum(g in gs for gs in member.values()) for g in ("sp500", "ndx", "r1000", "r2000")}
    print(f"universe: {len(add)} stocks added{': ' + ', '.join(sorted(add)) if add else ''} · {'; '.join(changed) or 'index members unchanged'}")


def cap_day(rows):
    """The session Nasdaq's prices, and so its caps, belong to: the one most large companies closed at."""
    hits = {}
    for r in rows[:60]:
        for d, c, _ in pxstore.read(os.path.join(PX, f"{r['t']}.js"))[-60:]:
            hits[d] = hits.get(d, 0) + (abs(c / r["px"] - 1) < 1e-3 if r["px"] else 0)
    day = max(hits, key=lambda d: (hits[d], d), default=None)
    return day if day and hits[day] >= 20 else datetime.date.today().isoformat()


def caps_now(tgt):
    """{ticker: cap at its latest close}. Both closes come from one file, so a split since then cancels out."""
    out = {}
    days = tgt.get("cap_days") or {}          # stocks added later were measured on their own day
    for t, cap in (tgt.get("caps") or {}).items():
        rows = pxstore.read(os.path.join(PX, f"{t}.js"))
        then = close_on_or_before(rows, days.get(t, tgt["cap_day"])) if rows else None
        out[t] = cap * rows[-1][1] / then if then else cap
    return out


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

    spx = set(load_wiki(INDEXES["sp500"][0]))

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
        "cap_day": cap_day(rows),
        "not_common": sorted(t for t in tickers if by_sym[t]["other"]),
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
