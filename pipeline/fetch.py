"""Download raw data from free public sources into data/raw/.

Sources (all free; only FRED uses a key, and it is optional):
  * FRED          - https://api.stlouisfed.org/fred/series/observations when
                    FRED_API_KEY is set; otherwise, and for any series the API
                    misses, https://fred.stlouisfed.org/graph/fredgraph.csv?id=XXX
  * Cboe          - https://cdn.cboe.com/api/global/us_indices/daily_prices/
  * Yahoo Finance - https://query1.finance.yahoo.com/v8/finance/chart/
  * Robert Shiller - monthly S&P 500 earnings and CAPE, shillerdata.com (.xls)
  * FINRA         - monthly margin debt (.xlsx)
  * CFTC          - https://publicreporting.cftc.gov/resource/6dca-aqww.json
  * Wikipedia     - S&P 500 constituent list (for breadth calculation)

Usage: python3 pipeline/fetch.py [--refresh] [--skip-universe]
"""
from __future__ import annotations

import json
import os
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed

import xls
from common import MAX_AGE, RAW, cached_get, http_get, is_fresh, keep_last_good

REFRESH = "--refresh" in sys.argv
SKIP_UNIVERSE = "--skip-universe" in sys.argv

# cache lifetime in hours, per source cadence
if "--max-age" in sys.argv:
    MAX_AGE = float(sys.argv[sys.argv.index("--max-age") + 1])
# FRED's website CDN answers some requests with 403 "Access Denied". A few stray ones
# succeed on a later round, but once it is refusing nearly everything more
# requests do not help: stop and use the last good copies.
FRED_API = "https://api.stlouisfed.org/fred/series/observations"
FRED_SITE = "https://fred.stlouisfed.org/graph/fredgraph.csv"
FRED_ROUNDS = 3
FRED_BUDGET = 300.0   # seconds
FRED_GIVE_UP = 10     # failures in a row
CFTC_AGE = 144.0      # weekly release
UNIVERSE_AGE = 168.0  # weekly membership refresh

FRED_SERIES = [
    # rates & curve
    "DGS3MO", "DGS2", "DGS5", "DGS10", "DGS30", "T10Y2Y", "T10Y3M", "T10YFF",
    "DFII10", "T10YIE", "T5YIE", "T5YIFR", "MORTGAGE30US", "FEDFUNDS",
    # inflation
    "CPIAUCSL", "CPILFESL", "PCEPI", "PCEPILFE", "PPIACO", "CES0500000003",
    "CORESTICKM159SFRBATL", "MEDCPIM158SFRBCLE",
    # labour & growth
    "UNRATE", "PAYEMS", "ICSA", "CCSA", "JTSJOL", "CIVPART", "GDPC1", "PCEC96",
    "RSAFS", "INDPRO", "CFNAI", "SAHMREALTIME", "UMCSENT",
    # liquidity & conditions
    "WALCL", "WRESBAL", "WTREGEN", "RRPONTSYD", "M2SL", "NFCI", "ANFCI",
    "STLFSI4", "DTWEXBGS",
    # credit & commodities
    "BAMLH0A0HYM2", "BAMLC0A0CM", "BAMLC0A4CBBB", "DCOILWTICO",
    # cross-check series
    "SP500", "VIXCLS", "VIXCLS",
    # additions: term premium, recession odds, housing, capex, consumer credit, valuation
    "THREEFYTP10", "RECPROUSM156N", "MICH", "NEWORDER", "HOUST", "DRCCLACBS",
    "NCBEILQ027S", "GDP",
    # headline growth, factories, housing, household budgets, lending, debt
    "A191RL1Q225SBEA", "GDPNOW", "U6RATE", "PSAVERT", "DGORDER", "TCU",
    "GACDISA066MSFRBNY", "GACDFSA066MSFRBPHI", "PERMIT", "HSN1F", "HPIPONM226S",
    "CP", "CPIUFDSL", "GASREGW", "SOFR", "DRTSCILM", "DCOILBRENTEU", "GFDEGDQ188S",
]

SHILLER_PAGE = "https://shillerdata.com/"           # links to the workbook; its address changes with every update
FINRA_XLSX = "https://www.finra.org/sites/default/files/2021-03/margin-statistics.xlsx"   # updated in place

CBOE_SERIES = ["VIX", "VIX3M", "VIX9D", "VIX1D", "VVIX", "SKEW", "SPX"]

