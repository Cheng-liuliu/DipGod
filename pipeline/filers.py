"""The 13F filers the holdings page follows, and how their filings are read.

Any manager with over $100m in US stocks reports them each quarter; this is a hand-picked list of
the ones people look up. One row: id, CIKs, name, the person people know it by, kind.
"a,b" is one group that files in parts, "a>b" a filer whose earlier reports are under b. All CIKs were checked at the SEC on 2026-12-24.
"""
import datetime as dt
import html
import io
import json
import os
import re
import statistics
import threading
import time
import zipfile
from concurrent.futures import ThreadPoolExecutor

from common import SITE_DATA, RAW, http_get, is_fresh, save_json

FILERS = [r.split("|") for r in """
berkshire|1067983|Berkshire Hathaway|Warren Buffett|investor
bridgewater|1350694|Bridgewater Associates|Ray Dalio|hedge
ark|1697748|ARK Invest|Cathie Wood|investor
scion|1649339|Scion Asset Management|Michael Burry|investor
pershing|2026053>1336528|Pershing Square|Bill Ackman|investor
himalaya|1709323|Himalaya Capital|Li Lu|investor
hh|1759760|H&H International|Duan Yongping|investor
hhlr|1762304|HHLR Advisors (Hillhouse)|Zhang Lei|investor
baupost|1061768|Baupost Group|Seth Klarman|investor
appaloosa|1656456|Appaloosa|David Tepper|investor
duquesne|1536411|Duquesne Family Office|Stanley Druckenmiller|investor
soros|1029160|Soros Fund Management|George Soros|investor
greenlight|1489933>1079114|Greenlight Capital|David Einhorn|investor
pabrai|1549575|Dalal Street|Mohnish Pabrai|investor
paulson|1035674|Paulson & Co.|John Paulson|investor
situational|2045724|Situational Awareness|Leopold Aschenbrenner|investor
fundsmith|1569205|Fundsmith|Terry Smith|investor
akre|1112520|Akre Capital|Chuck Akre|investor
fairfax|915191|Fairfax Financial|Prem Watsa|investor
markel|1096343|Markel Group|Tom Gayner|investor
fairholme|1056831|Fairholme Capital|Bruce Berkowitz|investor
davis|1036325|Davis Advisors|Chris Davis|investor
fisher|850529|Fisher Investments|Ken Fisher|investor
gqg|1697233|GQG Partners|Rajiv Jain|investor
lindsell|1484150|Lindsell Train|Nick Train|investor
icahn|921669|Icahn Enterprises|Carl Icahn|activist
elliott|1791786|Elliott Management|Paul Singer|activist
thirdpoint|1040273|Third Point|Dan Loeb|activist
trian|1345471|Trian Partners|Nelson Peltz|activist
tci|1647251|TCI Fund Management|Chris Hohn|activist
valueact|1418814|ValueAct Capital||activist
starboard|1517137|Starboard Value|Jeff Smith|activist
renaissance|1037389|Renaissance Technologies|Jim Simons|hedge
citadel|1423053|Citadel Advisors|Ken Griffin|hedge
point72|1603466|Point72|Steve Cohen|hedge
millennium|1273087|Millennium Management|Israel Englander|hedge
deshaw|1009207|D. E. Shaw|David E. Shaw|hedge
twosigma|1179392|Two Sigma||hedge
aqr|1167557|AQR Capital|Cliff Asness|hedge
tudor|923093|Tudor Investment|Paul Tudor Jones|hedge
tiger|1167483|Tiger Global|Chase Coleman|hedge
viking|1103804|Viking Global|Andreas Halvorsen|hedge
coatue|1135730|Coatue Management|Philippe Laffont|hedge
lonepine|1061165|Lone Pine Capital|Stephen Mandel|hedge
altimeter|1541617|Altimeter Capital|Brad Gerstner|hedge
d1|1747057|D1 Capital Partners|Dan Sundheim|hedge
glenview|1138995|Glenview Capital|Larry Robbins|hedge
farallon|909661|Farallon Capital||hedge
marshallwace|1318757|Marshall Wace||hedge
balyasny|1218710|Balyasny||hedge
whalerock|1387322|Whale Rock Capital||hedge
norges|1374170|Norges Bank (Norway wealth fund)|Nicolai Tangen|state
pif|1767640|Public Investment Fund (Saudi Arabia)|Yasir Al-Rumayyan|state
temasek|1021944|Temasek (Singapore)||state
snb|1582202|Swiss National Bank||state
cppib|1283718|CPP Investments (Canada)||state
otpp|937567|Ontario Teachers' Pension Plan||state
nps|1608046|National Pension Service (Korea)||state
calpers|919079|CalPERS||state
nyscrf|810265|New York State Common Retirement Fund||state
harvard|1082621|Harvard Management Company||state
gates|1166559|Gates Foundation Trust|Bill Gates|state
blackrock|2012383|BlackRock|Larry Fink|manager
vanguard|2100119,2100121>102909|Vanguard||manager
statestreet|93751|State Street||manager
fidelity|315066|Fidelity (FMR)|Abigail Johnson|manager
capital|1422849|Capital World Investors||manager
geode|1214717|Geode Capital||manager
troweprice|80255|T. Rowe Price||manager
invesco|914208|Invesco||manager
dodgecox|200217|Dodge & Cox||manager
bailliegifford|1088875|Baillie Gifford||manager
firsteagle|1325447|First Eagle||manager
jpmorgan|19617|JPMorgan Chase|Jamie Dimon|manager
goldman|886982|Goldman Sachs|David Solomon|manager
morganstanley|895421|Morgan Stanley||manager
nvidia|1045810|NVIDIA|Jensen Huang|company
alphabet|1652044|Alphabet|Sundar Pichai|company
""".strip().splitlines()]
# index funds, banks and quants hold nearly everything: they say little about what is being picked
PICKERS = ("investor", "activist", "hedge")
QUANTS = {"bridgewater", "renaissance", "citadel", "point72", "millennium", "deshaw", "twosigma", "aqr", "tudor",
          "marshallwace", "balyasny", "fisher"}
