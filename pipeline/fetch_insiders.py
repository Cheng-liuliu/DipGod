"""Open-market purchases and sales by directors and officers (SEC Form 4).

The SEC publishes every quarter as one file, days after it ends. The days since the last
such file come from the daily filing lists, one filing at a time, newest day first, with a
limit per run. A day is stored once it is complete, so later runs only add what is missing.

data/raw/sec/form4/  q_2026q3.json   one quarter
                     d_20261222.json one day after the last quarter file
Both hold rows [issuer cik, filed, last trade day, person cik, name, role, "P"|"S", shares, value, shares after, planned].
pipeline/seed/insiders.json.gz  the days already read when this was first released, so that a new machine
                                does not have to read them all again

Usage: python3 pipeline/fetch_insiders.py [--limit 2400]
"""
from __future__ import annotations

import csv
import datetime as dt
import gzip
import io
import json
import os
import re
import sys
import zipfile
from concurrent.futures import ThreadPoolExecutor

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import RAW, SITE_DATA, is_fresh, load_json, save_json, seed_path  # noqa: E402
from filers import _get  # noqa: E402

DIR = os.path.join(RAW, "sec", "form4")
CIKS = os.path.join(RAW, "sec", "tickers.json")
QUARTERS = 5
SEED = seed_path("insiders.json.gz")
# a company that moved to a new filer number: its history stays under the old one
PREDECESSOR = {2115436: 34088}      # Exxon Mobil, 2026
NOT_COMMON = ("preferred", "note", "warrant", "unit", "debenture", "right")


def ciks():
    """{ticker: cik} for the site's stocks, from the SEC's own list."""
    if not is_fresh(CIKS, 24 * 7):
        try:
            js = json.loads(_get("https://www.sec.gov/files/company_tickers_exchange.json"))
            got = {r[2]: r[0] for r in js["data"]}
            if len(got) > 5000:
                save_json(CIKS, load_json(CIKS, {}) | got)
        except Exception as e:  # noqa: BLE001
            print(f"  sec ticker list: {str(e)[:100]}")
    known = load_json(CIKS, {})
    rows = (load_json(os.path.join(SITE_DATA, "screener.json"), {}).get("stocks") or [])
    return {r["t"]: known[r["t"]] for r in rows if r["t"] in known}


def role(director, officer, title):
    """One of ceo cfo coo pres chair officer director, or None for an outside shareholder."""
    s = " " + re.sub(r"[^A-Z]+", " ", (title or "").upper()) + " "
    vice = " VICE " in s or " VICECHAIR" in s
    if officer:
        vp = vice or " VP " in s or " SVP " in s or " EVP " in s
        for k, words in (("ceo", (" CEO ", " CHIEF EXECUTIVE ")), ("cfo", (" CFO ", " CHIEF FINANCIAL ")),
                         ("coo", (" COO ", " CHIEF OPERATING "))):
            if any(w in s for w in words):
                return k
        if " PRESIDENT " in s and not vp:
            return "pres"
        return "chair" if " CHAIR" in s and not vice else "officer"
    return ("chair" if " CHAIR" in s and not vice else "director") if director else None


def total(trades):
    """{"P"|"S": [shares, value, last day, shares after]} from (code, title, day, shares, price, after)."""
    out = {}
    for code, title, day, sh, px, after in trades:
        if code not in ("P", "S") or any(w in title.lower() for w in NOT_COMMON) or not sh or not px:
            continue
        e = out.setdefault(code, [0.0, 0.0, "", None])
        e[0] += sh
        e[1] += sh * px
        e[2] = max(e[2], day)
        e[3] = after if after is not None else e[3]
    return out


def rows_of(cik, filed, owners, trades, planned):
    who = next((o for o in owners if o[2]), None)
    if not who:
        return []
    return [[int(cik), filed, e[2], int(who[0]), who[1], who[2], k, round(e[0]), round(e[1]),
             None if e[3] is None else round(e[3]), int(planned)] for k, e in total(trades).items()]


def num(s):
    try:
        return float(s)
    except (TypeError, ValueError):
        return None


