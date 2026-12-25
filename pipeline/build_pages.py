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
import html
import json
import math
import os
import re
import shutil
import statistics
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pxstore  # noqa: E402
import signal_log  # noqa: E402
import signal_rules as sr  # noqa: E402
import build_content  # noqa: E402
import site_shell  # noqa: E402
from common import ROOT, SITE_DATA  # noqa: E402

SITE = os.path.join(ROOT, "site")
SITE_URL = (os.environ.get("SITE_URL") or "https://dipgod.com").rstrip("/")
SITE_NAME = os.environ.get("SITE_NAME") or "DipGod"
PAGE_GROUPS = {"sp500", "ndx"}
UNITS = {"%": "%", "点": " pts", "指数": "", "倍": "×", "家": " companies", "张": " contracts",
         "天": " days", "千人": "k people", "人": " people", "千套": "k units",
         "十亿美元": " bn USD", "美元": " USD", "万亿美元": " tn USD", "σ": " σ",
         "万枚": " ×10k BTC", "枚": " BTC", "": ""}
FREQ = {"日": "Daily", "周": "Weekly", "月": "Monthly", "季": "Quarterly"}

esc = html.escape

HELP_DAY = "2026-12-25"       # last change to the FAQ and About pages


def load(name):
    with open(os.path.join(SITE_DATA, f"{name}.json"), encoding="utf-8") as f:
        return json.load(f)


def english_copy():
    """English names and texts live in the browser's i18n files; let node read them."""
    js = """
      global.window = global; const fs = require("fs"), vm = require("vm");
      const app = fs.readFileSync("site/app.html", "utf8");
      const packs = [...app.matchAll(/src="(assets\\/i18n[^"?]*)/g)].map(m => m[1])
        .concat(fs.readdirSync("site/assets").filter(f => /^i18n-(long|deep)-/.test(f)).sort().map(f => "assets/" + f));
      for (const f of new Set(packs)) vm.runInThisContext(fs.readFileSync("site/" + f, "utf8"));
      process.stdout.write(JSON.stringify({
        cats: Object.fromEntries(Object.entries(I18N.cats.en).map(([k, v]) => [k, v[0]])),
        names: I18N_NAMES.en, long: I18N_LONG.en, deep: I18N_DEEP.en || {} }));"""
    r = subprocess.run(["node", "-e", js], capture_output=True, text=True, cwd=ROOT)
    if r.returncode:
        sys.exit("build_pages: node could not read the i18n files\n" + r.stderr[:400])
    return json.loads(r.stdout)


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


ISO_DAY = re.compile(r'(?<![\w"/=-])\d{4}-\d\d-\d\d(?![\w"-])')


def page(path, title, desc, body, crumbs):
    """crumbs: [(label, path or None)]; path is relative to the site root."""
    desc, body = (ISO_DAY.sub(lambda m: build_content.day(m.group()), x) for x in (desc, body))   # Dec 23, 2026
    ld = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": f"{SITE_URL}/{p}"}
        for i, (n, p) in enumerate(crumbs)]}
    trail = " / ".join(f'<a href="../{p or "index.html"}">{esc(n)}</a>' for n, p in crumbs[:-1])
    data = f'<script type="application/ld+json">{json.dumps(ld).replace("<", chr(92) + "u003c")}</script>\n'
    main = f'<main id="main" class="pg" lang="en">\n<p class="pg-trail">{trail}</p>\n{body}\n</main>'
    doc = site_shell.document(path, title, desc, main, css=("content", "pages"), ld=data)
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
            f'<text class="mark" x="350" y="122" text-anchor="middle">DipGod.com</text><polyline points="{line}"/>{marks}</svg>'
            f"<figcaption>Daily close, {dates[start]} to {dates[-1]}. Range {lo:,.2f} to {hi:,.2f}. "
            "▲ buy signal, ▼ sell signal.</figcaption></figure>")


def logo(t):
    p = f"assets/logos/{t}.webp"
    return f'<img class="pg-logo" src="../{p}" alt="" width="32" height="32">' if os.path.exists(os.path.join(SITE, p)) else ""


def more(features, articles, links="", title=""):
    """Where to go next: other names on the same kind of page, the modules that go deeper, the article."""
    arts = [a for a in build_content.articles() if a["slug"] in articles]
    near = f"<h2>{title}</h2><ul class=\"pg-near\">{links}</ul>" if links else ""
    return f"{near}<h2>Keep going</h2>{build_content.feature_cards(features)}{build_content.article_cards(arts)}"