QUARTERS = 4
UA = "DipGod research dipgod@example.com"
DIR = os.path.join(RAW, "sec")


_LOCK, _TURN = threading.Lock(), {"next": 0.0, "pauses": 0}


def _get(url, timeout=90):
    """The SEC allows ten requests a second and shuts out an address that goes over for about ten
    minutes. All threads share four a second; when shut out they all wait, twelve minutes at most."""
    failed = 0
    while True:
        with _LOCK:
            wait = _TURN["next"] - time.monotonic()
            _TURN["next"] = max(_TURN["next"], time.monotonic()) + .25
        if wait > 0:
            time.sleep(wait)
        try:
            return http_get(url, tries=1, timeout=timeout, ua=UA)
        except RuntimeError as e:
            if " 429" in str(e):
                with _LOCK:
                    now = time.monotonic()
                    if _TURN["next"] < now + 30:          # not already paused by another thread
                        if _TURN["pauses"] >= 12:
                            raise
                        _TURN["pauses"] += 1
                        _TURN["next"] = now + 60
                        print(f"  SEC: too many requests, waiting a minute ({_TURN['pauses']}/12)", flush=True)
                continue
            failed += 1
            if failed >= 3 or " 404" in str(e):
                raise
            time.sleep(2 * failed)


def parse(text):
    """One filing's full text -> its totals and its stock positions, one row per security."""
    def tag(name, s):
        m = re.search(rf"<(?:\w+:)?{name}[^>]*>(.*?)</(?:\w+:)?{name}>", s, re.S)
        return html.unescape(m.group(1)).strip() if m else ""

    def num(s):
        try:
            return float(s.replace(",", ""))
        except ValueError:
            return 0.0
    rows, seen = {}, 0.0
    for r in re.findall(r"<(?:\w+:)?infoTable[^>]*>(.*?)</(?:\w+:)?infoTable>", text, re.S):
        val, sh = num(tag("value", r)), num(tag("sshPrnamt", r))
        seen += val
        # puts and calls are filed at the notional value of the underlying shares, so they are not
        # holdings: counted in, a put reads as a long position and Citadel looks five times its size
        if tag("putCall", r) or not val:
            continue
        e = rows.setdefault(tag("cusip", r).upper(), [tag("nameOfIssuer", r), 0.0, 0.0])
        e[1] += val
        e[2] += sh
    head = text[:60000]
    return {"declared": num(tag("tableValueTotal", head)), "seen": seen, "amend": tag("amendmentType", head),
            "rows": [[k, *v] for k, v in rows.items()]}


