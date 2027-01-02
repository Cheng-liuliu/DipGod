"""Revenue, profit and cash flow of every company, from the SEC's XBRL data.

A "frame" is one figure for one period for every company that filed it, so the whole market
takes a few hundred small requests. Companies a frame does not cover (foreign filers under
IFRS or in their own currency) are read one by one from their own facts file, once a week.

data/raw/sec/frames/{tag}_{period}.json   [[cik, start, end, value]], our companies only
data/raw/sec/facts/{cik}.json             {"cur", "a": [[start, end, rev, net, ocf, capex]], "q": [[start, end, rev, net]]}

Usage: python3 pipeline/fetch_financials.py
"""
from __future__ import annotations

import datetime as dt
import json
import os
import sys
from concurrent.futures import ThreadPoolExecutor

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import RAW, is_fresh, load_json, save_json  # noqa: E402
from fetch_insiders import PREDECESSOR, ciks  # noqa: E402
from filers import _get  # noqa: E402

DIR, FACTS = os.path.join(RAW, "sec", "frames"), os.path.join(RAW, "sec", "facts")
FIRST = 2015
REV = ["Revenues", "RevenueFromContractWithCustomerExcludingAssessedTax", "RevenueFromContractWithCustomerIncludingAssessedTax",
       "RevenuesNetOfInterestExpense", "SalesRevenueNet", "RegulatedAndUnregulatedOperatingRevenue"]
BANK = ["InterestIncomeExpenseNet", "NoninterestIncome"]
NET = ["NetIncomeLoss", "ProfitLoss"]
OCF = ["NetCashProvidedByUsedInOperatingActivities", "NetCashProvidedByUsedInOperatingActivitiesContinuingOperations"]
SHARES = ["WeightedAverageNumberOfDilutedSharesOutstanding", "WeightedAverageNumberOfSharesOutstandingBasic",
          "WeightedAverageNumberOfShareOutstandingBasicAndDiluted"]
CAPEX = ["PaymentsToAcquirePropertyPlantAndEquipment", "PaymentsToAcquireProductiveAssets", "PaymentsForCapitalImprovements",
         "PaymentsToAcquireOtherPropertyPlantAndEquipment"]
IFRS = {"rev": ["Revenue", "RevenueFromContractsWithCustomers", "RevenueFromInterest"], "net": ["ProfitLossAttributableToOwnersOfParent", "ProfitLoss"],
        "ocf": ["CashFlowsFromUsedInOperatingActivities"],
        "capex": ["PurchaseOfPropertyPlantAndEquipmentClassifiedAsInvestingActivities", "PurchaseOfPropertyPlantAndEquipment"]}


def periods(today):
    """(period, still changing) for every frame wanted."""
    out = [(f"CY{y}", y >= today.year - 2) for y in range(FIRST, today.year + 1)]
    y, q = today.year, (today.month - 1) // 3 + 1
    for back in range(1, 27):            # five years of a trailing year, and one to spare
        q -= 1
        if q == 0:
            y, q = y - 1, 4
        out.append((f"CY{y}Q{q}", back <= 6))
    return out


def frame(tag, per, live, own):
    p = os.path.join(DIR, f"{tag}_{per}.json")
    if os.path.exists(p) and (not live or is_fresh(p, 20)):
        return 0
    try:
        rows = [[r["cik"], r["start"], r["end"], r["val"]] for r in json.loads(_get(f"https://data.sec.gov/api/xbrl/frames/us-gaap/{tag}/{'shares' if tag in SHARES else 'USD'}/{per}.json"))["data"]
                if r["cik"] in own]
    except RuntimeError as e:
        if " 404" not in str(e):
            print(f"  frame {tag} {per}: {str(e)[:100]}")
            return 0
        rows = []                             # nobody filed this figure for the period
    if rows or not os.path.exists(p):
        save_json(p, rows)
    return 1


def days(a, b):
    return (dt.date.fromisoformat(b) - dt.date.fromisoformat(a)).days


def facts(cik):
    """One company's own figures, in the currency it reports most of them in."""
    p = os.path.join(FACTS, f"{cik}.json")
    if is_fresh(p, 24 * 7):
        return 0
    try:
        js = json.loads(_get(f"https://data.sec.gov/api/xbrl/companyfacts/CIK{cik:010d}.json"))["facts"]
    except RuntimeError as e:
        if " 404" in str(e):
            save_json(p, {})
        return 0
    best = {}
    for tax, names in (("us-gaap", {"rev": REV, "net": NET, "ocf": OCF, "capex": CAPEX}), ("ifrs-full", IFRS)):
        for k, tags in names.items():
            for tag in tags:
                for unit, rows in ((js.get(tax) or {}).get(tag) or {}).get("units", {}).items():
                    for r in rows:
                        if len(unit) != 3 or "start" not in r or r["end"] < f"{FIRST}-01-01":
                            continue
                        n = days(r["start"], r["end"])
                        kind = "a" if 340 < n < 380 else "q" if 80 < n < 100 else None
                        if kind:                 # the first tag that has the period wins, its last filing counts
                            e = best.setdefault((tax, unit), {}).setdefault((kind, r["end"]), {"start": r["start"]})
                            if k not in e or e[k][0] == tag:
                                e[k] = (tag, r["val"])
    if not best:
        save_json(p, {})
        return 1
    # the newest set of accounts, then the fullest
    (_, cur), got = max(best.items(), key=lambda x: (max(e for (k, e), v in x[1].items() if k == "a") if any(k == "a" for k, _ in x[1]) else "", len(x[1])))
    val = lambda e, k: e[k][1] if k in e else None  # noqa: E731
    save_json(p, {"cur": cur,
                  "a": [[e["start"], end, val(e, "rev"), val(e, "net"), val(e, "ocf"), val(e, "capex")] for (k, end), e in sorted(got.items()) if k == "a"],
                  "q": [[e["start"], end, val(e, "rev"), val(e, "net")] for (k, end), e in sorted(got.items()) if k == "q"]})
    return 1


def main():
    os.makedirs(DIR, exist_ok=True)
    os.makedirs(FACTS, exist_ok=True)
    own, today = set(ciks().values()) | set(PREDECESSOR.values()), dt.date.today()
    jobs = []
    for per, live in periods(today):
        year = int(per[2:6])
        tags = REV + BANK + NET + (SHARES if "Q" in per else OCF + CAPEX)     # cash flow is filed year to date, not by quarter
        jobs += [(t, per, live, own) for t in tags if t != "SalesRevenueNet" or year < 2019]
    with ThreadPoolExecutor(4) as ex:
        n = sum(ex.map(lambda j: frame(*j), jobs))
        seen = set()
        for y in (today.year - 2, today.year - 1, today.year):
            for t in NET:
                seen |= {r[0] for r in load_json(os.path.join(DIR, f"{t}_CY{y}.json"), [])}
        if len(seen) < 1500:
            raise SystemExit(f"financials: only {len(seen)} companies in the SEC frames")
        m = sum(ex.map(facts, sorted(own - seen)))
    print(f"financials: {len(seen)} companies in frames ({n} read), {len(own - seen)} on their own ({m} read)")


if __name__ == "__main__":
    main()