YAHOO_SYMBOLS = [
    "^GSPC", "^IXIC", "^NDX", "^DJI", "^RUT", "^NYA",
    "SPY", "QQQ", "IWM", "RSP", "HYG", "JNK", "TLT", "IEF", "LQD",
    "XLY", "XLP", "XLI", "XLU", "GLD", "GC=F", "HG=F", "BTC-USD", "^MOVE",
]

CFTC_MARKETS = {
    "ES": "13874A",   # E-mini S&P 500
    "NQ": "20974+",   # Nasdaq-100 Consolidated
    "VIX": "1170E1",  # VIX futures
    "ZN": "043602",   # 10-Year T-Note
}


def csv_ok(data: bytes, header: bytes) -> bool:
    """Right header, at least one row, and not cut off mid-line."""
    return (data[:len(header)].upper() == header.upper() and data.endswith(b"\n")
            and data.count(b"\n") >= 2)


def yahoo_ok(data: bytes) -> bool:
    try:
        return bool(json.loads(data)["chart"]["result"])
    except (ValueError, KeyError, TypeError):
        return False


def failed(name: str, path: str, valid, err):
    """Result for a failed download: "kept DATE" if a good older copy is still there."""
    kept = keep_last_good(path, valid)
    if kept:
        print(f"  ~ {name}: using the copy from {kept} ({str(err)[:120]})")
        return name, f"kept {kept}"
    return name, f"ERR {err}"


def usable(result) -> bool:
    """Downloaded, or still served from an older good copy."""
    return result is True or str(result).startswith("kept ")


def fred_api_key() -> str:
    key = os.environ.get("FRED_API_KEY", "").strip()
    if key and not re.fullmatch(r"[0-9a-z]{32}", key):
        print("  FRED: FRED_API_KEY is not 32 lower-case letters and digits; ignoring it")
        return ""
    return key


def fred_api_csv(sid: str, key: str) -> bytes:
    """One series from the official API, in the same CSV layout fredgraph.csv uses."""
    js = json.loads(http_get(f"{FRED_API}?series_id={sid}&file_type=json", tries=2,
                             secret=f"&api_key={key}"))
    obs = js["observations"]
    if len(obs) != js["count"]:
        raise RuntimeError(f"FRED API sent {len(obs)} of {js['count']} observations")
    rows = [f"observation_date,{sid}"]
    rows += [f"{o['date']},{'' if o['value'] == '.' else o['value']}" for o in obs]
    return ("\n".join(rows) + "\n").encode()


def fetch_fred_all(rounds: int = FRED_ROUNDS, budget: float = FRED_BUDGET, pause: float = 15.0,
                   give_up: int = FRED_GIVE_UP):
    """All FRED series -> [(sid, True | "kept DATE" | "ERR ...")].

    With a key, the official API goes first and the website only gets what is
    left. Oldest copies go first, so when only some requests get through, the same
    series are not left behind every day.
    """
    key = fred_api_key()
    deadline = time.time() + budget
    errs, out = {}, []
    streak = [0]          # failures in a row, across both workers

    def stopped():
        return time.time() > deadline or streak[0] >= give_up

    def path(sid):
        return os.path.join(RAW, "fred", f"{sid}.csv")

    def valid(sid):
        return lambda data: csv_ok(data, f"observation_date,{sid}".encode())

    def age_key(sid):
        return os.path.getmtime(path(sid)) if os.path.exists(path(sid)) else 0.0

    def one(sid, api=False):
        if stopped():
            errs.setdefault(sid, "not requested, FRED is refusing this run or too slow")
            return False
        try:
            cached_get(f"{FRED_SITE}?id={sid}", path(sid), REFRESH, max_age=MAX_AGE,
                       valid=valid(sid), tries=1,
                       get=(lambda: fred_api_csv(sid, key)) if api else None)
            streak[0] = 0
            return True
        except Exception as e:  # noqa: BLE001
            errs[sid] = e
            streak[0] += 1
            return False

    todo = sorted(dict.fromkeys(FRED_SERIES), key=age_key)
    if key:
        # about 75 requests in total, well under the API's limit of 120 a minute
        with ThreadPoolExecutor(max_workers=2) as ex:
            done = list(ex.map(lambda sid: one(sid, api=True), todo))
        out += [(sid, True) for sid, ok in zip(todo, done) if ok]
        todo = [sid for sid, ok in zip(todo, done) if not ok]
        print(f"  FRED API: {len(out)} series ok, {len(todo)} not", flush=True)
        if todo:
            print(f"  FRED API: {todo[0]}: {str(errs[todo[0]])[:160]} (HTTP 400 for every "
                  f"series means the key was rejected); trying the website", flush=True)
        streak[0], deadline = 0, time.time() + budget
        errs.clear()
    for n in range(rounds if todo else 0):
        if n:
            print(f"  FRED: {len(todo)} series failed, retrying (round {n + 1} of {rounds})",
                  flush=True)
            time.sleep(pause * n)
        with ThreadPoolExecutor(max_workers=2) as ex:
            done = list(ex.map(one, todo))
        out += [(sid, True) for sid, ok in zip(todo, done) if ok]
        todo = [sid for sid, ok in zip(todo, done) if not ok]
        if not todo or stopped():
            break
    if todo and stopped():
        print(f"  FRED: stopped early, {len(todo)} series not downloaded this run", flush=True)
    return out + [failed(sid, path(sid), valid(sid), errs[sid]) for sid in todo]