def filings(sub):
    """The last quarters' filings, newest quarter first: [(report date, [accession, ...])],
    original before its amendments."""
    r, out = sub["filings"]["recent"], {}
    for i, form in enumerate(r["form"]):
        if form in ("13F-HR", "13F-HR/A"):
            out.setdefault(r["reportDate"][i], []).append((form != "13F-HR", r["filingDate"][i], r["accessionNumber"][i]))
    return [(d, [a for _, _, a in sorted(out[d])[:4]]) for d in sorted(out, reverse=True)[:QUARTERS + 2]]


def cached(acc):
    return os.path.join(DIR, f"13f_{acc.replace('-', '')}.json")


def fetch_one(cik, refresh, max_age):
    p = os.path.join(DIR, f"sub_{int(cik):010d}.json")
    if refresh or not is_fresh(p, max_age):
        data = _get(f"https://data.sec.gov/submissions/CIK{int(cik):010d}.json")
        json.loads(data)
        with open(p, "wb") as f:
            f.write(data)
    with open(p, encoding="utf-8") as f:
        sub = json.load(f)
    for _, accs in filings(sub):
        for acc in accs:
            if not os.path.exists(cached(acc)):
                raw = _get(f"https://www.sec.gov/Archives/edgar/data/{int(cik)}/{acc}.txt", 180)
                save_json(cached(acc), parse(raw.decode("utf-8", "ignore")))


def fetch_cusips():
    """cusip -> [ticker, name], from the SEC's fails-to-deliver files. Seven months of them, because a
    company that changes its CUSIP is still under the old one in last quarter's filings."""
    y, m, got = dt.date.today().year, dt.date.today().month, {}
    for back in range(8):
        k = f"{y + (m - 1 - back) // 12}{(m - 1 - back) % 12 + 1:02d}a"
        p = os.path.join(DIR, f"ftd_{k}.json")
        if not os.path.exists(p):
            try:
                raw = zipfile.ZipFile(io.BytesIO(_get(f"https://www.sec.gov/files/data/fails-deliver-data/cnsfails{k}.zip")))
                rows = [r.split("|") for r in raw.read(raw.namelist()[0]).decode("latin1").splitlines()[1:]]
                save_json(p, {r[1]: [r[2], r[4].strip()] for r in rows if len(r) > 4 and r[2]})
            except Exception as e:  # noqa: BLE001
                if back > 1:                     # the newest months are not out yet
                    print(f"  cusip list {k}: {str(e)[:80]}")
                continue
        with open(p, encoding="utf-8") as f:
            for c, v in json.load(f).items():
                got.setdefault(c, v)
    # a retired CUSIP is listed as "XOMXXXX"; bonds and share classes it lacks take the company's ticker
    got = {c: [re.sub(r"X{3,}$", "", t), n] for c, (t, n) in got.items() if len(re.sub(r"X{3,}$", "", t))}
    if got:
        save_json(os.path.join(DIR, "cusips.json"), got)


def fetch(refresh, max_age):
    """All filers. A filing never changes once filed, so each is downloaded and parsed once."""
    os.makedirs(DIR, exist_ok=True)
    fetch_cusips()

    def one(cik):
        try:
            fetch_one(cik, refresh, max_age)
        except Exception as e:  # noqa: BLE001
            print(f"  13F {cik}: {str(e)[:120]}")
    with ThreadPoolExecutor(4) as ex:
        list(ex.map(one, [c for r in FILERS for c in re.split("[,>]", r[1])]))


