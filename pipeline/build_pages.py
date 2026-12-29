"""Static, crawlable pages plus sitemap.xml and robots.txt.

The workspace is one HTML file with hash routes (#/screener?s=AAPL). Search
engines drop everything after '#', so to them it is one page. This writes one
real page per indicator, a hub that links to them, the feature pages, articles
and tools, and a sitemap listing exactly what was written. Stocks have no pages
of their own: every link to a stock opens the workspace, and 404.html sends the
old /stocks/ addresses there.

Usage: SITE_URL=https://example.com python3 pipeline/build_pages.py
Everything written here is generated (git-ignored) and rebuilt on every run.
"""
import datetime as dt
import html
import json
import os
import re
import shutil
import statistics
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_content  # noqa: E402
import build_tools  # noqa: E402
import localize  # noqa: E402
import readings  # noqa: E402
import site_shell  # noqa: E402
from common import ROOT, SITE_DATA  # noqa: E402
from content.indicators import NAMES  # noqa: E402

SITE = os.path.join(ROOT, "site")
SITE_URL = (os.environ.get("SITE_URL") or "https://dipgod.com").rstrip("/")
SITE_NAME = os.environ.get("SITE_NAME") or "DipGod"
FREQ = {"日": "Daily", "周": "Weekly", "月": "Monthly", "季": "Quarterly"}

esc = html.escape

