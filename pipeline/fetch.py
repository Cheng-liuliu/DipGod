"""Download raw data from free public sources into data/raw/.

Sources (all free, no API key required):
  * FRED          - https://fred.stlouisfed.org/graph/fredgraph.csv?id=XXX
  * Cboe          - https://cdn.cboe.com/api/global/us_indices/daily_prices/
  * Yahoo Finance - https://query1.finance.yahoo.com/v8/finance/chart/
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

from common import RAW, cached_get, http_get, is_fresh

REFRESH = "--refresh" in sys.argv
SKIP_UNIVERSE = "--skip-universe" in sys.argv

# cache lifetime in hours, per source cadence
MAX_AGE = 20.0
if "--max-age" in sys.argv:
    MAX_AGE = float(sys.argv[sys.argv.index("--max-age") + 1])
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
    "RSAFS", "INDPRO", "CFNAI", "SAHMREALTIME", "UMCSENT", "USREC",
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
]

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


def fetch_fred(sid: str):
    path = os.path.join(RAW, "fred", f"{sid}.csv")
    try:
        cached_get(f"https://fred.stlouisfed.org/graph/fredgraph.csv?id={sid}", path, REFRESH, max_age=MAX_AGE)
        return sid, True
    except Exception as e:  # noqa: BLE001
        return sid, f"ERR {e}"


def fetch_cboe(name: str):
    path = os.path.join(RAW, "cboe", f"{name}.csv")
    url = f"https://cdn.cboe.com/api/global/us_indices/daily_prices/{name}_History.csv"
    try:
        cached_get(url, path, REFRESH, max_age=MAX_AGE)
        return name, True
    except Exception as e:  # noqa: BLE001
        return name, f"ERR {e}"


def fetch_yahoo(sym: str, rng: str = "25y"):
    safe = sym.replace("^", "_").replace("=", "_").replace("/", "_")
    path = os.path.join(RAW, "yahoo", f"{safe}.json")
    url = (f"https://query1.finance.yahoo.com/v8/finance/chart/"
           f"{sym.replace('^', '%5E').replace('=', '%3D')}?range={rng}&interval=1d"
           f"&includePrePost=false&events=div%2Csplit")
    try:
        cached_get(url, path, REFRESH, ua="Mozilla/5.0", max_age=MAX_AGE)
        time.sleep(1.1)
        with open(path, "r", encoding="utf-8") as f:
            js = json.load(f)
        if not js.get("chart", {}).get("result"):
            return sym, "EMPTY"
        return sym, True
    except Exception as e:  # noqa: BLE001
        return sym, f"ERR {e}"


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

    with ThreadPoolExecutor(max_workers=2) as ex:
        futs = [ex.submit(fetch_fred, s) for s in dict.fromkeys(FRED_SERIES)]
        futs += [ex.submit(fetch_cboe, s) for s in CBOE_SERIES]
        futs += [ex.submit(fetch_yahoo, s) for s in YAHOO_SYMBOLS]
        futs += [ex.submit(fetch_cftc, k, v) for k, v in CFTC_MARKETS.items()]
        futs.append(ex.submit(fetch_universe))
        for f in as_completed(futs):
            k, ok = f.result()
            if k == "universe" and isinstance(ok, str) and ok.endswith(" tickers"):
                print(f"  universe: {ok} (refreshed)")   # a success, not an error
                ok = True
            results[k] = ok
            if ok is not True:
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
                if ok is True:
                    done += 1
                else:
                    print(f"  ! {t}: {ok}")
                time.sleep(0.01)
        print(f"constituents ok: {done}/{len(tickers)}")

    bad = {k: v for k, v in results.items() if v is not True}
    print(f"done. core sources: {len(results) - len(bad)} ok, {len(bad)} failed")
    if bad:
        print(bad)


if __name__ == "__main__":
    main()