def quarters(ciks):
    """The last QUARTERS of one filer, newest first: [(report date, {cusip: [name, value, shares]})]."""
    out = {}
    for part in ciks.split(">"):
        for d, q in _parts(part):
            # in the quarter of the handover both file: the fuller list is the portfolio
            if d not in out or sum(e[1] for e in q.values()) > sum(e[1] for e in out[d].values()):
                out[d] = q
    return [(d, out[d]) for d in sorted(out, reverse=True)][:QUARTERS]


def _parts(ciks):
    """Some filers publish only the total and add the list a year later (Norges Bank does so for
    March and September): a quarter whose list covers under half its declared total is left out."""
    merged = {}
    for cik in ciks.split(","):
        p = os.path.join(DIR, f"sub_{int(cik):010d}.json")
        if not os.path.exists(p):
            continue
        with open(p, encoding="utf-8") as f:
            sub = json.load(f)
        for date, accs in filings(sub):
            rows, seen, declared = {}, 0.0, 0.0
            for acc in accs:
                if not os.path.exists(cached(acc)):
                    continue
                with open(cached(acc), encoding="utf-8") as f:
                    j = json.load(f)
                if j["amend"].upper().startswith("RESTATEMENT") and j["seen"]:
                    rows, seen, declared = {}, 0.0, 0.0
                seen += j["seen"]
                declared = max(declared, j["declared"])
                for cusip, name, val, sh in j["rows"]:
                    e = rows.setdefault(cusip, [name, 0.0, 0.0])
                    e[1] += val
                    e[2] += sh
            if not rows or seen < declared * .5:
                continue
            if statistics.median(e[1] / e[2] for e in rows.values() if e[2]) < .3:   # filed in thousands of dollars
                for e in rows.values():
                    e[1] *= 1000
            q = merged.setdefault(date, [0, {}])
            q[0] += 1
            for cusip, e in rows.items():
                m = q[1].setdefault(cusip, [e[0], 0.0, 0.0])
                m[1] += e[1]
                m[2] += e[2]
    n = len(ciks.split(","))
    return [(d, merged[d][1]) for d in sorted(merged, reverse=True) if merged[d][0] == n]


# ------------------------------------------------------------------ what the page shows
GICS = {"Technology": "Information Technology", "Finance": "Financials", "Basic Materials": "Materials",
        "Telecommunications": "Communication Services", "Industrials": "Industrials", "Health Care": "Health Care",
        "Energy": "Energy", "Utilities": "Utilities", "Real Estate": "Real Estate", "Consumer Staples": "Consumer Staples",
        "Consumer Discretionary": "Consumer Discretionary"}
QLABEL = lambda d: f"{d[:4]}Q{(int(d[5:7]) - 1) // 3 + 1}"  # noqa: E731


def tidy(s):
    """A filing's shouted name in normal case."""
    s = re.sub(r"\s+", " ", s).strip()
    if s.upper() != s:
        return s
    keep = {"ETF", "ADR", "PLC", "LP", "LLC", "REIT", "USA", "US", "NV", "SA", "AG", "II", "III", "S&P", "SPDR", "ADS", "AI", "KKR", "TR"}
    return " ".join(w if w in keep else w.capitalize() for w in s.split())


def grouping(cusips):
    """cusip -> company. One company is the first six characters, whatever the share class; a fund
    family shares them too, so there each fund stands alone. A new CUSIP keeps the ticker."""
    funds, by_t = {}, {}
    for c, (t, _) in cusips.items():
        funds.setdefault(c[:6], set()).add(t)
    for c, (t, _) in sorted(cusips.items()):
        if len(funds[c[:6]]) <= 6:
            by_t.setdefault(t, c[:6])

    def key(c):
        t = (cusips.get(c) or ("",))[0]
        return c if len(funds.get(c[:6], ())) > 6 else by_t.get(t, c[:6])
    return key


