"""What insiders trade and what each company earns -> site/data/insiders.* and site/data/co/{T}.js

insiders.json  {"as_of", "win": {"w"|"m"|"q"|"y": {ticker: [buyers, bought, sellers, sold, last buy, last sale]}},
                "big": [[filed, ticker, name, role, value, price]],          the month's largest purchases
                "months": [[YYYY-MM, companies with buyers, companies with sellers]]}
co/{T}.js      {"cur", "a": [[end, revenue, profit, free cash flow]], "q": [[end, revenue, profit]],
                "i": [[filed, traded, name, role, 1 buy | -1 sale, shares, price, value, planned]],
                "m": [[traded, name, role, 1 buy | -1 sale, value, shares]], older trades than those in "i", a day's added up,
                "b": [[month, bought, buys, sold, sales, sold as planned, such sales]], the last twelve months,
                "v": {"pe": [low, median, high], "ps": ...} over five years, see valuation.py,
                "r": [share of companies with a lower net margin, with a loss, with slower growth, with shrinking revenue], in %,
                "x": 1 for a preferred share or a note}
fund.js        {ticker: [profit of the last four quarters in millions of dollars, net margin %, revenue growth %]},
               the signals page filters by these

Usage: python3 pipeline/build_company.py   (after build_screener, fetch_insiders, fetch_financials)
"""
from __future__ import annotations

import bisect
import datetime as dt
import glob
import json
import os
import re
import sys
from collections import defaultdict

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fetch_financials as ff  # noqa: E402
import fetch_insiders as fi  # noqa: E402
import pxstore  # noqa: E402
import valuation  # noqa: E402
from common import RAW, SITE_DATA, load_json, save_json, seed_path, tidy_name  # noqa: E402

CO = os.path.join(SITE_DATA, "co")
WINDOWS = {"w": 7, "m": 30, "q": 91, "y": 365}
MIN_VALUE = 10000          # smaller trades are mostly dividends put back into shares
MONTHS_SEED = seed_path("insider_months.json")
FIRM = re.compile(r"\b(LLC|LP|L\.?P|INC|CORP|LTD|TRUST|FUND|FUNDS|PARTNERS|CAPITAL|HOLDINGS?|GROUP|MANAGEMENT|ADVISORS|FOUNDATION|COMPANY|CO|PLC|SA|AG|NV|GP|ESTATE|FAMILY|ASSOCIATES|INVESTMENTS?)\b\.?", re.I)
PARTICLE = {"VAN", "VON", "DE", "DER", "DEN", "DI", "DU", "DA", "DOS", "LA", "LE", "ST", "ST.", "MC", "EL", "AL", "DEL", "TEN"}
SUFFIX = {"JR", "JR.", "SR", "SR.", "II", "III", "IV", "V", "MD", "M.D.", "PHD", "PH.D."}


def person(raw):
    """"COOK TIMOTHY D" -> "Timothy D Cook"; firms and trusts keep their order."""
    w = raw.replace(",", " ").split()
    cap = lambda s: s if not s.isupper() or len(s.strip(".")) < 2 or s in SUFFIX else re.sub(  # noqa: E731
        r"(^|[-'’])([a-z])", lambda m: m.group(1) + m.group(2).upper(), re.sub(r"^MC(\w)", lambda m: "Mc" + m.group(1), s).lower() if not s.startswith("MC") or len(s) < 5 else "mc" + s[2:].capitalize())
    if FIRM.search(raw) or len(w) < 2:
        return " ".join(map(cap, w)) if not FIRM.search(raw) else tidy_name(raw)
    k = 1
    while k < len(w) - 1 and w[k - 1].upper() in PARTICLE:
        k += 1
    last, rest = w[:k], w[k:]
    tail = [x for x in rest if x.upper() in SUFFIX]
    return " ".join(map(cap, [x for x in rest if x.upper() not in SUFFIX] + last + tail))


def trades(as_of):
    """{cik: rows filed in the last year}, oldest first."""
    first, out = (dt.date.fromisoformat(as_of) - dt.timedelta(days=365)).isoformat(), defaultdict(list)
    for r in fi.load():
        if r[1] > first:
            out[r[0]].append(r)
    for v in out.values():
        v.sort(key=lambda r: (r[1], r[2]))
    return out


def fits(r, px):
    """The price paid is near the market's. Foreign companies file some trades in their own
    currency or for the home share, and typing errors run to billions."""
    day = next((d for d in (r[2], r[1]) if d in px), None)
    return bool(day and r[7] and 0.6 < r[8] / r[7] / px[day] < 1.67)


def moved(rows):
    """Without shares someone sold to themselves: the same number bought and sold on one day, as when they go from
    one of their trusts to another."""
    key = lambda r: (r[2], r[3], round(r[7]))  # noqa: E731
    both = {key(r) for r in rows if r[6] == "P"} & {key(r) for r in rows if r[6] == "S"}
    return [r for r in rows if key(r) not in both]