HELP_DAY = "2026-12-25"       # last change to the FAQ and About pages
TERMS_DAY = "2026-12-29"      # last change to the terms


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
        deep: I18N_DEEP.en }));"""
    r = subprocess.run(["node", "-e", js], capture_output=True, text=True, cwd=ROOT)
    if r.returncode:
        sys.exit("build_pages: node could not read the i18n files\n" + r.stderr[:400])
    return json.loads(r.stdout)


# --------------------------------------------------------------------- html
def pct(v, d=1):
    return "—" if v is None else f"{v:+.{d}f}%".replace("-", "−")


def cls(v):
    return "" if not v else ' class="up"' if v > 0 else ' class="down"'


ISO_DAY = re.compile(r'(?<![\w"/=-])\d{4}-\d\d-\d\d(?![\w"-])')


def page(path, title, desc, body, crumbs, faq=()):
    """faq: [(question, answer)], also given to search engines. crumbs: [(label, path or None)]; path is relative to the site root."""
    desc, body = (ISO_DAY.sub(lambda m: build_content.day(m.group()), x) for x in (desc, body))   # Dec 23, 2026
    ld = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": f"{SITE_URL}/{p}"}
        for i, (n, p) in enumerate(crumbs)]}
    trail = " / ".join(f'<a href="../{p or "index.html"}">{esc(n)}</a>' for n, p in crumbs[:-1])
    data = f'<script type="application/ld+json">{json.dumps(ld).replace("<", chr(92) + "u003c")}</script>\n'
    if faq:
        asked = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq]}
        data += f'<script type="application/ld+json">{json.dumps(asked, ensure_ascii=False).replace("<", chr(92) + "u003c")}</script>\n'
    main = f'<main id="main" class="pg" lang="en">\n<p class="pg-trail">{trail}</p>\n{body}\n</main>'
    doc = site_shell.document(path, title, desc, main, css=("content", "pages"), ld=data)
    out = os.path.join(SITE, path)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w", encoding="utf-8") as f:
        f.write(doc.replace("<script>Site.start();</script>", '<script src="../assets/content.js"></script>\n<script>Site.start();</script>'))


def table(head, rows):
    h = "".join(f'<th scope="col">{x}</th>' for x in head)
    b = "".join('<tr><th scope="row">' + r[0] + "</th>" + "".join(f"<td>{x}</td>" for x in r[1:]) + "</tr>"
                for r in rows)
    return f'<div class="pg-scroll"><table><thead><tr>{h}</tr></thead><tbody>{b}</tbody></table></div>'


def facts(rows):
    return "<dl>" + "".join(f"<div><dt>{k}</dt><dd>{v}</dd></div>" for k, v in rows) + "</dl>"


def more(features, articles, links="", title="", tools=()):
    """Where to go next: other names on the same kind of page, the modules that go deeper, the article."""
    arts = [a for a in build_content.articles() if a["slug"] in articles]
    near = f"<h2>{title}</h2><ul class=\"pg-near\">{links}</ul>" if links else ""
    return f"{near}<h2>Keep going</h2>{build_content.tool_cards(tools)}{build_content.feature_cards(features)}{build_content.article_cards(arts)}"


GUIDES = {"vol": "what-is-the-vix", "sentiment": "what-is-the-vix", "rates": "inverted-yield-curve", "growth": "inverted-yield-curve",
          "credit": "inverted-yield-curve", "trend": "stock-market-correction", "breadth": "stock-market-correction",
          "inflation": "inverted-yield-curve", "liquidity": "buy-the-dip", "crypto": "crypto-fear-and-greed-index"}


def shown(ind, v, sign=False):
    """A figure with its unit: 3.73%, $6,750B, 221,000."""
    unit = {"%": "%", "十亿美元": "B", "万亿美元": "T", "天": " days"}.get(ind["unit"], "")
    n, scale = f"{abs(v):,.{ind['dec']}f}", ""
    if ind["unit"] in ("千人", "千套"):              # published in thousands
        n, scale = f"{abs(v) * 1000:,.0f}", ""
    if ind["unit"] == "万枚":                        # published in ten thousands
        n = f"{abs(v) * 10000:,.0f}"
    lead = "−" if v < 0 and re.search("[1-9]", n) else "+" if sign and v > 0 else ""
    return lead + ("$" if ind["unit"].endswith("美元") else "") + n + scale + unit


def period(ind, d):
    x = dt.date.fromisoformat(d)
    return f"{x:%b %Y}" if ind["freq"] == "月" else f"Q{(x.month + 2) // 3} {x.year}" if ind["freq"] == "季" else build_content.day(d)


def said(ind, d):
    """The same date inside a sentence."""
    x = dt.date.fromisoformat(d)
    return (f"in {x:%B %Y}" if ind["freq"] == "月" else f"in the {('first', 'second', 'third', 'fourth')[(x.month - 1) // 3]} quarter of {x.year}"
            if ind["freq"] == "季" else f"on {x:%B} {x.day}, {x.year}")


def recent_table(ind, pts):
    """The last twelve readings: releases as they come, or month ends for daily and weekly series."""
    rows = readings.month_ends(pts) if ind["freq"] in "日周" else pts
    if len(rows) < 6:
        return ""
    unit = "pp" if ind["unit"] == "%" else ""
    out = []
    for k in range(len(rows) - 1, max(0, len(rows) - 13), -1):
        (d, v), before = rows[k], rows[k - 1][1]
        ch = (v / before - 1) * 100 if ind["chg"] == "pct" and before else v - before
        move = pct(ch) if ind["chg"] == "pct" else (shown({**ind, "unit": "" if unit else ind["unit"]}, ch, True) + (f" {unit}" if unit else ""))
        out.append([period(ind, d), shown(ind, v), move])
    return "<h2>Recent readings</h2>" + table(["Date", "Reading", "Change"], out)


def year_table(ind, pts, years=12):
    by = {}
    for d, v in readings.month_ends(pts) if ind["freq"] in "日周" else pts:
        by.setdefault(d[:4], []).append(v)
    if len(by) < 4 or ind["id"] in ("ad_line", "curve_inv"):
        return ""
    if ind["freq"] in "日周":            # only month ends are kept that far back, so no true high or low
        rows = [[y, shown(ind, statistics.mean(by[y])), shown(ind, by[y][-1])] for y in sorted(by, reverse=True)[:years]]
        return "<h2>By year</h2>" + table(["Year", "Average", "Last reading"], rows)
    rows = [[y, shown(ind, statistics.mean(by[y])), shown(ind, max(by[y])), shown(ind, min(by[y]))] for y in sorted(by, reverse=True)[:years]]
    return "<h2>By year</h2>" + table(["Year", "Average", "High", "Low"], rows)


def study_table(ind, after):
    if not after:
        return ""
    cells = lambda c: [f"{pct(x[0])} <small>{x[1]}% up</small>" if x else "—" for x in c]  # noqa: E731
    v, rows = ind["latest"]["value"], []
    for lo, hi, c in after["rows"]:
        here = (lo is None or v >= lo) and (hi is None or v < hi)
        rng = f"below {shown(ind, hi)}" if lo is None else f"above {shown(ind, lo)}" if hi is None else f"{shown(ind, lo)} to {shown(ind, hi)}"
        rows.append([rng + (" <b>(now)</b>" if here else "")] + cells(c))
    market = "Bitcoin" if ind["cat"] == "crypto" else "the S&amp;P 500"
    return (f"<h2>What {market} did after similar readings</h2>"
            + table(["Reading", "3 months, median", "6 months, median", "12 months, median"], rows + [["Any month"] + cells(after["any"])]))


OFTEN = {"日": "Every trading day.", "周": "Once a week.", "月": "Once a month.", "季": "Once a quarter."}


def questions(ind, noun, deep, rec):
    lt, (low, high) = ind["latest"], rec
    was, start = noun[0].upper() + noun[1:], ind["range"][0][:4]
    out = [(f"What is {noun} now?", f"{was} was {shown(ind, lt['value'])} {said(ind, lt['date'])}."),
           (f"What is the highest and lowest level of {noun}?",
            f"Since {start}, the highest was {shown(ind, high[1])} {said(ind, high[0])} and the lowest was {shown(ind, low[1])} {said(ind, low[0])}.")]
    if not re.search(r"[Tt]his site|we ", deep["calc"]):
        out.append((f"How is {noun} measured?", deep["calc"]))
    # GDPNow is revised after every release although it describes a quarter
    return out + [("How often is it updated?", "Several times a month, as new data comes out." if ind["id"] == "gdpnow" else OFTEN["日"] if ind["cat"] == "crypto" and ind["freq"] == "日" else OFTEN[ind["freq"]])]


def indicator_page(ind, copy, cat_name, near):
    i, lt = ind["id"], ind["latest"]
    head, noun = NAMES[i]
    deep, series = copy["deep"][i], load(f"series/{i}")
    pts, (low, high), path = series["points"], series["rec"], f"indicators/{i}.html"
    val, flat = shown(ind, lt["value"]), ind["chg"] != "pct"

    def delta(v):
        return "—" if v is None else shown({**ind, "unit": "" if ind["unit"] == "%" else ind["unit"]}, v, True) + (" pp" if ind["unit"] == "%" else "") if flat else pct(v, 1)
    zones = [(level, 1e15, "hot") if up else (-1e15, level, "cold") for level, _, up in readings.zones(i, pts)]
    years = year_table(ind, pts)
    faq = questions(ind, noun, deep, series["rec"])
    body = f"""<h1>{esc(head)}</h1>