def companies(q, key):
    """company -> [name, value, its largest security]"""
    out = {}
    for c, (name, val, _) in q.items():
        e = out.setdefault(key(c), [name, 0.0, c, 0.0])
        e[1] += val
        if val > e[3]:
            e[0], e[2], e[3] = name, c, val
    return out


def split_factors(pairs):
    """cusip -> new shares per old one, seen as the same multiple in most filers' share counts."""
    ratios, out = {}, {}
    for now, before in pairs:
        for c in now.keys() & before.keys():
            if now[c][2] and before[c][2]:
                ratios.setdefault(c, []).append(now[c][2] / before[c][2])
    for c, r in ratios.items():
        m = statistics.median(r)
        for k in ([m] if m >= 1.4 else [1 / m] if m <= .7 else []):
            whole = round(k * 2) / 2
            if len(r) >= 8 and sum(abs((x if m > 1 else 1 / x) / whole - 1) < .04 for x in r) >= len(r) * .5:
                out[c] = whole if m > 1 else 1 / whole
    return out


def traded(now, before, key, cusips, splits):
    """company -> dollars bought or sold, at the quarter-end price: the change in value would mix in
    the price move and show a trimmed winner as a purchase."""
    tick = lambda c: (cusips.get(c) or ("",))[0]  # noqa: E731
    renamed = {tick(c): c for c in now if c not in before and tick(c)}
    old = {}
    for c, v in before.items():
        n = c if c in now else renamed.get(tick(c), c)
        e = old.setdefault(n, [v[0], 0.0, 0.0])
        e[1] += v[1]
        e[2] += v[2]
    out = {}
    for c in now.keys() | old.keys():
        _, val, sh = now.get(c, (0, 0, 0))
        _, pval, psh = old.get(c, (0, 0, 0))
        psh *= splits.get(c, 1)
        px = val / sh if sh else pval / psh if psh else 0
        if sh != psh:
            out[key(c)] = out.get(key(c), 0.0) + (sh - psh) * px
    return out