# ------------------------------------------------------------------ quarter files
def quarter(q, blob):
    z = zipfile.ZipFile(io.BytesIO(blob))
    iso = lambda s: dt.datetime.strptime(s, "%d-%b-%Y").date().isoformat()  # noqa: E731

    def table(name):
        return csv.DictReader(io.TextIOWrapper(z.open(name), "utf-8", "replace"), delimiter="\t", quoting=csv.QUOTE_NONE)
    subs = {r["ACCESSION_NUMBER"]: (r["ISSUERCIK"], iso(r["FILING_DATE"]), r.get("AFF10B5ONE") in ("1", "true"))
            for r in table("SUBMISSION.tsv") if r["DOCUMENT_TYPE"] == "4"}
    own, tr = {}, {}
    for r in table("REPORTINGOWNER.tsv"):
        rel = r["RPTOWNER_RELATIONSHIP"] or ""
        own.setdefault(r["ACCESSION_NUMBER"], []).append((r["RPTOWNERCIK"], r["RPTOWNERNAME"], role("Director" in rel, "Officer" in rel, r["RPTOWNER_TITLE"])))
    for r in table("NONDERIV_TRANS.tsv"):
        if r["TRANS_CODE"] in ("P", "S") and r["TRANS_DATE"] and r["EQUITY_SWAP_INVOLVED"] not in ("1", "true"):
            tr.setdefault(r["ACCESSION_NUMBER"], []).append((r["TRANS_CODE"], r["SECURITY_TITLE"] or "", iso(r["TRANS_DATE"]),
                                                            num(r["TRANS_SHARES"]), num(r["TRANS_PRICEPERSHARE"]), num(r["SHRS_OWND_FOLWNG_TRANS"])))
    out = []
    for a, t in tr.items():
        if a in subs:
            out += rows_of(subs[a][0], subs[a][1], own.get(a, []), t, subs[a][2])
    if len(out) < 3000:
        raise RuntimeError(f"{q}: only {len(out)} trades")
    return out