# Cboe uploads its files one by one around 02:10-02:20 UTC. A copy taken just before that must not
# serve the 02:47 run, so these seven small files are reused for ten minutes at most.
CBOE_MAX_AGE = 10 / 60


def fetch_cboe(name: str):
    path = os.path.join(RAW, "cboe", f"{name}.csv")
    url = f"https://cdn.cboe.com/api/global/us_indices/daily_prices/{name}_History.csv"

    def valid(data):
        return csv_ok(data, b"DATE,")
    try:
        cached_get(url, path, REFRESH, max_age=min(MAX_AGE, CBOE_MAX_AGE), valid=valid)
        return name, True
    except Exception as e:  # noqa: BLE001
        return failed(name, path, valid, e)


def fetch_yahoo(sym: str, rng: str = "25y"):
    safe = sym.replace("^", "_").replace("=", "_").replace("/", "_")
    path = os.path.join(RAW, "yahoo", f"{safe}.json")
    url = (f"https://query1.finance.yahoo.com/v8/finance/chart/"
           f"{sym.replace('^', '%5E').replace('=', '%3D')}?range={rng}&interval=1d"
           f"&includePrePost=false&events=div%2Csplit")
    try:
        cached_get(url, path, REFRESH, ua="Mozilla/5.0", max_age=MAX_AGE, valid=yahoo_ok)
        time.sleep(1.1)
        return sym, True
    except Exception as e:  # noqa: BLE001
        return failed(sym, path, yahoo_ok, e)


def fetch_cftc(key: str, code: str):
    path = os.path.join(RAW, "cftc", f"{key}.json")
    if not REFRESH and is_fresh(path, CFTC_AGE):
        return key, True
    from urllib.parse import quote
    where = quote(f"cftc_contract_market_code='{code}'")
    url = (f"https://publicreporting.cftc.gov/resource/6dca-aqww.json?"
           f"$where={where}&$order=report_date_as_yyyy_mm_dd&$limit=5000")
    # The full history is ~2 MB; from CI runners the body has been seen cut
    # off mid-stream with curl still exiting 0, so retry on a parse error.
    try:
        for attempt in range(3):
            data = http_get(url, timeout=90)
            try:
                js = json.loads(data)
                break
            except ValueError:
                if attempt == 2:
                    raise
                time.sleep(3 * (attempt + 1))
        if not js:
            return key, "EMPTY"
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "wb") as f:
            f.write(data)
        return key, True
    except Exception as e:  # noqa: BLE001
        return key, f"ERR {e}"


def workbook(name: str, get, read):
    """A small spreadsheet kept as it came; one that no longer reads as expected is not accepted."""
    path = os.path.join(RAW, "books", name)

    def valid(data):
        try:
            return len(read(data)) > 300
        except Exception:  # noqa: BLE001  any damage means "not usable"
            return False
    try:
        cached_get("", path, REFRESH, max_age=MAX_AGE, valid=valid, tries=1, get=get)
        return name, True
    except Exception as e:  # noqa: BLE001
        return failed(name, path, valid, e)


