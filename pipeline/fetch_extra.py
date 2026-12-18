"""Fetch data for the new modules: sectors, crypto, global markets, 13F holdings.

Usage: python3 pipeline/fetch_extra.py [--refresh]
"""
from __future__ import annotations

import datetime as dt
import json
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import RAW, http_get, is_fresh, norm_date  # noqa: E402

REFRESH = "--refresh" in sys.argv
MAX_AGE = 20.0
if "--max-age" in sys.argv:
    MAX_AGE = float(sys.argv[sys.argv.index("--max-age") + 1])
SEC_AGE = 168.0  # filings are immutable once published; weekly is plenty
UA_SEC = "Signalyst research signalyst@example.com"

SECTOR_ETFS = ["XLK", "XLE", "XLF", "XLV", "XLI", "XLB", "XLRE", "XLU", "XLP", "XLY", "XLC"]
GLOBAL_SYMBOLS = {
    "us": "^GSPC", "jp": "^N225", "de": "^GDAXI", "gb": "^FTSE", "fr": "^FCHI",
    "cn": "000001.SS", "hk": "^HSI", "kr": "^KS11", "in": "^BSESN", "au": "^AXJO",
    "br": "^BVSP", "ca": "^GSPTSE",
}
FX_SYMBOLS = {"eurusd": "EURUSD=X", "usdjpy": "USDJPY=X", "usdcny": "USDCNY=X"}

# liquid alts used for the Altcoin Season Index (share beating BTC over 90 days)
ALT_SYMBOLS = ["ETHUSDT", "SOLUSDT", "BNBUSDT", "XRPUSDT", "ADAUSDT", "DOGEUSDT",
               "AVAXUSDT", "LINKUSDT", "DOTUSDT", "LTCUSDT", "TRXUSDT", "TONUSDT",
               "SUIUSDT", "APTUSDT", "ARBUSDT", "OPUSDT", "NEARUSDT", "ATOMUSDT",
               "FILUSDT", "INJUSDT"]

# 13F filers (CIK, display name, person)
FILERS = [
    ("0001067983", "Berkshire Hathaway", "Warren Buffett"),
    ("0001350694", "Bridgewater Associates", "Ray Dalio"),
    ("0001697748", "ARK Investment Management", "Cathie Wood"),
    ("0001649339", "Scion Asset Management", "Michael Burry"),
    ("0001336528", "Pershing Square Capital", "Bill Ackman"),
    ("0001040273", "Third Point", "Dan Loeb"),
    ("0001079114", "Greenlight Capital", "David Einhorn"),
    ("0001656456", "Appaloosa", "David Tepper"),
    ("0001709323", "Himalaya Capital", "Li Lu"),
    ("0001061768", "Baupost Group", "Seth Klarman"),
    ("0001037389", "Renaissance Technologies", "Jim Simons"),
    ("0001423053", "Citadel Advisors", "Ken Griffin"),
    ("0001167483", "Tiger Global", "Chase Coleman"),
    ("0001103804", "Viking Global", "Andreas Halvorsen"),
    ("0001135730", "Coatue Management", "Philippe Laffont"),
    ("0001061165", "Lone Pine Capital", "Stephen Mandel"),
    ("0001536411", "Duquesne Family Office", "Stanley Druckenmiller"),
    ("0001603466", "Point72 Asset Management", "Steve Cohen"),
]


def yahoo(sym: str, rng: str, path: str):
    safe = sym.replace("^", "_").replace("=", "_").replace("/", "_")
    p = os.path.join(RAW, "yahoo_extra", f"{safe}.json")
    if not REFRESH and is_fresh(p, MAX_AGE):
        return True
    url = (f"https://query1.finance.yahoo.com/v8/finance/chart/"
           f"{sym.replace('^', '%5E').replace('=', '%3D')}?range={rng}&interval=1d&events=div%2Csplit")
    try:
        data = http_get(url, tries=2, timeout=25, ua="Mozilla/5.0")
        if data.startswith(b"Too Many Requests"):
            raise RuntimeError("throttled")
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, "wb") as f:
            f.write(data)
        time.sleep(1.05)
        return True
    except Exception as e:  # noqa: BLE001
        print(f"  ! yahoo {sym}: {e}")
        return False


# Binance answers a geo-blocked request (e.g. a US GitHub runner) with HTTP 451
# and a small JSON *object*, which curl happily returns. Every endpoint used
# here returns a JSON *list*, so anything else is a failure: never cache it.
# Spot klines fall back to data-api.binance.vision, Binance's market-data-only
# mirror, which serves the same API from anywhere.
SPOT_HOSTS = ("https://api.binance.com", "https://data-api.binance.vision")