def months(rows, as_of):
    """Companies with at least one insider buying or selling, by month of filing."""
    got = {m: (b, s) for m, b, s in load_json(MONTHS_SEED, [])}
    side = defaultdict(lambda: (set(), set()))
    for r in rows:
        if r[8] >= MIN_VALUE:
            side[r[1][:7]][r[6] == "S"].add(r[0])
    gaps = {d[:7] for d in fi.missing(as_of) or []}
    whole = [m for m in sorted(side)[1:] if m not in gaps]      # the first month may start midway
    got |= {m: (len(side[m][0]), len(side[m][1])) for m in whole}
    return [[m, *got[m]] for m in sorted(got) if m <= as_of[:7]]


# ------------------------------------------------------------------ company figures
def frames():
    """{cik: {(start, end): {tag: value}}} from every stored frame."""
    out = defaultdict(lambda: defaultdict(dict))
    for p in glob.glob(os.path.join(ff.DIR, "*.json")):
        tag = os.path.basename(p)[:-5].rsplit("_", 1)[0]
        for cik, a, b, v in load_json(p, []):
            out[cik][(a, b)][tag] = v
    return out


def pick(e, tags):
    return next((e[t] for t in tags if e.get(t) is not None), None)


def revenue(e):
    """The widest revenue line filed. Lenders file interest and fees apart."""
    top = [e[t] for t in ("Revenues", "RevenueFromContractWithCustomerExcludingAssessedTax", "RevenuesNetOfInterestExpense",
                          "RegulatedAndUnregulatedOperatingRevenue", "SalesRevenueNet") if e.get(t) is not None]
    if all(e.get(t) is not None for t in ff.BANK):
        top.append(e[ff.BANK[0]] + e[ff.BANK[1]])
    return max(top) if top else e.get("RevenueFromContractWithCustomerIncludingAssessedTax")


def profit(e, rev, year):
    """Net income. Proxy statements repeat the year's in thousands or millions without saying so, and the SEC's
    frames keep the figure filed last; some quarters carry an empty 0."""
    n, whole = e.get("NetIncomeLoss"), e.get("ProfitLoss")
    if n is None:
        return whole
    if not rev or rev < 1e7 or abs(n) > rev * 1e-3:
        return n
    if whole and abs(whole) > 50 * abs(n):
        return whole
    if n == 0:
        return None
    if year and abs(n) < 1e4:
        return next((n * k for k in (10 ** 6, 1000) if abs(n * k) < .6 * rev), None)
    return n


def latest(rows):
    """One row per period end, periods that overlap an accepted one left out."""
    out = []
    for r in sorted(rows, key=lambda r: r[1]):
        if out and ff.days(out[-1][1], r[1]) < 0.8 * ff.days(r[0], r[1]):
            if sum(x is not None for x in r) >= sum(x is not None for x in out[-1]):
                out[-1] = r
            continue
        out.append(r)
    return out


def company(ciks, fr):
    a, q = [], []
    cur = "USD"
    own = [c for c in ciks if c in fr]
    if own:
        for c in own:
            for (s, e), v in fr[c].items():
                n = ff.days(s, e)
                rev = revenue(v)
                net = profit(v, rev, n > 300)
                if n > 300:
                    a.append([s, e, rev, net, pick(v, ff.OCF), pick(v, ff.CAPEX)])
                elif n < 110 and (rev is not None or net is not None):
                    q.append([s, e, rev, net, pick(v, ff.SHARES), 0])
    if not any(r[3] is not None for r in a):
        own_file = next((d for d in (load_json(os.path.join(ff.FACTS, f"{c}.json"), {}) for c in ciks) if d.get("a")), None)
        if own_file:
            cur, a, q = own_file["cur"], own_file["a"], [r[:4] + [None, 0] for r in own_file["q"]]
    a, q = latest(a), latest(q)
    # companies file no fourth quarter: it is the year less the other three
    for year in a:
        three = [r for r in q if r[0] >= year[0] and r[1] < year[1] and ff.days(r[1], year[1]) > 60]
        if len(three) == 3 and year[3] is not None and all(r[3] is not None for r in three):
            sofar = sum(r[3] for r in three)      # profit() again, now that the quarters show the size
            if abs(year[3]) < .01 * abs(sofar):
                year[3] = next((year[3] * k for k in (1000, 10 ** 6) if abs(year[3] * k - sofar * 4 / 3) < .7 * abs(sofar)), year[3])
        s, e, rev, net = year[:4]
        if len(three) == 3 and not any(abs(ff.days(r[1], e)) < 20 for r in q):
            left = lambda y, k: None if y is None or any(r[k] is None for r in three) else y - sum(r[k] for r in three)  # noqa: B023,E731
            row = [max(r[1] for r in three), e, left(rev, 2), left(net, 3), None, 1]
            if (row[2] is None or row[2] > 0) and (row[2] is not None or row[3] is not None):
                q.append(row)
    q.sort(key=lambda r: r[1])
    # nothing is drawn across a gap: keep the unbroken run up to the newest period
    def run(rows, step):
        keep = rows[-1:]
        for r in reversed(rows[:-1]):
            if ff.days(r[1], keep[0][1]) > step:
                break
            keep.insert(0, r)
        return keep
    a, q = run([r for r in a if r[2] is not None or r[3] is not None], 400), run(q, 110)
    # a lender's cash flow is its loan book, not money left over
    lender = any(all(v.get(t) is not None for t in ff.BANK) for c in own for v in fr[c].values())
    fcf = lambda r: None if r[4] is None or lender else r[4] - (r[5] or 0)  # noqa: E731
    old = (dt.date.today() - dt.timedelta(days=730)).isoformat()      # no longer reporting
    a, q = [r for r in a if a[-1][1] > old], [r for r in q if q[-1][1] > old and len(q) > 4]
    return {"cur": cur, "a": [[r[1], r[2], r[3], fcf(r)] for r in a[-10:]], "q": [[r[1], r[2], r[3]] for r in q[-12:]]}, [r[1:] for r in q]