def shiller_book() -> bytes:
    page = http_get(SHILLER_PAGE, ua="Mozilla/5.0").decode("utf-8", "ignore")
    link = re.search(r"(?:https:)?//img1\.wsimg\.com/[^\"'\\\s]*/ie_data\.xls[^\"'\\\s]*", page)
    if not link:
        raise RuntimeError("no link to ie_data.xls on shillerdata.com")
    return http_get("https:" + link[0].removeprefix("https:"), ua="Mozilla/5.0", timeout=60)


def fetch_universe():
    """S&P 500 tickers from Wikipedia (for breadth proxies)."""
    path = os.path.join(RAW, "universe.json")
    if not REFRESH and is_fresh(path, UNIVERSE_AGE):
        return "universe", True
    try:
        html = http_get("https://en.wikipedia.org/wiki/List_of_S%26P_500_companies").decode(
            "utf-8", "ignore")
        i = html.find('id="constituents"')
        seg = html[i:html.find("</table>", i)]
        syms, seen = [], set()
        for row in seg.split("<tr")[1:]:
            m = re.search(r"<td[^>]*>(.*?)</td>", row, re.S)
            if not m:
                continue
            txt = re.sub(r"<[^>]+>", "", m.group(1)).strip()
            txt = txt.replace(".", "-")
            if re.fullmatch(r"[A-Z]{1,5}(-[A-Z])?", txt) and txt not in seen:
                seen.add(txt)
                syms.append(txt)
        if len(syms) < 400:
            raise RuntimeError(f"only parsed {len(syms)} tickers")
        with open(path, "w", encoding="utf-8") as f:
            json.dump({"source": "wikipedia", "tickers": syms}, f)
        return "universe", f"{len(syms)} tickers"
    except Exception as e:  # noqa: BLE001
        return "universe", f"ERR {e}"


def main():
    os.makedirs(os.path.join(RAW, "fred"), exist_ok=True)
    print(f"refresh={REFRESH}")
    results = {}

    with ThreadPoolExecutor(max_workers=1) as fred_ex, ThreadPoolExecutor(max_workers=2) as ex:
        fred = fred_ex.submit(fetch_fred_all)      # its own two workers and retry rounds
        futs = [ex.submit(fetch_cboe, s) for s in CBOE_SERIES]
        futs += [ex.submit(fetch_yahoo, s) for s in YAHOO_SYMBOLS]
        futs += [ex.submit(fetch_cftc, k, v) for k, v in CFTC_MARKETS.items()]
        futs.append(ex.submit(fetch_universe))
        futs.append(ex.submit(workbook, "shiller.xls", shiller_book, lambda b: xls.shiller(b)["cape"]))
        futs.append(ex.submit(workbook, "margin.xlsx", lambda: http_get(FINRA_XLSX, ua="Mozilla/5.0"), xls.margin_debt))
        for f in as_completed(futs):
            k, ok = f.result()
            if k == "universe" and isinstance(ok, str) and ok.endswith(" tickers"):
                print(f"  universe: {ok} (refreshed)")   # a success, not an error
                ok = True
            results[k] = ok
            if not usable(ok):
                print(f"  ! {k}: {ok}")
        for k, ok in fred.result():
            results[k] = ok
            if not usable(ok):
                print(f"  ! {k}: {ok}")

    if not SKIP_UNIVERSE:
        uni = json.load(open(os.path.join(RAW, "universe.json")))
        tickers = uni["tickers"]
        print(f"fetching {len(tickers)} constituent series ...")
        done = 0
        with ThreadPoolExecutor(max_workers=3) as ex:
            futs = {ex.submit(fetch_yahoo, t, "3y"): t for t in tickers}
            for f in as_completed(futs):
                t, ok = f.result()
                if usable(ok):
                    done += 1
                else:
                    print(f"  ! {t}: {ok}")
                time.sleep(0.01)
        print(f"constituents ok: {done}/{len(tickers)}")

    kept = {k: v for k, v in results.items() if v is not True and usable(v)}
    bad = {k: v for k, v in results.items() if not usable(v)}
    print(f"done. core sources: {len(results) - len(kept) - len(bad)} up to date, "
          f"{len(kept)} using an older copy, {len(bad)} failed")
    if kept and os.environ.get("GITHUB_ACTIONS"):      # shown on the run's summary page
        print(f"::warning::{len(kept)} of {len(results)} core sources could not be downloaded; "
              f"using copies from {min(kept.values())[5:]} or later")
    if bad:
        print(bad)


if __name__ == "__main__":
    main()