<p class="pg-lead"><b>{val}</b> {said(ind, lt['date'])}. {esc(deep['def'])}</p>
<div class="ct-block">{build_content.plot(pts, head, unit="%" if ind["unit"] == "%" else "", dec=ind["dec"], zones=zones, steps=350)}</div>
<p class="pg-cta"><a class="btn btn-primary btn-lg" href="../app.html#/indicators?i={esc(i)}">Open the full chart</a></p>
{facts([("Latest", f"{val} <small>{period(ind, lt['date'])}</small>"), ("1-year change", delta(lt.get('chg_1y'))),
        ("3-month change", delta(lt.get('chg_3m'))), ("5-year average", shown(ind, statistics.mean(v for d, v in pts if d >= str(int(lt['date'][:4]) - 5) + lt['date'][4:]))),
        ("Highest", f"{shown(ind, high[1])} <small>{period(ind, high[0])}</small>"), ("Lowest", f"{shown(ind, low[1])} <small>{period(ind, low[0])}</small>"),
        ("History since", ind['range'][0][:4]), ("Updated", FREQ[ind["freq"]])])}
<h2>What a high or low reading means</h2>
<p>{esc(deep['read'])}</p>
<p>{esc(deep['caveat'])}</p>
{study_table(ind, series.get("after"))}
{recent_table(ind, pts)}
{years}
<h2>Common questions</h2>
{"".join(f"<h3>{esc(q)}</h3><p>{esc(a)}</p>" for q, a in faq)}
{more(("screener", "crypto" if ind["cat"] == "crypto" else "indicators", "overview"), (GUIDES[ind["cat"]],),
      "".join(f'<li><a href="{n["id"]}.html">{esc(NAMES[n["id"]][0])}</a></li>' for n in near), f"More in {esc(cat_name)}")}"""
    did = f" and what {'Bitcoin' if ind['cat'] == 'crypto' else 'stocks'} did next" if series.get("after") else ""
    desc = (f"{noun[0].upper() + noun[1:]} was {val} {said(ind, lt['date'])}. See the chart since {ind['range'][0][:4]}, "
            f"recent readings{', yearly averages' if years and did else ' and yearly averages' if years else ''}{did}.")
    page(path, f"{head}: {val}, Chart and History" if len(head) + len(val) < 32 else f"{head}: {val}", desc, body,
         [(SITE_NAME, ""), ("Indicators", "indicators/index.html"), (head, path)], faq)
    return path, lt["date"]


def hub(cat, cats):
    """Every indicator with its latest value, by category."""
    groups = ""
    for c in cat["categories"]:
        rows = [[f'<a href="{i["id"]}.html">{esc(NAMES[i["id"]][0])}</a>', f'{shown(i, i["latest"]["value"])} <small>{period(i, i["latest"]["date"])}</small>']
                for i in cat["indicators"] if i["cat"] == c["id"]]
        groups += f"""<h2 id="{c['id']}">{esc(cats[c['id']])}</h2>""" + f'<div class="pg-hub">{table(["Indicator", "Latest"], rows)}</div>'
    n = len(cat["indicators"])
    page("indicators/index.html", "US Economic and Stock Market Indicators",
         f"{n} US economic and stock market indicators in one place: inflation, interest rates, jobs, housing, the VIX, market breadth and valuation, with charts and history.",
         f'<h1>US economic and stock market indicators</h1><p class="pg-lead">{n} indicators that move the stock market, each with its latest reading, a chart '
         f'and what stocks did after similar levels in the past.</p>{groups}{more(("screener", "indicators", "overview"), ("what-is-the-vix", "inverted-yield-curve"))}',
         [(SITE_NAME, ""), ("Indicators", "indicators/index.html")])


def main():
    cat, scr = load("catalog"), load("screener")
    copy = english_copy()
    for d in ("stocks", "indicators"):            # stock pages were dropped in 2026-12
        shutil.rmtree(os.path.join(SITE, d), ignore_errors=True)
    urls = []

    cats = copy["cats"]
    for ind in cat["indicators"]:
        near = [x for x in cat["indicators"] if x["cat"] == ind["cat"] and x is not ind][:12]
        urls.append(indicator_page(ind, copy, cats[ind["cat"]], near))
    hub(cat, cats)

    day = scr["as_of"]
    urls = [("", day), ("app.html", day), ("faq.html", HELP_DAY), ("about.html", HELP_DAY), ("terms.html", TERMS_DAY), ("indicators/index.html", day)] + build_content.build() + build_tools.build() + urls
    urls += localize.build(build_content.RAW, dict(urls))
    xml = "".join(f"<url><loc>{esc(SITE_URL)}/{esc(p)}</loc><lastmod>{d}</lastmod></url>\n" for p, d in urls)
    with open(os.path.join(SITE, "sitemap.xml"), "w", encoding="utf-8") as f:
        f.write('<?xml version="1.0" encoding="UTF-8"?>\n'
                f'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{xml}</urlset>\n')
    with open(os.path.join(SITE, "robots.txt"), "w", encoding="utf-8") as f:
        f.write(f"User-agent: *\nAllow: /\n\nSitemap: {SITE_URL}/sitemap.xml\n")
    print(f"pages: {len(cat['indicators'])} indicators, sitemap {len(urls)} URLs -> {SITE_URL}")


if __name__ == "__main__":
    main()