def last_year(d, as_of):
    """(revenue, profit, revenue a year earlier) of the last four quarters or the last full year, as lastYear() in app.js."""
    age, total = lambda r: ff.days(r[0], as_of), lambda rows, i: sum(r[i] for r in rows)  # noqa: E731
    four = lambda q: len(q) == 4 and all(r[1] is not None and r[2] is not None for r in q) and abs(ff.days(q[0][0], q[3][0]) - 273) < 20  # noqa: E731
    q, was, a = d["q"][-4:], d["q"][-8:-4], d["a"]
    if four(q) and age(q[3]) < 200:
        joined = four(was) and abs(ff.days(was[3][0], q[0][0]) - 91) < 20
        return total(q, 1), total(q, 2), total(was, 1) if joined else None
    if a and a[-1][1] is not None and age(a[-1]) < 480:
        return a[-1][1], a[-1][2], a[-2][1] if len(a) > 1 else None
    return None


def figures(d, as_of):
    """What the signals page filters by."""
    y = last_year(d, as_of)
    if not y:
        return None
    rev, net, was = y
    out = [round(net / 1e6, 2) if net is not None and d["cur"] == "USD" and "x" not in d else None,
           round(net / rev * 100, 1) if rev > 0 and net is not None else None, round((rev / was - 1) * 100, 1) if was and was > 0 else None]
    return out if any(x is not None for x in out) else None


def below(x, rows):
    """How many of the sorted rows are lower than x, in %."""
    return round(bisect.bisect_left(rows, x) / len(rows) * 100)


def by_month(rows, as_of):
    """Money bought and sold in each of the last twelve months, by day of trade; [] when fewer than three had any."""
    y, m = int(as_of[:4]), int(as_of[5:7])
    out = {f"{y - (m <= k)}-{(m - 1 - k) % 12 + 1:02d}": [0] * 6 for k in range(11, -1, -1)}
    for r in rows:
        if r[8] >= MIN_VALUE and r[2][:7] in out:
            e, i = out[r[2][:7]], 0 if r[6] == "P" else 4 if r[10] else 2
            e[i], e[i + 1] = e[i] + round(r[8]), e[i + 1] + 1
    return [[k, *v] for k, v in out.items()] if sum(any(v) for v in out.values()) >= 3 else []