def _json_list(data: bytes):
    try:
        js = json.loads(data)
    except ValueError:
        return None
    return js if isinstance(js, list) else None


def _cached_list_ok(p: str) -> bool:
    try:
        with open(p, "rb") as f:
            return _json_list(f.read()) is not None
    except OSError:
        return False


def binance(path_name: str, url: str):
    p = os.path.join(RAW, "crypto", f"{path_name}.json")
    if not REFRESH and is_fresh(p, MAX_AGE) and _cached_list_ok(p):
        return True
    urls = [url]
    if url.startswith(SPOT_HOSTS[0]):
        urls.append(SPOT_HOSTS[1] + url[len(SPOT_HOSTS[0]):])
    err = ""
    for u in urls:
        try:
            data = http_get(u, tries=2, timeout=25)
        except Exception as e:  # noqa: BLE001
            err = str(e)[:120]
            continue
        if _json_list(data) is None:
            err = f"not a list from {u.split('/')[2]}: {data[:100]!r}"
            continue
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, "wb") as f:
            f.write(data)
        return True
    print(f"  ! binance {path_name}: {err}")
    # A bad payload cached by an older run must not reach the builder.
    if os.path.exists(p) and not _cached_list_ok(p):
        os.remove(p)
    return False


def funding_archive(months: int = 36):
    """BTCUSDT funding-rate history from data.binance.vision monthly archives.

    Used only when fapi.binance.com is unreachable (it geo-blocks US runners).
    Archives exist for complete months only, so this ends at the last month
    end; finished months never change and are cached one file per month.
    Writes crypto/funding_archive.json in fapi's own row shape.
    """
    import io
    import zipfile
    out_dir = os.path.join(RAW, "crypto", "funding_archive")
    os.makedirs(out_dir, exist_ok=True)
    today = dt.date.today().replace(day=1)
    rows = []
    for k in range(1, months + 1):
        y, m = divmod(today.year * 12 + today.month - 1 - k, 12)
        ym = f"{y}-{m + 1:02d}"
        cache = os.path.join(out_dir, f"{ym}.json")
        if os.path.exists(cache):
            with open(cache, encoding="utf-8") as f:
                rows += json.load(f)
            continue
        url = ("https://data.binance.vision/data/futures/um/monthly/fundingRate/BTCUSDT/"
               f"BTCUSDT-fundingRate-{ym}.zip")
        try:
            data = http_get(url, tries=2, timeout=25)
            z = zipfile.ZipFile(io.BytesIO(data))
            lines = z.read(z.namelist()[0]).decode().splitlines()
        except Exception as e:  # noqa: BLE001
            print(f"  ! funding archive {ym}: {str(e)[:100]}")
            continue
        month = [{"fundingTime": int(t), "fundingRate": r}
                 for t, _, r in (ln.split(",") for ln in lines[1:] if ln[:1].isdigit())]
        with open(cache, "w", encoding="utf-8") as f:
            json.dump(month, f)
        rows += month
    if rows:
        with open(os.path.join(RAW, "crypto", "funding_archive.json"), "w", encoding="utf-8") as f:
            json.dump(rows, f)
    print(f"  funding archive: {len(rows)} rows from data.binance.vision")


def json_get(name: str, url: str, ua: str | None = None):
    p = os.path.join(RAW, "extra", f"{name}.json")
    if not REFRESH and is_fresh(p, MAX_AGE):
        return True
    try:
        data = http_get(url, tries=2, timeout=30, ua=ua)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, "wb") as f:
            f.write(data)
        return True
    except Exception as e:  # noqa: BLE001
        print(f"  ! {name}: {e}")
        return False


def sec(path_name: str, url: str):
    p = os.path.join(RAW, "sec", f"{path_name}")
    if not REFRESH and is_fresh(p, SEC_AGE):
        return True
    try:
        data = http_get(url, tries=2, timeout=30, ua=UA_SEC)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, "wb") as f:
            f.write(data)
        time.sleep(0.25)
        return True
    except Exception as e:  # noqa: BLE001
        print(f"  ! sec {path_name}: {e}")
        return False


