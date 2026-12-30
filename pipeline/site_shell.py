"""The header and footer of every public page, written in one place.

FEATURES mirrors the workspace sidebar: one landing page per module. The menu, the
footer, the features hub and the sitemap all read it, and verify_code.py fails when a
sidebar module has no entry here.

Usage: python3 pipeline/site_shell.py          rewrite header and footer in the hand-written pages
"""
import html
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "site")
PAGES = ("index.html", "faq.html", "about.html", "privacy.html", "terms.html", "404.html")

# workspace route, page name, icon, group
FEATURES = [
    ("screener", "buy-sell-signals", "target", "main"),
    ("overview", "stock-market-sentiment", "layout-dashboard", "main"),
    ("patterns", "chart-patterns", "chart-line", "main"),
    ("mine", "stock-alerts", "star", "main"),
    ("indicators", "market-indicators", "activity", "market"),
    ("sectors", "sector-rotation", "grid-3x3", "market"),
    ("global", "global-markets", "globe", "market"),
    ("crypto", "crypto-fear-greed-index", "bitcoin", "market"),
    ("holdings", "13f-holdings", "briefcase", "ref"),
    ("insiders", "insider-trading", "users", "ref"),
    ("research", "stock-market-crashes", "book-open", "ref"),
]
GROUPS = ("main", "market", "ref")
SLUG = {r: s for r, s, _, _ in FEATURES}

# Free tools: key, page name, icon, workspace modules and Learn articles that go deeper
TOOLS = [
    ("oversold", "oversold-stocks", "gauge", ("screener", "mine"), ("buy-the-dip", "chart-patterns")),
    ("drawdown", "sp500-drawdown", "chart-down", ("research", "global"), ("stock-market-correction", "buy-the-dip")),
    ("bullbear", "bull-or-bear-market", "up-down", ("overview", "indicators"), ("stock-market-correction", "what-is-the-vix")),
]

# Top-level links after Features. Pricing waits for the paid plan: write pricing.html, add
# n.pricing to i18n-site.js, then set its last field to True.
LINKS = [("n.tools", "Tools", "tools/index.html", True), ("n.learn", "Learn", "learn/index.html", True), ("n.pricing", "Pricing", "pricing.html", False)]

# Outside links shown as badges under the footer's introduction, one at a time; site.js turns to
# the next when there are several. Each is written as given: directories look for their own link.
BADGES = [
    '<a href="https://postlaunchkit.com/directory/">Listed on PostLaunchKit</a>',
    '<a href="https://twelve.tools"><img src="https://twelve.tools/badge0-white.svg" alt="Featured on Twelve Tools" width="200" height="54" loading="lazy"></a>',
    '<a href="https://thesaasdir.com/product/dipgod?ref=badge" rel="dofollow"><img src="https://thesaasdir.com/badge/dipgod.svg" alt="Featured on TheSaaSDir" width="160" height="44" loading="lazy"></a>',
    '<a href="https://lemonlaunch.dev/finance/dipgod" target="_blank" rel="noopener"><img src="https://lemonlaunch.dev/badge/lemonlaunch-badge-light.svg" alt="Featured on LemonLaunch" width="188" height="56" loading="lazy"></a>',
    '<a href="https://www.codehype.ai/product/dipgod?utm_source=codehype_badge" target="_blank" rel="noopener noreferrer"><img src="https://www.codehype.ai/badges/dipgod.svg?variant=find-us&amp;v=20" alt="Featured on CodeHype" width="180" height="65" loading="lazy"></a>',
]

SITE_URL = (os.environ.get("SITE_URL") or "https://dipgod.com").rstrip("/")

# Languages of the public pages: code in the html tag and the workspace, folder, name, code for
# search engines, code for Open Graph. zh-Hant covers readers in Taiwan and Hong Kong.
LANGS = [
    ("en", "", "English", "en", "en_US"),
    ("ja", "ja/", "日本語", "ja", "ja_JP"),
    ("ko", "ko/", "한국어", "ko", "ko_KR"),
    ("de", "de/", "Deutsch", "de", "de_DE"),
    ("fr", "fr/", "Français", "fr", "fr_FR"),
    ("nl", "nl/", "Nederlands", "nl", "nl_NL"),
    ("es", "es/", "Español", "es", "es_ES"),
    ("zh-TW", "zh-tw/", "繁體中文", "zh-Hant", "zh_TW"),
]


def translated(path):
    """Whether a page exists in every language. Articles, indicator pages and the privacy policy are English only."""
    return path in ("index.html", "faq.html", "about.html", "terms.html") or path.startswith(("features/", "tools/"))


def address(path, folder=""):
    """The one address of a page, as in its canonical link."""
    return f"{SITE_URL}/{folder}{'' if path == 'index.html' else path}"