def main():
    scr = load_json(os.path.join(SITE_DATA, "screener.json"), {})
    stocks, as_of, cik = scr["stocks"], scr["as_of"], fi.ciks()
    old = {new: was for new, was in fi.PREDECESSOR.items()}
    by, fr = trades(as_of), frames()
    os.makedirs(CO, exist_ok=True)
    win, big, sold, done, with_fin, with_ins = {k: {} for k in WINDOWS}, [], [], set(), 0, 0
    day0 = dt.date.fromisoformat(as_of)
    kept, fund, other = set(), {}, set(load_json(os.path.join(RAW, "universe_target.json"), {}).get("not_common") or [])
    books = {s["t"]: company([c] + ([old[c]] if c in old else []), fr) for s in stocks for c in [cik.get(s["t"])] if c}
    valuation.prepare([(t, full) for t, (d, full) in books.items() if d["cur"] == "USD" and t not in other])
    every = [f for t, (d, _) in books.items() if t not in other for f in [figures(d, as_of)] if f]
    margins, growths = (sorted(f[i] for f in every if f[i] is not None) for i in (1, 2))
    for s in sorted(stocks, key=lambda s: -(s.get("cap") or 0)):
        t, c = s["t"], cik.get(s["t"])
        if not c:
            continue
        ids = [c] + ([old[c]] if c in old else [])
        closes = pxstore.read(os.path.join(SITE_DATA, "px", f"{t}.js"))
        px = {r[0]: r[1] for r in closes[-300:]}
        rows = moved([r for i in ids for r in by.get(i, []) if fits(r, px)])
        out, full = books[t]
        out["i"] = [[r[1], r[2], person(r[4]), r[5], 1 if r[6] == "P" else -1, r[7], round(r[8] / r[7], 2), r[8], r[10]]
                    for r in sorted(rows, key=lambda r: (r[1], r[2]), reverse=True) if r[8] >= MIN_VALUE]
        # the table stops at 60 trades; the marks on the chart cover the whole year
        rest, out["i"] = defaultdict(lambda: [0, 0]), out["i"][:60]
        for r in sorted((r for r in rows if r[8] >= MIN_VALUE), key=lambda r: (r[1], r[2]), reverse=True)[60:]:
            day = rest[(r[2], person(r[4]), r[5], 1 if r[6] == "P" else -1)]
            day[0], day[1] = day[0] + r[8], day[1] + r[7]
        if rest:
            out["m"] = [[*k, *v] for k, v in rest.items()]
        if not (out["a"] or out["q"] or out["i"]):
            continue
        if t in other:
            out["x"] = 1
        elif out["cur"] == "USD":
            v = valuation.ranges(t, full, closes, (s.get("cap") or 0) * 1e9, s.get("px"))
            if v:
                out["v"] = v
        months12 = by_month(rows, as_of)
        if months12:
            out["b"] = months12
        f = figures(out, as_of)
        if f:
            fund[t] = f
            out["r"] = [below(x, rows) if x is not None else None for x, rows in ((f[1], margins), (0, margins), (f[2], growths), (0, growths))]
        with_fin += bool(out["a"] or out["q"])
        with_ins += bool(out["i"])
        kept.add(t)
        with open(os.path.join(CO, f"{t}.js"), "w", encoding="utf-8") as f:
            f.write("(window.DIPGOD_CO=window.DIPGOD_CO||{})[" + json.dumps(t) + "]=")
            json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
            f.write(";")
        if c in done:                         # a second share class of a company already listed
            continue
        done.add(c)
        for k, n in WINDOWS.items():
            first = (day0 - dt.timedelta(days=n)).isoformat()
            part = {p: [r for r in rows if r[6] == p and r[1] > first and r[8] >= MIN_VALUE] for p in "PS"}
            if part["P"] or part["S"]:
                win[k][t] = [x for p in "PS" for x in (len({r[3] for r in part[p]}), sum(r[8] for r in part[p]))] + [max((r[1] for r in part[p]), default=None) for p in "PS"]
        one = {"P": {}, "S": {}}              # several trades by one person count as one
        for r in rows:
            if r[8] >= MIN_VALUE and r[1] > (day0 - dt.timedelta(days=30)).isoformat():
                e = one[r[6]].setdefault(r[3], ["", t, person(r[4]), r[5], 0, 0])
                e[0], e[4], e[5] = r[1], e[4] + r[8], e[5] + r[7]
        for side, rank in (("P", big), ("S", sold)):
            rank += [e[:5] + [round(e[4] / e[5], 2)] for e in one[side].values()]
    for p in glob.glob(os.path.join(CO, "*.js")):
        if os.path.basename(p)[:-3] not in kept:
            os.remove(p)
    big.sort(key=lambda r: -r[4])
    sold.sort(key=lambda r: -r[4])
    ours = {i for c in cik.values() for i in (c, old.get(c, c))}
    out = {"as_of": as_of, "win": win, "big": big[:40], "sold": sold[:8], "months": months([r for v in by.values() for r in v if r[0] in ours], as_of)}
    save_json(os.path.join(SITE_DATA, "insiders.json"), out)
    with open(os.path.join(SITE_DATA, "insiders.js"), "w", encoding="utf-8") as f:
        f.write("window.DIPGOD_INSIDERS=" + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";")
    with open(os.path.join(SITE_DATA, "fund.js"), "w", encoding="utf-8") as f:
        f.write("window.DIPGOD_FUND=" + json.dumps(fund, separators=(",", ":")) + ";")
    print(f"company: {len(kept)} files, {with_fin} with figures, {with_ins} with insider trades · month: "
          f"{sum(v[0] > 0 for v in win['m'].values())} bought, {sum(v[2] > 0 for v in win['m'].values())} sold")


if __name__ == "__main__":
    main()
