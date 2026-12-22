"""Static, crawlable pages plus sitemap.xml and robots.txt.

The workspace is one HTML file with hash routes (#/screener?s=AAPL). Search
engines drop everything after '#', so to them the site had two pages. This
writes one real page per indicator and per S&P 500 / Nasdaq 100 stock, two hub
pages that link to them, and a sitemap listing exactly what was written.

Only index members get a page for now: ~3,000 near-identical pages on a new
domain risk being treated as thin content. Widen PAGE_GROUPS once these are
indexed.

The signal rules mirror scrRules / scrGatePass / backtest in site/assets/app.js,
including its rounding, so a page and the workspace show the same dates.

Usage: SITE_URL=https://example.com python3 pipeline/build_pages.py
Everything written here is generated (git-ignored) and rebuilt on every run.
"""
import bisect
import html
import json
import math
import os
import shutil
import statistics
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pxstore  # noqa: E402
from backtest_signals import rsi_w, sma  # noqa: E402
from common import ROOT, SITE_DATA  # noqa: E402

SITE = os.path.join(ROOT, "site")
# In CI the default follows the repository, so renaming it needs no edit here.
_OWNER, _REPO = (os.environ.get("GITHUB_REPOSITORY") or "Cheng-liuliu/SignalRegime").split("/")
SITE_URL = (os.environ.get("SITE_URL") or f"https://{_OWNER.lower()}.github.io/{_REPO}").rstrip("/")
SITE_NAME = os.environ.get("SITE_NAME") or "SignalRegime"
PAGE_GROUPS = {"sp500", "ndx"}
WARMUP = 210
UNITS = {"%": "%", "点": " pts", "指数": "", "倍": "×", "家": " companies", "张": " contracts",
         "天": " days", "千人": "k people", "人": " people", "千套": "k units",
         "十亿美元": " bn USD", "美元": " USD", "万亿美元": " tn USD", "σ": " σ",
         "万枚": " ×10k BTC", "枚": " BTC", "": ""}
FREQ = {"日": "Daily", "周": "Weekly", "月": "Monthly", "季": "Quarterly"}

esc = html.escape


def load(name):
    with open(os.path.join(SITE_DATA, f"{name}.json"), encoding="utf-8") as f:
        return json.load(f)


def english_copy():
    """English names and texts live in the browser's i18n files; let node read them."""
    js = """
      global.window = global; const fs = require("fs"), vm = require("vm");
      const app = fs.readFileSync("site/app.html", "utf8");
      for (const m of app.matchAll(/src="(assets\\/i18n[^"?]*)/g))
        vm.runInThisContext(fs.readFileSync("site/" + m[1], "utf8"));
      process.stdout.write(JSON.stringify({
        cats: Object.fromEntries(Object.entries(I18N.cats.en).map(([k, v]) => [k, v[0]])),
        names: I18N_NAMES.en, long: I18N_LONG.en, deep: I18N_DEEP.en || {} }));"""
    r = subprocess.run(["node", "-e", js], capture_output=True, text=True, cwd=ROOT)
    if r.returncode:
        sys.exit("build_pages: node could not read the i18n files\n" + r.stderr[:400])
    return json.loads(r.stdout)


# ------------------------------------------------------------------ signals
def r1(x):
    """JavaScript's Math.round(x * 10) / 10 (Python rounds halves to even)."""
    return math.floor(x * 10 + 0.5) / 10


def rules_for(params, ticker):
    rec = params["stocks"].get(ticker)
    preset = params["preset_names"][rec[0]] if rec else params["defaults"]["preset"]
    p = params["presets"][preset]
    return dict(p["buy"], **p["sell"]), (rec[1] if rec else p.get("cooldown") or 10)