def alternates(path):
    """Links to the page in every language, the page itself included: search engines want the same set on all of them."""
    if not translated(path):
        return ""
    rows = [(hl, address(path, folder)) for _, folder, _, hl, _ in LANGS] + [("x-default", address(path))]
    return "".join(f'<link rel="alternate" hreflang="{hl}" href="{url}">\n' for hl, url in rows)


MARK = ('<svg class="mark" viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M0 0h40v40H0z" fill="var(--ink)"/>'
        '<path d="M7 11l11 17" stroke="var(--bg)" stroke-width="4.4"/><path d="M16.2 30L33 10" stroke="#00c104" stroke-width="4.4"/></svg>')
THEME = ('<script>(function(){try{var u=localStorage.getItem("dipgod.up");if(u)document.documentElement.dataset.up=u;var p=localStorage.getItem("dipgod.theme")||"system";document.documentElement.dataset.theme='
         'p==="dark"||(p==="system"&&matchMedia("(prefers-color-scheme: dark)").matches)?"dark":"light";'
         'if(/"owner":"/.test(localStorage.getItem("dipgod.watch")))document.documentElement.dataset.member=""}catch(e){}})();</script>')
# files, not data: addresses: Google shows a logo in its results only if it can fetch one
ICONS = """<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon-96x96.png" type="image/png" sizes="96x96">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">"""

# our accounts elsewhere: icon, name, handle, address. The footer shows them all; about.html, faq.html and
# the Organization in index.html name them too
SOCIAL = [("x-logo", "X", "@DipGod_com", "https://x.com/dipgod_com"),
          ("youtube-logo", "YouTube", "@DipGod_com", "https://www.youtube.com/@DipGod_com")]


def words():
    """English copy of the shared pack: key -> text."""
    with open(os.path.join(SITE, "assets", "i18n-site.js"), encoding="utf-8") as f:
        s = f.read()
    keys = "".join(re.findall(r'"([^"]*)"', s[s.index("var KEYS"):s.index(").split")])).split()
    return dict(zip(keys, re.search(r"en: `(.*?)`", s, re.S)[1].split("\n")))


W = words()


def icon(name):
    return f'<svg class="i"><use href="#i-{name}"></use></svg>'


def label(key):
    return f'<span data-l="{key}">{html.escape(W[key], quote=False)}</span>'


def link(href, key, attrs=""):
    return f'<a href="{href}"{attrs} data-l="{key}">{html.escape(W[key], quote=False)}</a>'


def languages(root, path):
    """The language menu: the same page in each language, or the language's homepage when there is no such page."""
    page = path if translated(path) else "index.html"
    links_ = "".join(f'<a href="{root}{folder}{page}" lang="{code}" hreflang="{hl}"{" aria-current=" + chr(34) + "true" + chr(34) if code == "en" else ""}>{name}</a>'
                     for code, folder, name, hl, _ in LANGS)
    return f'<details class="lp-lang"><summary class="btn btn-icon btn-ghost" aria-label="Language">{icon("globe")}</summary><div>{links_}</div></details>'


def header(root="", path="index.html"):
    cols = ""
    for g in GROUPS:
        items = "".join(
            f'<a href="{root}features/{slug}.html">{icon(ico)}<span><b data-l="n.{r}">{W["n." + r]}</b><small data-l="d.{r}">{W["d." + r]}</small></span></a>\n'
            for r, slug, ico, group in FEATURES if group == g)
        cols += f'<div><h3 data-l="n.g.{g}">{W["n.g." + g]}</h3>\n{items}</div>\n'
    links = "".join(link(root + href, key) for key, _, href, on in LINKS if on)
    return f"""<header class="lp-nav">
  <div class="tape" data-wins></div>
  <div class="lp-wrap lp-nav-in">
    <a class="lp-brand" href="{root}index.html">{MARK}<b>DipGod</b></a>
    <nav class="lp-links" aria-label="Main">
      <button type="button" id="navFeat" aria-expanded="false" aria-controls="navPanel">{label("n.features")}{icon("chevron-down")}</button>
      {links}
    </nav>
    <div class="lp-nav-right">
      {languages(root, path)}
      {link(root + "app.html#/account", "s.signin", ' class="btn btn-ghost lp-signin if-out"')}
      {link(root + "app.html#/account", "s.account", ' class="btn btn-ghost lp-signin if-in"')}
      {link(root + "app.html", "s.open", ' class="btn btn-primary lp-open"')}
      <button type="button" class="btn btn-icon btn-ghost lp-burger" id="navBurger" aria-label="Menu" aria-expanded="false" aria-controls="navPanel">{icon("menu")}{icon("x")}</button>
    </div>
  </div>
  <div class="nav-panel" id="navPanel">
    <div class="lp-wrap nav-in">
      <div class="nav-intro"><h2 data-l="n.h">{W["n.h"]}</h2><p data-l="n.p">{W["n.p"]}</p>{link(root + "features/index.html", "n.all", ' class="btn btn-primary"')}</div>
      <button type="button" class="nav-row" id="navAcc" aria-expanded="true" aria-controls="navCols">{label("n.features")}{icon("chevron-down")}</button>
      <div class="nav-cols" id="navCols">
{cols}</div>
      <div class="nav-rows">{links}</div>
    </div>
    <div class="nav-end">{link(root + "app.html#/account", "s.signin", ' class="btn btn-lg if-out"')}{link(root + "app.html#/account", "s.account", ' class="btn btn-lg if-in"')}{link(root + "app.html", "s.open", ' class="btn btn-primary btn-lg"')}</div>
  </div>
</header>"""