def fetch_filings(cik: str):
    """Latest two 13F-HR filings: submissions -> index -> infotable."""
    sub_path = f"sub_{cik}.json"
    if not sec(sub_path, f"https://data.sec.gov/submissions/CIK{cik}.json"):
        return
    sub = json.load(open(os.path.join(RAW, "sec", sub_path)))
    recent = sub["filings"]["recent"]
    accs = [recent["accessionNumber"][i] for i, f in enumerate(recent["form"])
            if f.startswith("13F-HR")][:4]
    for acc in accs:
        nodash = acc.replace("-", "")
        idx = f"idx_{nodash}.html"
        if not sec(idx, f"https://www.sec.gov/Archives/edgar/data/{int(cik)}/{nodash}/{acc}-index.htm"):
            continue
        html = open(os.path.join(RAW, "sec", idx), encoding="utf-8", errors="ignore").read()
        import re
        links = re.findall(r'href="(/Archives/edgar/data/[^"]+\.xml)"', html)
        tables = [l for l in links if "primary_doc" not in l and "xslForm" not in l]
        if not tables:
            continue
        url = "https://www.sec.gov" + tables[0]
        sec(f"info_{nodash}.xml", url)


def main():
    os.makedirs(os.path.join(RAW, "yahoo_extra"), exist_ok=True)
    os.makedirs(os.path.join(RAW, "crypto"), exist_ok=True)
    os.makedirs(os.path.join(RAW, "extra"), exist_ok=True)
    os.makedirs(os.path.join(RAW, "sec"), exist_ok=True)

    print("sector ETFs ...")
    for s in SECTOR_ETFS + ["SPY"]:
        yahoo(s, "2y", s)

    print("global indices + FX ...")
    for sym in GLOBAL_SYMBOLS.values():
        yahoo(sym, "10y", sym)
    for sym in FX_SYMBOLS.values():
        yahoo(sym, "10y", sym)

    print("crypto ...")
    yahoo("BTC-USD", "3y", "BTC-USD")
    yahoo("ETH-USD", "3y", "ETH-USD")
    binance("btc_klines", "https://api.binance.com/api/v3/klines?symbol=BTCUSDT&interval=1d&limit=1000")
    _now = int(time.time() * 1000)
    for k in range(5):
        _end = _now - k * 1000 * 86400 * 1000
        _start = _end - 1000 * 86400 * 1000
        binance(f"btc_klines_p{k}", "https://api.binance.com/api/v3/klines?symbol=BTCUSDT"
                f"&interval=1d&startTime={_start}&endTime={_end}&limit=1000")
    now_ms = int(time.time() * 1000)
    live = 0
    for k in range(3):
        end = now_ms - k * 333 * 86400 * 1000
        start = end - 333 * 86400 * 1000
        live += binance(f"funding_{k}",
                        f"https://fapi.binance.com/fapi/v1/fundingRate?symbol=BTCUSDT"
                        f"&startTime={start}&endTime={end}&limit=1000")
    if live < 3:
        funding_archive()
    json_get("fng", "https://api.alternative.me/fng/?limit=0")
    json_get("stablecoins", "https://stablecoins.llama.fi/stablecoincharts/all?stablecoin=1")
    json_get("stable_total", "https://stablecoins.llama.fi/stablecoincharts/all")
    _now_s = int(time.time())
    json_get("cmc_global",
             "https://api.coinmarketcap.com/data-api/v3/global-metrics/quotes/historical"
             f"?convertId=2781&timeStart={_now_s - 5 * 365 * 86400}&timeEnd={_now_s}&interval=1d",
             ua="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
                "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36")
    for sym in ALT_SYMBOLS:
        binance(f"alt_{sym}", "https://data-api.binance.vision/api/v3/klines"
                f"?symbol={sym}&interval=1d&limit=400")
    json_get("cg_global", "https://api.coingecko.com/api/v3/global", ua="Mozilla/5.0")
    # CoinMetrics community tier: free, no key, daily on-chain + market metrics
    json_get("coinmetrics",
             "https://community-api.coinmetrics.io/v4/timeseries/asset-metrics"
             "?assets=btc&metrics=CapMVRVCur,CapMrktCurUSD,SplyExNtv,FlowInExNtv,"
             "FlowOutExNtv,IssTotUSD,AdrActCnt,TxTfrCnt"
             "&frequency=1d&start_time=2017-01-01"
             f"&end_time={dt.date.today()}&page_size=10000")

    print("13F filings ...")
    for cik, _, _ in FILERS:
        fetch_filings(cik)

    print("wikipedia sectors ...")
    p = os.path.join(RAW, "wiki_sp500.html")
    if REFRESH or not os.path.exists(p):
        html = http_get("https://en.wikipedia.org/wiki/List_of_S%26P_500_companies").decode("utf-8", "ignore")
        with open(p, "w", encoding="utf-8") as f:
            f.write(html)
    print("done")


if __name__ == "__main__":
    main()