def fetch_quarters(today):
    """The last QUARTERS quarter files. Returns the first day none of them covers."""
    y, n, have = today.year, (today.month - 1) // 3 + 1, []
    for _ in range(QUARTERS):
        n -= 1
        if n == 0:
            y, n = y - 1, 4
        q, p = f"{y}q{n}", os.path.join(DIR, f"q_{y}q{n}.json")
        if not os.path.exists(p):
            for folder in ("datastandardsinnovation", "structureddata"):
                try:
                    save_json(p, quarter(q, _get(f"https://www.sec.gov/files/{folder}/data/insider-transactions-data-sets/{q}_form345.zip", 180)))
                    break
                except Exception as e:  # noqa: BLE001
                    print(f"  insiders {q}: {str(e)[:110]}")
        if os.path.exists(p):
            have.append((y, n))
    if not have:
        return None
    y, n = max(have)
    return dt.date(y + n // 4, n % 4 * 3 + 1, 1)


# ------------------------------------------------------------------ days since
def filing(text, filed):
    """Rows of one Form 4 text file."""
    i, j = text.find("<ownershipDocument>"), text.find("</ownershipDocument>")
    if i < 0:
        return []
    x = text[i:j]

    def val(tag, s):
        m = re.search(rf"<{tag}>\s*(?:<value>)?\s*([^<]*?)\s*<", s)
        return m.group(1).replace("&amp;", "&").replace("&apos;", "'") if m else ""
    yes = lambda tag, s: val(tag, s).lower() in ("1", "true")  # noqa: E731
    owners = [(val("rptOwnerCik", o), val("rptOwnerName", o), role(yes("isDirector", o), yes("isOfficer", o), val("officerTitle", o)))
              for o in re.findall(r"<reportingOwner>(.*?)</reportingOwner>", x, re.S)]
    trades = [(val("transactionCode", t), val("securityTitle", t), val("transactionDate", t)[:10], num(val("transactionShares", t)),
               num(val("transactionPricePerShare", t)), num(val("sharesOwnedFollowingTransaction", t)))
              for t in re.findall(r"<nonDerivativeTransaction>(.*?)</nonDerivativeTransaction>", x, re.S) if not yes("equitySwapInvolved", t)]
    return rows_of(val("issuerCik", x) or 0, filed, owners, trades, yes("aff10b5One", x))


def read(path, filed):
    try:
        return filing(_get(f"https://www.sec.gov/Archives/{path}").decode("utf-8", "replace"), filed)
    except RuntimeError as e:
        if " 404" in str(e):
            return []                         # listed that day, taken down since
        raise


def day_list(day):
    """{accession file: path} of the Form 4s filed that day by our issuers; None when there is no list."""
    q = (day.month - 1) // 3 + 1
    try:
        text = _get(f"https://www.sec.gov/Archives/edgar/daily-index/{day.year}/QTR{q}/form.{day:%Y%m%d}.idx").decode("latin-1")
    except RuntimeError as e:
        if " 403" in str(e) or " 404" in str(e):
            return None                       # a holiday, or tonight's list is not out yet
        raise
    return [ln.split()[-1] for ln in text.splitlines() if ln[:12].strip() == "4" and ln.rstrip().endswith(".txt")]


def fetch_days(first, today, own, limit):
    done = 0
    for back in range((today - first).days + 1):
        day = today - dt.timedelta(days=back)
        p = os.path.join(DIR, f"d_{day:%Y%m%d}.json")
        if day.weekday() > 4 or os.path.exists(p):
            continue
        paths = day_list(day)
        if paths is None:
            if back > 5:
                save_json(p, [])              # nothing was filed: a holiday
            continue
        todo = {x.rsplit("/", 1)[1]: x for x in paths if int(x.split("/")[2]) in own}
        if done and done + len(todo) > limit:
            break
        with ThreadPoolExecutor(4) as ex:
            got = list(ex.map(lambda x: read(x, day.isoformat()), todo.values()))
        done += len(todo)
        save_json(p, [r for g in got for r in g])
        print(f"  insiders {day}: {len(todo)} filings, {sum(map(len, got))} trades", flush=True)
    return done


def load():
    """Every stored row, quarter files first, days only where no quarter file covers them."""
    names = sorted(os.listdir(DIR)) if os.path.isdir(DIR) else []
    covered = {(int(n[2:6]), int(n[7])) for n in names if n.startswith("q_")}
    rows = []
    for n in names:
        if n.startswith("d_") and (int(n[2:6]), (int(n[6:8]) - 1) // 3 + 1) in covered:
            continue
        if n.endswith(".json"):
            rows += load_json(os.path.join(DIR, n), [])
    return rows


def missing(as_of):
    """Business days up to as_of that no stored file covers, as YYYY-MM-DD."""
    names = set(os.listdir(DIR)) if os.path.isdir(DIR) else set()
    quarters = [dt.date(int(n[2:6]) + int(n[7]) // 4, int(n[7]) % 4 * 3 + 1, 1) for n in names if n.startswith("q_")]
    if not quarters:
        return None
    day, out = max(quarters), []
    while day.isoformat() <= as_of:
        if day.weekday() < 5 and f"d_{day:%Y%m%d}.json" not in names:
            out.append(day.isoformat())
        day += dt.timedelta(days=1)
    return out


def main():
    os.makedirs(DIR, exist_ok=True)
    limit = int(sys.argv[sys.argv.index("--limit") + 1]) if "--limit" in sys.argv else 2400
    if os.path.exists(SEED):
        with gzip.open(SEED, "rt", encoding="utf-8") as f:
            for name, rows in json.load(f).items():
                if not os.path.exists(os.path.join(DIR, name)):
                    save_json(os.path.join(DIR, name), rows)
    own = set(ciks().values()) | set(PREDECESSOR.values())
    if len(own) < 2000:
        raise SystemExit(f"insiders: only {len(own)} companies matched to the SEC")
    today = dt.date.today()
    first = fetch_quarters(today)
    n = fetch_days(first, today, own, limit) if first else 0
    print(f"insiders: {len(load())} trades by directors and officers, {n} filings read")


if __name__ == "__main__":
    main()