def footer(root=""):
    cols = "".join(
        f'<nav><h3 data-l="n.g.{g}">{W["n.g." + g]}</h3>' + "".join(
            link(f"{root}features/{slug}.html", f"n.{r}") for r, slug, _, group in FEATURES if group == g)
        + (link(root + "indicators/index.html", "f.ind") if g == "ref" else "") + "</nav>\n"
        for g in GROUPS)
    company = "".join([link(root + "tools/index.html", "n.tools"), link(root + "learn/index.html", "n.learn"), link(root + "about.html", "s.about"), link(root + "faq.html", "s.faq"),
                       link("mailto:contact@dipgod.com", "s.contact"), link(root + "privacy.html", "mine.privacy"),
                       link(root + "terms.html", "mine.terms")])
    social = "".join(f'<a href="{url}" target="_blank" rel="me noopener" aria-label="{name} {handle}">{icon(ico)}</a>' for ico, name, handle, url in SOCIAL)
    badges = "".join(f"<li{'' if i else ' class=' + chr(34) + 'on' + chr(34)}>{b}</li>" for i, b in enumerate(BADGES))
    return f"""<footer class="lp-foot">
  <canvas class="lp-wave" aria-hidden="true"></canvas>
  <div class="lp-wrap">
    <div class="lp-cols">
      <div class="lp-about"><a class="lp-brand" href="{root}index.html">{MARK}<b>DipGod</b></a><p data-l="f.about">{W["f.about"]}</p><div class="lp-social">{social}</div><ul class="lp-badges">{badges}</ul></div>
      {cols}<nav><h3>DipGod</h3>{company}</nav>
    </div>
    <div class="lp-legalese"><p>© <span data-year>2026</span> DipGod. <span data-l="f.rights">{W["f.rights"]}</span></p><p data-l="footer.disc">{W["footer.disc"]}</p><p class="lp-fred" lang="en" translate="no">This product uses the FRED® API but is not endorsed or certified by the Federal Reserve Bank of St. Louis.</p></div>
  </div>
</footer>"""


def with_shell(text, root, path):
    """The page with its header, footer and language links replaced by the current ones."""
    text = re.sub(r'<link rel="alternate" hreflang=[^>]*>\n', "", text)
    text = re.sub(r'<link rel="canonical"[^>]*>\n', lambda m: m[0] + alternates(path), text, count=1)
    text = re.sub(r'<header class="lp-nav">.*?</header>', lambda _: header(root, path), text, count=1, flags=re.S)
    return re.sub(r'<footer class="lp-foot[^>]*>.*?</footer>', lambda _: footer(root), text, count=1, flags=re.S)


def sync(write=True):
    """Names of hand-written pages whose header or footer is not the current one."""
    old = []
    for name in PAGES:
        path = os.path.join(SITE, name)
        with open(path, encoding="utf-8") as f:
            text = f.read()
        new = with_shell(text, "/" if name == "404.html" else "", name)
        if new != text:
            old.append(name)
            if write:
                with open(path, "w", encoding="utf-8") as f:
                    f.write(new)
    return old


def document(path, title, desc, main, css=(), ld="", kind="article", image="share.png"):
    """A complete generated page one folder below the root."""
    base = SITE_URL
    e = html.escape
    sheets = "\n".join(f'<link rel="stylesheet" href="../assets/{c}.css">' for c in ("styles", "shell", "landing", *css))
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)} | DipGod</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{base}/{path}">
{alternates(path)}{THEME}
<meta property="og:type" content="{kind}">
<meta property="og:site_name" content="DipGod">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{base}/{path}">
<meta property="og:image" content="{base}/assets/{image}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="{SOCIAL[0][2]}">
<link rel="apple-touch-icon" href="../assets/touch-icon.png">
{sheets}
{ICONS}
{ld}<script async src="../assets/analytics.js"></script>
</head>
<body class="lp">
<a class="skip" href="#main" data-l="a11y.skip">{W["a11y.skip"]}</a>

{header("../", path)}

{main}

{footer("../")}

<script src="../assets/numbers.js"></script>
<script src="../assets/icons.js"></script>
<script src="../data/wins.js"></script>
<script src="../assets/site.js"></script>
<script>Site.start();</script>
</body>
</html>
"""


if __name__ == "__main__":
    print("site_shell:", ", ".join(sync()) or "up to date")
    sys.exit()