def build(stocks, gics):
    """(page data, ticker -> who holds it). `stocks` are the site's rows, `gics` ticker -> sector."""
    site = {s["t"]: s for s in stocks}
    p = os.path.join(DIR, "cusips.json")
    cusips = json.load(open(p, encoding="utf-8")) if os.path.exists(p) else {}
    key = grouping(cusips)
    swap = {"GOOG": "GOOGL", "BRK.A": "BRK-B", "BRK-A": "BRK-B", "FOX": "FOXA", "NWS": "NWSA"}     # one name per company

    family = {}
    for c, (t, _) in cusips.items():
        family.setdefault(c[:6], set()).add(t)

    def tick(c):
        kin = family.get(c[:6], ())
        t = cusips[c][0] if c in cusips else min(kin, key=lambda t: (len(t), t)) if 0 < len(kin) <= 6 else ""
        t = re.sub(r"[./]", "-", t)
        if t not in site and re.fullmatch(r"[A-Z]+[AB]", t) and f"{t[:-1]}-{t[-1]}" in site:
            t = f"{t[:-1]}-{t[-1]}"              # BRKB in the SEC's list
        return swap.get(t, t)

    def named(name, c):
        t = tick(c)
        n = site[t]["n"] if t in site else tidy(name if key(c) != c else (cusips.get(c) or ("", name))[1])
        return {"name": re.sub(r"( -)? (Common (Stock|Shares?)|Ordinary Shares?|Class [A-C]\b).*$", "", n), "ticker": t}

    def sector(t):
        return gics.get(t) or GICS.get((site.get(t) or {}).get("s"), "Other")

    filers, held, flow = [], {}, {}
    every = {r[0]: quarters(r[1]) for r in FILERS}
    newest = max((q[0][0] for q in every.values() if q), default="")
    splits = split_factors([(q[0][1], q[1][1]) for q in every.values() if len(q) > 1 and q[0][0] == newest])
    for fid, _, name, person, kind in FILERS:
        qs = every[fid]
        if not qs:
            continue
        cur, prev = qs[0][1], qs[1][1] if len(qs) > 1 else {}
        now, before = companies(cur, key), companies(prev, key)
        total = sum(e[1] for e in now.values())
        ranked = sorted(now.items(), key=lambda kv: -kv[1][1])
        # without the earlier filing every position would look newly opened
        moves = traded(cur, prev, key, cusips, splits if qs[0][0] == newest else {}) if prev else {}
        floor = total * 1e-4
        ch = []
        for k, d in moves.items():
            if abs(d) < floor:
                continue
            act = "new" if k not in before else "exit" if k not in now else "add" if d > 0 else "trim"
            e = now.get(k) or before[k]
            ch.append([named(e[0], e[2]), act, d])
        ch.sort(key=lambda c: -abs(c[2]))
        secs = {}
        for _, v, c, _ in now.values():
            s = sector(tick(c))
            secs[s] = secs.get(s, 0) + v
        i = len(filers)
        filers.append({
            "id": fid, "name": name, "person": person, "kind": kind, "img": os.path.exists(os.path.join(SITE_DATA, "..", "assets", "filers", f"{fid}.webp")), "quarter": QLABEL(qs[0][0]), "value": round(total), "count": len(now),
            "top": [{**named(n, c), "value": round(v), "weight": round(v / total * 100, 1)} for _, (n, v, c, _) in ranked[:20]],
            "changes": [{**n, "action": a, "dval": round(d / 1e6, 1)} for n, a, d in ch[:16]],
            "sectors": [{"name": k, "pct": round(v / total * 100, 1)} for k, v in sorted(secs.items(), key=lambda kv: -kv[1])[:8]],
            "trend": [{"q": QLABEL(d), "v": round(sum(e[1] for e in q.values()) / 1e9, 2)} for d, q in reversed(qs)],
        })
        for k, (_, v, c, _) in now.items():
            t = tick(c)
            if t in site:
                held.setdefault(t, []).append([i, round(v / 1e6, 1), round(v / total * 100, 2), round(moves.get(k, 0) / 1e6, 1)])
        if kind in PICKERS and fid not in QUANTS:
            for n, a, d in ch:
                t = n["ticker"]
                if t in site:
                    e = flow.setdefault(t, {"b": [], "s": []})
                    e["b" if d > 0 else "s"].append(i)
    newest = QLABEL(newest) if newest else ""
    fresh = {i for i, f in enumerate(filers) if f["quarter"] == newest}

    def crowd(k):
        rows = [(t, [i for i in e[k] if i in fresh], [i for i in e["s" if k == "b" else "b"] if i in fresh]) for t, e in flow.items()]
        rows.sort(key=lambda r: (len(r[2]) - len(r[1]), -len(r[1]), -(site[r[0]].get("cap") or 0)))
        # picked by buyers less sellers, listed by the count the page shows
        top = sorted((r for r in rows[:10] if len(r[1]) > 1), key=lambda r: -len(r[1]))
        return [{"t": t, "n": site[t]["n"], "by": by, "other": len(o)} for t, by, o in top]
    pick = {i for i, f in enumerate(filers) if f["kind"] in PICKERS and f["id"] not in QUANTS and i in fresh}
    most = sorted(((t, [h[0] for h in rows if h[0] in pick]) for t, rows in held.items()), key=lambda r: (-len(r[1]), -(site[r[0]].get("cap") or 0)))
    # a stock's own page lists the people first, then the largest institutions
    for t, rows in held.items():
        rows.sort(key=lambda h: (filers[h[0]]["kind"] == "manager" or filers[h[0]]["id"] in QUANTS, -h[2]))
        held[t] = rows[:12]
    return ({"quarter": newest, "filers": filers, "bought": crowd("b"), "sold": crowd("s"),
             "most": [{"t": t, "n": site[t]["n"], "by": by} for t, by in most[:25] if len(by) > 1]}, held)
