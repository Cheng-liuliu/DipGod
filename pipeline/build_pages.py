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
import html
import json
import os
import re
import shutil
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_content  # noqa: E402
import build_tools  # noqa: E402
import site_shell  # noqa: E402
from common import ROOT, SITE_DATA  # noqa: E402

SITE = os.path.join(ROOT, "site")
SITE_URL = (os.environ.get("SITE_URL") or "https://dipgod.com").rstrip("/")
SITE_NAME = os.environ.get("SITE_NAME") or "DipGod"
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


def more(features, articles, links="", title="", tools=()):
    """Where to go next: other names on the same kind of page, the modules that go deeper, the article."""
    arts = [a for a in build_content.articles() if a["slug"] in articles]
    near = f"<h2>{title}</h2><ul class=\"pg-near\">{links}</ul>" if links else ""
    return f"{near}<h2>Keep going</h2>{build_content.tool_cards(tools)}{build_content.feature_cards(features)}{build_content.article_cards(arts)}"


GUIDES = {"vol": "what-is-the-vix", "sentiment": "what-is-the-vix", "rates": "inverted-yield-curve", "growth": "inverted-yield-curve",
          "credit": "inverted-yield-curve", "trend": "stock-market-correction", "breadth": "stock-market-correction",
          "inflation": "inverted-yield-curve", "liquidity": "buy-the-dip", "crypto": "crypto-fear-and-greed-index"}


def indicator_page(ind, copy, cat_name, near):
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
    study, after = "", load(f"series/{i}").get("after")
    if after:
        num = lambda x: f"{x:,.{ind['dec']}f}"  # noqa: E731
        cells = lambda c: [f"{pct(x[0])} <small>{x[1]}% up</small>" if x else "—" for x in c]  # noqa: E731
        rows = []
        for lo, hi, c in after["rows"]:
            here = (lo is None or lt["value"] >= lo) and (hi is None or lt["value"] < hi)
            rng = f"below {num(hi)}" if lo is None else f"above {num(lo)}" if hi is None else f"{num(lo)} to {num(hi)}"
            rows.append([rng + (" <b>(now)</b>" if here else "")] + cells(c))
        market = "Bitcoin" if ind["cat"] == "crypto" else "S&amp;P 500"
        study = (f"<h2>{market} after past readings</h2>"
                 + table(["Reading", "3 months, median", "6 months, median", "12 months, median"], rows + [["Any month"] + cells(after["any"])]))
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
    cat, scr = load("catalog"), load("screener")
    copy = english_copy()
    for d in ("stocks", "indicators"):            # stock pages were dropped in 2026-12
        shutil.rmtree(os.path.join(SITE, d), ignore_errors=True)
    urls = []

    cats = copy["cats"]
    for ind in cat["indicators"]:
        near = [x for x in cat["indicators"] if x["cat"] == ind["cat"] and x is not ind][:12]
        urls.append(indicator_page(ind, copy, cats[ind["cat"]], near))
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

    day = scr["as_of"]
    urls = [("", day), ("app.html", day), ("faq.html", HELP_DAY), ("about.html", HELP_DAY), ("indicators/index.html", day)] + build_content.build() + build_tools.build() + urls
    xml = "".join(f"<url><loc>{esc(SITE_URL)}/{esc(p)}</loc><lastmod>{d}</lastmod></url>\n" for p, d in urls)
    with open(os.path.join(SITE, "sitemap.xml"), "w", encoding="utf-8") as f:
        f.write('<?xml version="1.0" encoding="UTF-8"?>\n'
                f'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{xml}</urlset>\n')
    with open(os.path.join(SITE, "robots.txt"), "w", encoding="utf-8") as f:
        f.write(f"User-agent: *\nAllow: /\n\nSitemap: {SITE_URL}/sitemap.xml\n")
    print(f"pages: {len(cat['indicators'])} indicators, sitemap {len(urls)} URLs -> {SITE_URL}")


if __name__ == "__main__":
    main()