def stock_page(s, dates, c, hits, bench, bench_i, regime, peers):
    t, name = s["t"], s["n"]
    recent = [(dates[hits[k][-1]], k) for k in ("buy", "sell") if hits[k]]
    last = max(recent) if recent else None
    last_txt = f"The latest {last[1]} signal was on {last[0]}." if last else ""
    path = f"stocks/{t}.html"
    desc = (f"{t} closed at {s['px']:,.2f} on {dates[-1]}. {last_txt} "
            f"See every buy and sell signal and what followed.")
    rows = []
    for k in ("buy", "sell"):
        a, b = (outcome(dates, c, hits[k], bench, bench_i, n) for n in (20, 60))

        def cell(o):
            return "—" if not o else f"{pct(o[0])} <small>{math.floor(o[1] + 0.5)}% positive, n={o[2]}</small>"
        rows.append([k.capitalize(), str(len(hits[k])), dates[hits[k][-1]] if hits[k] else "—", cell(a), cell(b)])
    ts = sr.trades(dates, c, {b[0]: b[1] for b in bench}, hits["buy"], hits["sell"])
    results = facts([("Completed trades", str(len(ts))),
                     ("Made money", f"{sum(x[1] > 0 for x in ts)} of {len(ts)}"),
                     ("Average trade, after costs", pct(statistics.mean(x[1] for x in ts))),
                     ("Average vs S&amp;P 500", pct(statistics.mean(x[2] for x in ts)))]) if ts else ""
    log = sorted([(i, k) for k in ("buy", "sell") for i in hits[k]], reverse=True)[:10]
    log_rows = []
    for i, k in log:
        after = (c[i + 20] / c[i] - 1) * 100 if i + 20 < len(c) else None
        log_rows.append([dates[i], k.capitalize(), f"{c[i]:,.2f}",
                         f"<span{cls(after)}>{pct(after)}</span>" if after is not None else "pending"])
    body = f"""<h1>{logo(t)}{esc(name)} ({esc(t)}): buy and sell signals</h1>
<p class="pg-lead">{esc(t)} closed at <b>{s['px']:,.2f}</b> on {dates[-1]}. {last_txt}</p>
{chart(dates, c, hits, name)}
<h2>Where {esc(t)} stands</h2>
{facts([("1 month", pct(s['r1m'])), ("1 year", pct(s['r12m'])), ("From 52-week high", pct(s['dd52'])),
        ("52-week range position", f"{s['pos52']:.0f} / 100"),
        ("3-month return vs S&amp;P 500", pct(s['rs3m'])), ("Sector", esc(s['s'] or '—')),
        ("Market backdrop", regime)])}
<h2>What followed past signals</h2>
{table(["Signal", "Times", "Latest", "Median excess, 20 sessions", "Median excess, 60 sessions"], rows)}
{results}
<h2>Latest signals</h2>
{table(["Date", "Signal", "Close", "Return after 20 sessions"], log_rows) if log_rows else "<p>None in the sample.</p>"}
<p class="pg-cta"><a class="btn btn-primary btn-lg" href="../app.html#/screener?s={esc(t)}">Open the {esc(t)} chart</a></p>
{more(("mine", "patterns", "insiders", "holdings"), ("buy-the-dip", "insider-buying"),
      "".join(f'<li>{build_content.stock(p["t"], p["n"])}</li>' for p in peers), f"More {esc(s['s'])} stocks" if s["s"] else "More stocks")}"""
    page(path, f"{t} stock: buy and sell signals and past results", desc, body,
         [(SITE_NAME, ""), ("Stocks", "stocks/index.html"), (t, path)])
    return path, dates[-1]


GUIDES = {"vol": "what-is-the-vix", "sentiment": "what-is-the-vix", "rates": "inverted-yield-curve", "growth": "inverted-yield-curve",
          "credit": "inverted-yield-curve", "trend": "stock-market-correction", "breadth": "stock-market-correction",
          "inflation": "inverted-yield-curve", "liquidity": "buy-the-dip", "crypto": "crypto-fear-and-greed-index"}


def indicator_page(ind, copy, cat_name, base, near):
    i, name = ind["id"], copy["names"][ind["id"]]
    lt, unit = ind["latest"], UNITS[ind["unit"]]
    val = f"{lt['value']:,.{ind['dec']}f}{unit}"
    what = (copy["deep"].get(i) or {}).get("def") or copy["long"][i]["d"]
    path = f"indicators/{i}.html"

    def delta(v):
        if v is None:
            return "—"
        if ind["chg"] == "pct":
            return pct(v, 2)
        return f"{v:+,.{ind['dec']}f}" + (" pp" if ind["unit"] == "%" else "")
    rank = f"{lt['pct_5y']:.0f} / 100" if lt.get("pct_5y") is not None else "—"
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
                 + table(["Reading", "3 months, median", "6 months, median", "12 months, median", "Days"], rows))
    body = f"""<h1>{esc(name)}</h1>
<p class="pg-lead"><b>{val}</b> on {lt['date']}. {esc(what)}</p>
{facts([("1-month change", delta(lt.get('chg_1m'))), ("3-month change", delta(lt.get('chg_3m'))),
        ("1-year change", delta(lt.get('chg_1y'))), ("5-year percentile", rank),
        ("History", f"{ind['range'][0]} to {ind['range'][1]}"), ("Updated", FREQ[ind["freq"]]), ("Category", esc(cat_name))])}
{study}
<p class="pg-cta"><a class="btn btn-primary btn-lg" href="../app.html#/indicators?i={esc(i)}">Open the full chart</a></p>
{more(("crypto" if ind["cat"] == "crypto" else "indicators", "overview", "research"), (GUIDES[ind["cat"]],),
      "".join(f'<li><a href="{n["id"]}.html">{esc(copy["names"][n["id"]])}</a></li>' for n in near), f"More in {esc(cat_name)}")}"""
    desc = f"{name}: {val} on {lt['date']}. {copy['long'][i]['d']}"
    page(path, f"{name}: current level and history", desc[:297] + ("…" if len(desc) > 297 else ""), body,
         [(SITE_NAME, ""), ("Indicators", "indicators/index.html"), (name, path)])
    return path, lt["date"]