def signals(c, p, cool):
    """Indices of buy and sell triggers over one stock's closes."""
    ma5, ma20, ma200 = sma(c, 5), sma(c, 20), sma(c, 200)
    rsi = [None if x is None else r1(x) for x in rsi_w(c)]
    raw, seen, rsi_p = rsi_w(c), [], [None] * len(c)
    for i, x in enumerate(raw):
        if x is not None:
            k = bisect.bisect_left(seen, x)
            seen.insert(k, x)
            rsi_p[i] = r1(k / (len(seen) - 1) * 100) if len(seen) > 1 else 50
    out = {"buy": [], "sell": []}
    last = {"buy": -99, "sell": -99}
    for i in range(WARMUP, len(c)):
        win = c[max(0, i - 251):i + 1]
        hi, lo = max(win), min(win)
        dd = (c[i] / hi - 1) * 100
        pos = (c[i] - lo) / (hi - lo) * 100 if hi > lo else 50
        d5 = (c[i] / ma5[i] - 1) * 100
        d20 = (c[i] / ma20[i] - 1) * 100
        d200 = (c[i] / ma200[i] - 1) * 100
        off_low = (c[i] / min(c[max(0, i - 19):i + 1]) - 1) * 100
        buy = (c[i] > c[i - 1] and d5 >= p["d5"] and off_low >= p["lowRise"]
               and ((d20 <= p["d20"] and rsi[i] <= p["rsi"])
                    or (dd <= p["dd"] and pos <= p["pos"])))
        sell = (c[i] < c[i - 1] and d5 <= p["sellD5"]
                and ((rsi_p[i] >= p["rsiP"] and pos >= p["pos52"] and d200 >= p["d200"])
                     or (rsi[i] >= p["exRsi"] and dd >= p["exDD"])))
        for side, hit in (("buy", buy), ("sell", sell)):
            if hit and i - last[side] > cool:
                out[side].append(i)
                last[side] = i
    return out


def outcome(dates, c, hits, bench, bench_i, k):
    """Median return in excess of the S&P 500, k sessions after each trigger."""
    xs = []
    for h in hits:
        b = bench_i.get(dates[h])
        if h + k >= len(c) or b is None or b + k >= len(bench):
            continue
        v = (c[h + k] / c[h] - bench[b + k][1] / bench[b][1]) * 100
        if -90 <= v <= 300:
            xs.append(v)
    return (statistics.median(xs), sum(x > 0 for x in xs) / len(xs) * 100, len(xs)) if xs else None


# --------------------------------------------------------------------- html
def pct(v, d=1):
    return "—" if v is None else f"{v:+.{d}f}%"


def cls(v):
    return "" if not v else ' class="up"' if v > 0 else ' class="down"'