def main():
    cat, scr, research = (load(n) for n in ("catalog", "screener", "research"))
    copy = english_copy()
    for d in ("stocks", "indicators"):            # drop pages of names that left the index
        shutil.rmtree(os.path.join(SITE, d), ignore_errors=True)
    urls = []

    base = {b["id"]: b for b in research["base"]}
    cats = copy["cats"]
    for ind in cat["indicators"]:
        near = [x for x in cat["indicators"] if x["cat"] == ind["cat"] and x is not ind][:12]
        urls.append(indicator_page(ind, copy, cats[ind["cat"]], base.get(ind["id"]), near))
    groups = ""
    for c in cat["categories"]:
        items = "".join(f'<li><a href="{i["id"]}.html">{esc(copy["names"][i["id"]])}</a></li>'
                        for i in cat["indicators"] if i["cat"] == c["id"])
        groups += f"<h2>{esc(cats[c['id']])}</h2><ul>{items}</ul>"
    page("indicators/index.html", "Market indicators: macro, breadth, volatility and trend",
         f"{len(cat['indicators'])} market and macro indicators with current level and history.",
         f"<h1>Market indicators</h1><p class=\"pg-lead\">{len(cat['indicators'])} series that describe the backdrop "
         f"for stocks.</p>{groups}",
         [(SITE_NAME, ""), ("Indicators", "indicators/index.html")])

    bench = scr["bench"]
    bench_i = {b[0]: i for i, b in enumerate(bench)}
    score = cat["composite"]["score"]
    regime = (f'<a href="../app.html#/overview">Composite {score:.0f} / 100</a>')
    done, skipped, todo = [], [], []
    by_sector = {}
    for s in sorted(scr["stocks"], key=lambda x: x["t"]):
        if not PAGE_GROUPS & set(s["g"]):
            continue
        rows = pxstore.read(os.path.join(SITE_DATA, "px", f"{s['t']}.js"))
        # screener.json is the snapshot of record: ignore closes fetched after it was built
        rows = [r for r in rows or [] if r[0] <= scr["as_of"]]
        # a split applied after the snapshot would put two price scales on one page
        if len(rows) <= sr.WARMUP or s["d200"] is None or abs(rows[-1][1] / s["px"] - 1) > 0.01:
            skipped.append(s["t"])
            continue
        dates, c = [r[0] for r in rows], [r[1] for r in rows]
        hits = signal_log.signals(s["t"], dates, c)
        todo.append((s, dates, c, hits))
        by_sector.setdefault(s["s"], []).append(s)
        done.append((s, dates, hits))
    build_content.PAGES.update(s["t"] for s, *_ in todo)
    for s, dates, c, hits in todo:
        # the companies nearest in size, so that every page is linked from a few others
        ranked = sorted(by_sector[s["s"]], key=lambda x: -(x["cap"] or 0))
        k = next(i for i, x in enumerate(ranked) if x is s)
        lo = max(0, min(k - 4, len(ranked) - 9))
        urls.append(stock_page(s, dates, c, hits, bench, bench_i, regime, [x for x in ranked[lo:lo + 9] if x is not s]))
    sectors = {}
    for s, dates, hits in done:
        sectors.setdefault(s["s"] or "Other", []).append(s)
    lists = "".join(f"<h2>{esc(k)}</h2><ul>" + "".join(
        f'<li><a href="{esc(s["t"])}.html">{esc(s["t"])}</a> <small>{esc(s["n"])}</small></li>' for s in v) + "</ul>"
        for k, v in sorted(sectors.items()))
    page("stocks/index.html", "Stock signals: S&P 500 and Nasdaq 100",
         f"Buy and sell signals and what followed them for {len(done)} stocks.",
         f"<h1>Stock signals</h1><p class=\"pg-lead\">Past and present buy and sell signals for {len(done)} members "
         f"of the S&amp;P 500 and Nasdaq 100. {len(scr['stocks']):,} stocks are in the "
         f'<a href="../app.html#/screener">full list</a>.</p>{lists}',
         [(SITE_NAME, ""), ("Stocks", "stocks/index.html")])

    day = scr["as_of"]
    urls = [("", day), ("app.html", day), ("faq.html", HELP_DAY), ("about.html", HELP_DAY), ("stocks/index.html", day), ("indicators/index.html", day)] + build_content.build() + urls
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