def page(path, title, desc, body, crumbs):
    """crumbs: [(label, path or None)]; path is relative to the site root."""
    url = f"{SITE_URL}/{path}"
    ld = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": f"{SITE_URL}/{p}"}
        for i, (n, p) in enumerate(crumbs)]}
    trail = " / ".join(f'<a href="../{p or "index.html"}">{esc(n)}</a>' for n, p in crumbs[:-1])
    doc = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)} | {esc(SITE_NAME)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{esc(url)}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="{esc(SITE_NAME)}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{esc(url)}">
<script>(function(){{try{{var p=localStorage.getItem("signalregime.theme")||"system";document.documentElement.dataset.theme=p==="dark"||(p==="system"&&matchMedia("(prefers-color-scheme: dark)").matches)?"dark":"light"}}catch(e){{}}}})();</script>
<link rel="stylesheet" href="../assets/styles.css">
<link rel="stylesheet" href="../assets/pages.css">
<script type="application/ld+json">{json.dumps(ld).replace("<", chr(92) + "u003c")}</script>
</head>
<body class="pg">
<header><a class="pg-brand" href="../index.html">{esc(SITE_NAME)}</a>
<nav><a href="../stocks/index.html">Stocks</a> <a href="../indicators/index.html">Indicators</a> <a href="../app.html">Workspace</a></nav></header>
<main>
<p class="pg-trail">{trail}</p>
{body}
</main>
<footer>For research and learning only. Not investment advice.</footer>
</body>
</html>
"""
    out = os.path.join(SITE, path)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w", encoding="utf-8") as f:
        f.write(doc)


def table(head, rows):
    h = "".join(f'<th scope="col">{x}</th>' for x in head)
    b = "".join('<tr><th scope="row">' + r[0] + "</th>" + "".join(f"<td>{x}</td>" for x in r[1:]) + "</tr>"
                for r in rows)
    return f'<div class="pg-scroll"><table><thead><tr>{h}</tr></thead><tbody>{b}</tbody></table></div>'


def facts(rows):
    return "<dl>" + "".join(f"<div><dt>{k}</dt><dd>{v}</dd></div>" for k, v in rows) + "</dl>"


def chart(dates, c, hits, name):
    start = max(0, len(c) - 252)
    ys = c[start:]
    lo, hi = min(ys), max(ys)
    span = (hi - lo) or 1

    def xy(i):
        return (i - start) / max(1, len(ys) - 1) * 700, 14 + (hi - c[i]) / span * 192
    line = " ".join("%.1f,%.1f" % xy(i) for i in range(start, len(c)))
    marks = ""
    for side, d, dy in (("buy", "l-5,9h10z", 6), ("sell", "l-5,-9h10z", -6)):
        for i in hits[side]:
            if i >= start:
                x, y = xy(i)
                marks += f'<path class="{side}" d="M{x:.1f},{y + dy:.1f}{d}"><title>{side} {dates[i]}</title></path>'
    return (f'<figure><svg viewBox="-6 0 712 220" role="img" aria-label="{esc(name)} close, last 12 months">'
            f'<polyline points="{line}"/>{marks}</svg>'
            f"<figcaption>Daily close, {dates[start]} to {dates[-1]}. Range {lo:,.2f} to {hi:,.2f}. "
            "▲ buy condition, ▼ sell condition.</figcaption></figure>")


def stock_page(s, dates, c, hits, bench, bench_i, regime):
    t, name = s["t"], s["n"]
    above = (s["d200"] or 0) > 0
    trend = ("above" if above else "below") + " its 200-day average"
    recent = [(dates[hits[k][-1]], k) for k in ("buy", "sell") if hits[k]]
    last = max(recent) if recent else None
    last_txt = f"The latest {last[1]} condition was met on {last[0]}." if last else "No condition was met in the sample."
    path = f"stocks/{t}.html"
    desc = (f"{t} closed at {s['px']:,.2f} on {dates[-1]}, {abs(s['d200'] or 0):.1f}% {trend}. "
            f"RSI {s['rsi']:.0f}. {last_txt}")
    rows = []
    for k in ("buy", "sell"):
        a, b = (outcome(dates, c, hits[k], bench, bench_i, n) for n in (20, 60))

        def cell(o):
            return "—" if not o else f"{pct(o[0])} <small>{math.floor(o[1] + 0.5)}% positive, n={o[2]}</small>"
        rows.append([k.capitalize(), str(len(hits[k])), dates[hits[k][-1]] if hits[k] else "—", cell(a), cell(b)])
    log = sorted([(i, k) for k in hits for i in hits[k]], reverse=True)[:10]
    log_rows = []
    for i, k in log:
        after = (c[i + 20] / c[i] - 1) * 100 if i + 20 < len(c) else None
        log_rows.append([dates[i], k.capitalize(), f"{c[i]:,.2f}",
                         f"<span{cls(after)}>{pct(after)}</span>" if after is not None else "pending"])
    body = f"""<h1>{esc(name)} ({esc(t)}): trend and signals</h1>
<p class="pg-lead">{esc(t)} closed at <b>{s['px']:,.2f}</b> on {dates[-1]}, {abs(s['d200'] or 0):.1f}% {trend}. {last_txt}</p>
{chart(dates, c, hits, name)}
<h2>Where {esc(t)} stands</h2>
{facts([("vs 20-day average", pct(s['d20'])), ("vs 200-day average", pct(s['d200'])),
        ("RSI(14)", f"{s['rsi']:.1f}"), ("From 52-week high", pct(s['dd52'])),
        ("52-week range position", f"{s['pos52']:.0f} / 100"),
        ("3-month return vs S&amp;P 500", pct(s['rs3m'])), ("Sector", esc(s['s'] or '—')),
        ("Market backdrop", regime)])}
<h2>What followed past signals</h2>
{table(["Condition", "Times", "Latest", "Median excess, 20 sessions", "Median excess, 60 sessions"], rows)}
<p>Excess is the stock's return minus the S&amp;P 500's. A condition needs both a price setup and a same-day turn. Rules were fitted on data up to October 2023, so earlier results are in-sample. Tested across all stocks, these conditions <b>did not beat random entry dates</b> after costs. Use them to describe price, not to decide a trade.</p>
<h2>Latest conditions</h2>
{table(["Date", "Condition", "Close", "Return after 20 sessions"], log_rows) if log_rows else "<p>None in the sample.</p>"}
<p><a href="../app.html#/screener?s={esc(t)}">Open {esc(t)} in the workspace</a> to edit the thresholds and replay the chart.</p>"""
    page(path, f"{t} stock signals: trend, RSI and past results", desc, body,
         [(SITE_NAME, ""), ("Stocks", "stocks/index.html"), (t, path)])
    return path, dates[-1]


def indicator_page(ind, copy, cat_name, base):
    i, name = ind["id"], copy["names"][ind["id"]]
    lt, unit = ind["latest"], UNITS[ind["unit"]]
    val = f"{lt['value']:,.{ind['dec']}f}{unit}"
    deep, long = copy["deep"].get(i) or {}, copy["long"][i]
    path = f"indicators/{i}.html"

    def delta(v):
        if v is None:
            return "—"
        if ind["chg"] == "pct":
            return pct(v, 2)
        return f"{v:+,.{ind['dec']}f}" + (" pp" if ind["unit"] == "%" else "")
    rank = f"{lt['pct_5y']:.0f} / 100" if lt.get("pct_5y") is not None else "—"
    parts = [("Definition", deep.get("def") or long["d"]), ("How it is built", deep.get("calc")),
             ("How to read it", deep.get("read") or long["r"]), ("Limits", deep.get("caveat"))]
    text = "".join(f"<h2>{h}</h2><p>{esc(x)}</p>" for h, x in parts if x)
    study = ""
    if base:
        rows = []
        for b in base["buckets"]:
            lo, hi = b["lo"], b["hi"]
            rng = f"below {hi:g}" if lo is None else f"above {lo:g}" if hi is None else f"{lo:g} to {hi:g}"
            here = (lo is None or lt["value"] >= lo) and (hi is None or lt["value"] < hi)
            cells = [f"{pct(b['fwd'][k]['med'])} <small>{b['fwd'][k]['win']:.0f}% up</small>" for k in ("3m", "6m", "12m")]
            rows.append([rng + (" <b>(now)</b>" if here else "")] + cells + [f"{b['n']:,}"])
        study = ("<h2>S&amp;P 500 after past readings</h2>"
                 + table(["Reading", "3 months, median", "6 months, median", "12 months, median", "Days"], rows)
                 + "<p>Daily windows overlap, so the number of independent cases is far smaller than the day count. "
                   "Past ranges do not predict the next one.</p>")
    body = f"""<h1>{esc(name)}</h1>
<p class="pg-lead"><b>{val}</b> on {lt['date']}. {FREQ[ind['freq']]} data from {esc(ind['source'])}.</p>
{facts([("1-month change", delta(lt.get('chg_1m'))), ("3-month change", delta(lt.get('chg_3m'))),
        ("1-year change", delta(lt.get('chg_1y'))), ("5-year percentile", rank),
        ("History", f"{ind['range'][0]} to {ind['range'][1]}"), ("Category", esc(cat_name))])}
{study}{text}
<p><a href="../app.html#/indicators?i={esc(i)}">Open the full chart</a> to change the range or compare with another series.</p>"""
    desc = f"{name}: {val} on {lt['date']}. {long['d']}"
    page(path, f"{name}: current level and history", desc[:297] + ("…" if len(desc) > 297 else ""), body,
         [(SITE_NAME, ""), ("Indicators", "indicators/index.html"), (name, path)])
    return path, lt["date"]


def main():
    cat, scr, params, research = (load(n) for n in ("catalog", "screener", "signal_params", "research"))
    copy = english_copy()
    for d in ("stocks", "indicators"):            # drop pages of names that left the index
        shutil.rmtree(os.path.join(SITE, d), ignore_errors=True)
    urls = []

    base = {b["id"]: b for b in research["base"]}
    cats = copy["cats"]
    for ind in cat["indicators"]:
        urls.append(indicator_page(ind, copy, cats[ind["cat"]], base.get(ind["id"])))
    groups = ""
    for c in cat["categories"]:
        items = "".join(f'<li><a href="{i["id"]}.html">{esc(copy["names"][i["id"]])}</a></li>'
                        for i in cat["indicators"] if i["cat"] == c["id"])
        groups += f"<h2>{esc(cats[c['id']])}</h2><ul>{items}</ul>"
    page("indicators/index.html", "Market indicators: macro, breadth, volatility and trend",
         f"{len(cat['indicators'])} market and macro indicators with current level, history, method and limits.",
         f"<h1>Market indicators</h1><p class=\"pg-lead\">{len(cat['indicators'])} series that describe the backdrop "
         f"for US stocks, each with its method and limits.</p>{groups}",
         [(SITE_NAME, ""), ("Indicators", "indicators/index.html")])

    bench = scr["bench"]
    bench_i = {b[0]: i for i, b in enumerate(bench)}
    score = cat["composite"]["score"]
    regime = (f'<a href="../app.html#/overview">Composite {score:.0f} / 100</a>, S&amp;P 500 '
              + ("above" if scr["market_up"] else "below") + " its 200-day average")
    done, skipped = [], []
    for s in sorted(scr["stocks"], key=lambda x: x["t"]):
        if not PAGE_GROUPS & set(s["g"]):
            continue
        rows = pxstore.read(os.path.join(SITE_DATA, "px", f"{s['t']}.js"))
        # screener.json is the snapshot of record: ignore closes fetched after it was built
        rows = [r for r in rows or [] if r[0] <= scr["as_of"]]
        # a split applied after the snapshot would put two price scales on one page
        if len(rows) <= WARMUP or s["d200"] is None or abs(rows[-1][1] / s["px"] - 1) > 0.01:
            skipped.append(s["t"])
            continue
        dates, c = [r[0] for r in rows], [r[1] for r in rows]
        p, cool = rules_for(params, s["t"])
        hits = signals(c, p, cool)
        urls.append(stock_page(s, dates, c, hits, bench, bench_i, regime))
        done.append((s, dates, hits))
    sectors = {}
    for s, dates, hits in done:
        sectors.setdefault(s["s"] or "Other", []).append(s)
    lists = "".join(f"<h2>{esc(k)}</h2><ul>" + "".join(
        f'<li><a href="{esc(s["t"])}.html">{esc(s["t"])}</a> <small>{esc(s["n"])}</small></li>' for s in v) + "</ul>"
        for k, v in sorted(sectors.items()))
    page("stocks/index.html", "Stock signals: S&P 500 and Nasdaq 100",
         f"Trend, RSI, buy and sell conditions and what followed them for {len(done)} US stocks.",
         f"<h1>Stock signals</h1><p class=\"pg-lead\">Trend, RSI and past buy and sell conditions for {len(done)} members "
         f"of the S&amp;P 500 and Nasdaq 100. {len(scr['stocks']):,} stocks are in the "
         f'<a href="../app.html#/screener">workspace</a>.</p>{lists}',
         [(SITE_NAME, ""), ("Stocks", "stocks/index.html")])

    day = scr["as_of"]
    urls = [("", day), ("app.html", day), ("stocks/index.html", day), ("indicators/index.html", day)] + urls
    xml = "".join(f"<url><loc>{esc(SITE_URL)}/{esc(p)}</loc><lastmod>{d}</lastmod></url>\n" for p, d in urls)
    with open(os.path.join(SITE, "sitemap.xml"), "w", encoding="utf-8") as f:
        f.write('<?xml version="1.0" encoding="UTF-8"?>\n'
                f'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{xml}</urlset>\n')
    with open(os.path.join(SITE, "robots.txt"), "w", encoding="utf-8") as f:
        f.write(f"User-agent: *\nAllow: /\n\nSitemap: {SITE_URL}/sitemap.xml\n")
    print(f"pages: {len(cat['indicators'])} indicators, {len(done)} stocks, sitemap {len(urls)} URLs -> {SITE_URL}")
    if skipped:
        print("  no page (short history or price out of sync with screener.json):", ", ".join(skipped))


if __name__ == "__main__":
    main()
