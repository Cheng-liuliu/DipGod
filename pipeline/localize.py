"""The public pages in seven more languages, each at an address of its own (/ja/features/...).

The English pages are the source. Every piece of text in them is looked up in
content/locales/<lang>.json and the page is written again under the language's folder, so the
words are in the HTML that search engines read. Figures and dates are taken out first: "112 US
stocks have an RSI below 30" is one entry, "{0} US stocks have an RSI below {1}", whatever the day.
Names from the data (companies, people, sectors) are marked by build_content.N() and stay as they
are, unless the file has them. Text that the workspace has too (data-l) comes from its own files.

A text without a translation stays in English and is listed at the end of the run; verify_code.py
stops a pull request that changes copy without translating it.

build_pages.py calls build(), verify_code.py lint(), verify.py check().
"""
import datetime as dt
import html
import json
import os
import re
import shutil
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import site_shell as shell  # noqa: E402

SITE = shell.SITE
COPY = os.path.join(os.path.dirname(os.path.abspath(__file__)), "content", "locales")

TOKEN = re.compile(r"<!--.*?-->|<script\b.*?</script>|<style\b.*?</style>|<svg\b.*?</svg>|<[^>]+>|[^<]+", re.S)
INLINE = set("a b strong em small span i u s sup sub code time br wbr".split())
VOID = {"br", "wbr", "img", "input", "meta", "link", "hr"}
NAME, DONE = "\u2063", "\u2064"            # signs around names from the data, and around text already translated
MONTHS = "January February March April May June July August September October November December".split()
MON = "|".join(sorted(MONTHS + [m[:3] for m in MONTHS], key=len, reverse=True))
YEAR = r"(?:19|20)\d\d"
FIXED = r"S&P 500|Nasdaq 100|Russell 2000|Nikkei 225|FTSE 100|CAC 40|ASX 200"      # names with a figure in them
PART = re.compile(
    rf"(?P<fixed>{FIXED})|{NAME}(?P<name>[^{NAME}]*){NAME}"
    rf"|(?P<range>\b(?:{MON})(?: {YEAR})?–(?:{MON}) {YEAR})\b"
    rf"|(?P<date>\b(?:{MON}) (?:\d{{1,2}}, )?{YEAR})\b|(?P<short>\b(?:{MON}) \d{{1,2}})\b"
    rf"|(?P<quarter>\bQ[1-4] {YEAR})\b"
    r"|(?P<num>(?<![\w{<./])[+−-]?\$?\d+(?:,\d{3})*(?:\.\d+)?(?:%|[BMTx]\b)?(?!\w))")
WORD = re.compile(r"[^\W\d_]{2}")
CODE = re.compile(r"[A-Z0-9][A-Z0-9 .&/|·:-]*")         # tickers, RSI, USD / JPY
ATTR = re.compile(r'(?<=\s)(aria-label|placeholder|alt|title)="([^"]+)"')

# month names as each language shortens them, and dates in its order
SHORT = {
    "de": "Jan. Feb. März Apr. Mai Juni Juli Aug. Sept. Okt. Nov. Dez.", "fr": "janv. févr. mars avr. mai juin juil. août sept. oct. nov. déc.",
    "nl": "jan feb mrt apr mei jun jul aug sep okt nov dec", "es": "ene feb mar abr may jun jul ago sept oct nov dic"}
LONG = {
    "de": "Januar Februar März April Mai Juni Juli August September Oktober November Dezember",
    "fr": "janvier février mars avril mai juin juillet août septembre octobre novembre décembre",
    "nl": "januari februari maart april mei juni juli augustus september oktober november december",
    "es": "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre"}


# how a language writes 1,234.56; assets/numbers.js has the same for the figures that scripts write
FIGURES = {"de": ".,", "nl": ".,", "es": ".,", "fr": "\u202f,"}


def number(lang, text):
    s = FIGURES.get(lang)
    return re.sub(r"(?<=\d)[.,](?=\d)", lambda m: s[m[0] == "."], text) if s else text


def month_no(name):
    return next(k for k, m in enumerate(MONTHS) if m[:3] == name[:3]) + 1


def date(lang, y, m, d, full):
    """2026, 11, 24 as the language writes it; the year or the day may be missing."""
    if lang in ("ja", "zh-TW", "ko"):
        a, b, c = ("년 ", "월 ", "일") if lang == "ko" else ("年", "月", "日")
        return ((f"{y}{a}" if y else "") + f"{m}{b}" + (f"{d}{c}" if d else "")).strip()
    name = (LONG if full else SHORT)[lang].split()[m - 1]
    of = " de " if lang == "es" and full else " "
    day = "" if not d else f"{d}." if lang == "de" else "1er" if lang == "fr" and d == 1 else str(d)
    return (f"{day}{of if lang == 'es' else ' '}" if day else "") + name + (f"{of}{y}" if y else "")


def show(lang, kind, text, look):
    """A figure, date or name in the language."""
    if kind == "num":
        return number(lang, text)
    if kind == "date":
        m = re.fullmatch(rf"({MON}) (?:(\d+), )?(\d{{4}})", text)
        return date(lang, int(m[3]), month_no(m[1]), int(m[2] or 0), len(m[1]) > 3 and m[1] != "May")
    if kind == "short":
        m, d = text.split()
        return date(lang, 0, month_no(m), int(d), False)
    if kind == "range":
        m = re.fullmatch(rf"({MON})(?: (\d{{4}}))?–({MON}) (\d{{4}})", text)
        a, b = date(lang, int(m[2] or 0), month_no(m[1]), 0, False), date(lang, int(m[4]), month_no(m[3]), 0, False)
        if lang in ("ja", "zh-TW", "ko") and not m[2]:           # the year comes first
            a, b = date(lang, int(m[4]), month_no(m[1]), 0, False), date(lang, 0, month_no(m[3]), 0, False)
        return a + ("～" if lang in ("ja", "zh-TW") else "~" if lang == "ko" else "–") + b
    if kind == "quarter":
        q, y = text[1], text[3:]
        return {"ja": f"{y}年第{q}四半期", "ko": f"{y}년 {q}분기", "fr": f"T{q} {y}", "es": f"T{q} {y}", "zh-TW": f"{y} 年第 {q} 季", "nl": f"Q{q} {y}", "de": f"Q{q} {y}"}[lang]
    if kind == "name":                                # a sector or country, a length of time, or a proper name
        entry, vals = split(text)
        return re.sub(r"\{(\d+)\}", lambda m: show(lang, *vals[int(m[1])], look), look[entry]) if entry in look else look.get(text, text)
    return text


def split(text):
    """(entry, values): the text with its dates, figures and names taken out."""
    vals = []

    def put(m):
        if m.lastgroup == "fixed":
            return m[0]
        vals.append((m.lastgroup, m[m.lastgroup]))
        return "{%d}" % (len(vals) - 1)
    return PART.sub(put, " ".join(text.replace("\u00a0", " ").replace("\u2011", "-").split())), vals


def tag_of(tok):
    m = re.match(r"</?([a-zA-Z0-9]+)", tok)
    return m[1].lower() if m else ""


class Unit:
    """A run of text with the inline tags inside it: <1>…</1> pairs, <2/> for one that stands alone."""
    def __init__(self, toks):
        self.tags, out, open_ = [], "", []
        for t in toks:
            if not t.startswith("<"):
                out += html.unescape(t).replace("<", "‹").replace(">", "›")
            elif t.startswith("</"):
                out += f"</{open_.pop()}>"
            else:
                self.tags.append(t)
                k = len(self.tags)
                if t.startswith("<svg") or tag_of(t) in VOID:
                    out += f"<{k}/>"
                else:
                    out += f"<{k}>"
                    open_.append(k)
        self.source = re.sub(r"[ \t\r\n]+", " ", out).strip(" ")


def says(text):
    """Whether a text has words of its own, besides figures, names and the site's name."""
    text = re.sub(rf"{DONE}[^{DONE}]*{DONE}", "", split(html.unescape(text))[0])
    return bool(WORD.search(re.sub(r"\{\d+\}|</?\d+/?>|DipGod(\.com)?|(YouTube )?\S*@\S+", "", text)))


def runs(toks):
    """Group the tokens: ("raw", token) or ("text", [tokens])."""
    out, cur = [], []

    def flush():
        nonlocal cur
        if cur:
            out.extend(parts(cur))
            cur = []
    for t in toks:
        if t.startswith("<") and not t.startswith("<svg") and tag_of(t) not in INLINE or t.startswith("<!"):
            flush()
            out.append(("raw", t))
        else:
            cur.append(t)
    flush()
    return out


def parts(toks):
    """One sentence stays whole; tags that merely stand side by side are taken one by one."""
    depth, direct = 0, False
    for t in toks:
        if t.startswith("<"):
            if tag_of(t) in VOID or t.startswith("<svg"):
                continue
            depth += -1 if t.startswith("</") else 1
            if depth < 0:
                break
        elif depth == 0 and says(t):
            direct = True
    if depth == 0 and direct:
        a, b = 0, len(toks)
        while a < b and (not toks[a].strip() or toks[a].startswith("<svg")):
            a += 1
        while b > a and (not toks[b - 1].strip() or toks[b - 1].startswith("<svg")):
            b -= 1
        return [("raw", t) for t in toks[:a]] + [("text", toks[a:b])] + [("raw", t) for t in toks[b:]]
    # no text of its own: step into each tag
    out, k = [], 0
    while k < len(toks):
        t = toks[k]
        if not t.startswith("<"):
            out.append(("text", [t]) if t.strip() else ("raw", t))
            k += 1
        elif t.startswith("</") or tag_of(t) in VOID or t.startswith("<svg"):
            out.append(("raw", t))
            k += 1
        else:
            d, e = 1, k + 1
            while e < len(toks) and d:
                x = toks[e]
                if x.startswith("<") and tag_of(x) not in VOID and not x.startswith("<svg"):
                    d += -1 if x.startswith("</") else 1
                e += 1
            if d:                                     # closed outside this run
                out.append(("raw", t))
                k += 1
            else:
                out += [("raw", t)] + parts(toks[k + 1:e - 1]) + [("raw", toks[e - 1])]
                k = e
    return out


# ------------------------------------------------------------------ translations
LOAD_JS = """
global.window = global; const fs = require("fs"), vm = require("vm");
const app = fs.readFileSync("site/app.html", "utf8");
const files = [...app.matchAll(/src="(assets\\/i18n[^"?]*)/g)].map(m => m[1]).concat(["site", "help", "home"].map(n => "assets/i18n-" + n + ".js"));
for (const f of new Set(files)) vm.runInThisContext(fs.readFileSync("site/" + f, "utf8"));
const out = {};
for (const l of Object.keys(DIPGOD_SITE)) out[l] = { l: Object.assign({}, I18N.ui[l], (I18N.extra || {})[l], DIPGOD_SITE[l]),
  names: Object.assign({}, I18N_NAMES.en, I18N_NAMES[l]), sectors: (window.DIPGOD_SECTOR_NAMES || {})[l] || {},
  cats: Object.fromEntries(Object.entries(I18N.cats[l]).map(([k, v]) => [k, v[0]])), subs: I18N.subs[l] };
process.stdout.write(JSON.stringify(out));"""

# text that scripts write into the pages; tools.js needs the second list
JS = ["Backtest", "after buy signal", "after sell signal", "Nothing found for “{0}”.", "Could not load the prices. Please try again."]
JS_TOOLS = ["Show all {0}", "{0} has not traded long enough to have an RSI.", "{0} RSI, past year",
            "Yes, {0} is oversold", "Yes, {0} is overbought", "{0} is not oversold", "{0} is not overbought", "After it last turned oversold", "After it last turned overbought",
            "Date", "Price", "1 month", "3 months", "12 months", "See buy and sell signals for {0}"]
# labels of the homepage's live cards
LABELS = "wt.h mac.h sectors.vs ins.big crypto.fng u.d em.new fin.rev fin.net fin.fcf pat.goal pat.fail".split()
LABEL_SETS = ("scr.sig.", "role.", "pat.")


def packs():
    r = subprocess.run(["node", "-e", LOAD_JS], capture_output=True, text=True, cwd=shell.ROOT)
    if r.returncode:
        sys.exit("localize: node could not read the i18n files\n" + r.stderr[:400])
    return json.loads(r.stdout)


class Words:
    """The translations of one language."""
    def __init__(self, lang, pack, names):
        self.lang, self.pack, self.missing, self.used = lang, pack[lang], {}, set()
        with open(os.path.join(COPY, f"{lang}.json"), encoding="utf-8") as f:
            self.own = json.load(f)
        # indicator and sector names of the workspace; the file's own entries win
        self.all = {**self.pack["sectors"], **{names[i]: v for i, v in self.pack["names"].items() if i in names}, **self.own}
        for k, m in enumerate(MONTHS, 1):
            self.all.setdefault(m, date(lang, 0, k, 0, True))
            self.all.setdefault(m[:3], date(lang, 0, k, 0, False))
        plain = lambda s: re.sub(r"</?\d+/?>", "", s)  # noqa: E731
        self.plain = {plain(k): plain(v) for k, v in self.all.items()}

    def text(self, text, where, plain=False):
        """The translation, or None when there is none."""
        if DONE in text and not says(text):           # its figures are already in the language's way
            return text
        flat = " ".join(text.replace(NAME, "").replace("\u2011", "-").split())
        look = self.plain if plain else self.all
        if flat in look:                              # a name or a label with fixed figures in it
            self.used.add(flat)
            return look[flat]
        entry, vals = split(text)
        out = look.get(entry)
        if out is None:
            pair = re.fullmatch(r"(.{1,60}): \{(\d+)\}", entry)          # the label and figure of a chart's column
            if pair and pair[1] in look:
                out = look[pair[1]] + (" : " if self.lang == "fr" else "：" if self.lang in ("ja", "zh-TW") else ": ") + "{%s}" % pair[2]
            elif not says(text) or not vals and CODE.fullmatch(flat):
                out = entry
            else:
                self.missing.setdefault(entry, where)
                return None
        self.used.add(entry)
        return re.sub(r"\{(\d+)\}", lambda m: show(self.lang, *vals[int(m[1])], self.all) if int(m[1]) < len(vals) else m[0], out)


# ------------------------------------------------------------------ pages
def relink(tag, path, words):
    """Links of a page that now sits one folder deeper: pages in the same language keep theirs, everything else goes up."""
    def f(m):
        attr, url = m[1], m[2]
        if re.match(r"[a-z]+:|#|/|$", url):
            return m[0]
        ref, rest = re.match(r"([^?#]*)(.*)", url, re.S).groups()
        full = os.path.normpath(os.path.join(os.path.dirname(path), ref)).replace(os.sep, "/")
        if shell.translated(full):
            return m[0]
        up = "../" * (path.count("/") + 1)
        if full.startswith("indicators/"):            # the workspace has them in this language
            i = os.path.basename(full)[:-5]
            return f'{attr}="{up}app.html#/indicators{"" if i == "index" else "?i=" + i}"'
        own = f'{attr}="{up}{full}{rest}"'
        return own + ' hreflang="en"' if attr == "href" and full.endswith(".html") and full != "app.html" else own
    return re.sub(r'(?<=\s)(href|src)="([^"]*)"', f, tag)


def attrs(tag, words, path):
    def f(m):
        got = words.text(html.unescape(m[2]), path)
        return m[0] if got is None else f'{m[1]}="{html.escape(got)}"'
    return ATTR.sub(f, tag)


def drawing(svg, words, path):
    """Labels inside a drawing."""
    def f(m):
        got = words.text(html.unescape(m[2]), path)
        return m[0] if got is None else m[1] + html.escape(got, quote=False) + "<"
    return re.sub(r"(<text\b[^>]*>)([^<]+)<", f, attrs(svg, words, path))


def data(block, words, path, folder):
    """Structured data: the same questions, names and addresses as on the page."""
    head, body = re.fullmatch(r"(<script[^>]*>)(.*)</script>", block, re.S).groups()
    here = {shell.address(p): shell.address(p, folder) for p in PAGES}

    def walk(x, key=""):
        if isinstance(x, dict):
            out = {k: walk(v, k) for k, v in x.items()}
            if x.get("@type") in ("FAQPage", "WebSite", "WebPage", "WebApplication"):
                out["inLanguage"] = words.lang
            return out
        if isinstance(x, list):
            return [walk(v, key) for v in x]
        if key in ("item", "mainEntityOfPage"):
            return here.get(x, x)
        if key in ("name", "text", "headline", "description") and isinstance(x, str) and x != "DipGod":
            return words.text(x, path, plain=True) or x
        return x
    return head + json.dumps(walk(json.loads(body)), ensure_ascii=False).replace("<", "\\u003c") + "</script>"


def page(path, doc, words, folder, locale):
    e = html.escape
    lang = words.lang
    # text shared with the workspace is translated by its key

    def keyed(m):
        got = words.pack["l"].get(m[3])
        if got is None:
            return m[0]
        got = got.replace("{n}", number(lang, STATS["instruments"])).replace("{i}", number(lang, STATS["indicators"]))
        got = e(got, quote=False)
        if m[3] == "hero.h":                          # buy and sell in their colours
            for word, cls in zip(HERO[lang], ("up", "down")):
                assert word in got, (lang, word)
                got = got.replace(word, f'<span class="{cls}">{word}</span>', 1)
        return re.sub(r' data-l="[^"]*"', "", m[1]) + DONE + got + DONE + m[4]
    doc = re.sub(r'(<(\w+)\b[^>]*\sdata-l="([\w.-]+)"[^>]*>)(.*?</\2>)', lambda m: keyed(Match(m)), doc, flags=re.S)

    head, body = doc.split("</head>", 1)
    title = html.unescape(re.search(r"<title>(.*?)</title>", head)[1])
    base = title.removesuffix(" | DipGod")
    desc = html.unescape(re.search(r'name="description" content="([^"]*)"', head)[1])
    new_title, new_desc = words.text(base, path) or base, words.text(desc, path) or desc
    url, own = shell.address(path), shell.address(path, folder)
    head = head.replace('<html lang="en">', f'<html lang="{lang}">')
    head = re.sub(r"<title>.*?</title>", lambda _: f"<title>{e(new_title)}{' | DipGod' if title != base else ''}</title>", head)
    head = re.sub(r'(name="description" content=")[^"]*', lambda m: m[1] + e(new_desc), head)
    head = re.sub(r'(property="og:title" content=")[^"]*', lambda m: m[1] + e(new_title), head)
    head = re.sub(r'(property="og:description" content=")[^"]*', lambda m: m[1] + e(new_desc), head)
    head = head.replace(f'rel="canonical" href="{url}"', f'rel="canonical" href="{own}"').replace(f'property="og:url" content="{url}"', f'property="og:url" content="{own}"')
    head = head.replace('<meta property="og:site_name"', f'<meta property="og:locale" content="{locale}">\n<meta property="og:site_name"')
    head = re.sub(r'<script type="application/ld\+json">.*?</script>', lambda m: data(m[0], words, path, folder), head, flags=re.S)
    head = re.sub(r"<(?:link|script)\b[^>]*>", lambda m: relink(m[0], path, words), head)

    # the language menu: this language is the current one, English is no longer
    menu = lambda m: re.sub(rf'(lang="{lang}" hreflang="[^"]*")', r'\1 aria-current="true"', m[0].replace(' aria-current="true"', ""))  # noqa: E731
    body, langs = re.sub(r'<details class="lp-lang">.*?</details>', "@@LANGS@@", body, flags=re.S), menu(re.search(r'<details class="lp-lang">.*?</details>', body, re.S))
    up = "../" * path.count("/")
    langs = re.sub(r'href="([^"#]*)"', r'href="../\1"', langs).replace('aria-label="Language"', f'aria-label="{e(words.pack["l"]["lang.label"])}"')
    body = body.replace(' lang="en"', "", 1) if '<main id="main"' in body else body
    out = []
    for kind, v in runs(TOKEN.findall(body)):
        if kind == "raw":
            out.append(drawing(relink(v, path, words), words, path) if v.startswith("<svg") else attrs(relink(v, path, words), words, path) if v.startswith("<") and not v.startswith("<!") else v)
            continue
        unit = Unit(v)
        got = words.text(unit.source, path)
        tags = [drawing(relink(t, path, words), words, path) if t.startswith("<svg") else attrs(relink(t, path, words), words, path) for t in unit.tags]
        if got is None:
            left = iter(tags)
            out.append("".join(next(left) if t.startswith("<") and not t.startswith("</") else t for t in v))
            continue
        got = e(got, quote=False)
        got = re.sub(r"&lt;(/?)(\d+)(/?)&gt;", lambda m: f"</{tag_of(tags[int(m[2]) - 1])}>" if m[1] else tags[int(m[2]) - 1], got)
        lead, tail = re.match(r"\s*", v[0])[0] if not v[0].startswith("<") else "", re.search(r"\s*$", v[-1])[0] if not v[-1].startswith("<") else ""
        out.append(lead + got + tail)
    body = "".join(out).replace("@@LANGS@@", langs)
    say = {k: words.text(k, path) or k for k in JS + (JS_TOOLS if path.startswith("tools/") else [])}
    body = body.replace(f'<script src="{up}../assets/icons.js">', f'<script>window.DIPGOD_WORDS={json.dumps(say, ensure_ascii=False).replace("<", chr(92) + "u003c")};</script>\n<script src="{up}../assets/icons.js">')
    body = body.replace("data/words/en.js", f"data/words/{lang}.js")
    return re.sub(f"[{NAME}{DONE}]", "", head + "</head>" + body)


class Match:
    """A match of keyed text whose last group is split into content and closing tag."""
    def __init__(self, m):
        self.g = [m[0], m[1], m[2], m[3], m[4][m[4].rindex("</"):]]

    def __getitem__(self, k):
        return self.g[k]


HERO = {"zh-TW": ["買點", "賣點"], "ja": ["買い時", "売り時"], "ko": ["사고", "팔지"], "de": ["kaufen", "verkaufen"], "fr": ["acheter", "vendre"], "nl": ["koopt", "verkoopt"], "es": ["comprar", "vender"]}
STATS, PAGES = {}, []


def labels(pack, names):
    """The homepage's own small file per language, instead of the workspace's whole set."""
    out = os.path.join(SITE, "data", "words")
    os.makedirs(out, exist_ok=True)
    for lang, p in pack.items():
        en = pack["en"]["l"]
        keys = [k for k in en if k in LABELS or k.startswith(LABEL_SETS)]
        d = {"t": {k: p["l"].get(k, en[k]) for k in keys}, "names": {i: p["names"].get(i, n) for i, n in pack["en"]["names"].items() if i in HOME_NAMES},
             "cats": {"crypto": p["l"]["crypto.title"], **p["cats"]}, "subs": p["subs"], "sectors": {k: v for k, v in p["sectors"].items() if k in GICS}}
        with open(os.path.join(out, f"{lang}.js"), "w", encoding="utf-8") as f:
            f.write("window.DIPGOD_LABELS=" + json.dumps(d, ensure_ascii=False, separators=(",", ":")) + ";")


HOME_NAMES = "cpi_yoy fedfunds dgs10 t10y2y unrate icsa gdpnow home_price_yoy vix hy_oas cape margin_debt btc".split()
GICS = ("Information Technology", "Energy", "Financials", "Health Care", "Industrials", "Materials", "Real Estate", "Utilities", "Consumer Staples", "Consumer Discretionary", "Communication Services")


def load_words():
    from content.indicators import NAMES
    pack, names = packs(), {i: v[0] for i, v in NAMES.items()}
    return pack, names, [(lang, folder, locale, Words(lang, pack, names)) for lang, folder, _, _, locale in shell.LANGS if folder]


def build(raw, days):
    """Write every translated page. raw: path -> page with marked names; days: path -> last change.
    Returns [(path, last change)] for the sitemap."""
    with open(os.path.join(SITE, "data", "site_stats.json"), encoding="utf-8") as f:
        STATS.update({k: f"{v:,}" for k, v in json.load(f).items() if isinstance(v, int)})
    docs = {p: d for p, d in raw.items() if shell.translated(p)}
    for name in ("index.html", "faq.html", "about.html", "terms.html"):
        with open(os.path.join(SITE, name), encoding="utf-8") as f:
            docs[name] = re.sub(r'(data-stat="(\w+)">)[^<]*', lambda m: m[1] + STATS.get(m[2], "—"), f.read())
    PAGES[:] = docs
    pack, names, langs = load_words()
    labels(pack, names)
    urls = []
    for lang, folder, locale, words in langs:
        shutil.rmtree(os.path.join(SITE, folder), ignore_errors=True)
        for path, doc in docs.items():
            out = os.path.join(SITE, folder, path)
            os.makedirs(os.path.dirname(out), exist_ok=True)
            with open(out, "w", encoding="utf-8") as f:
                f.write(page(path, doc, words, folder, locale))
            urls.append((folder + ("" if path == "index.html" else path), days["" if path == "index.html" else path]))
        for entry, where in words.missing.items():
            print(f"  WARNING {lang} {where}: no translation for {entry!r}")
    print(f"languages: {len(langs)} x {len(docs)} pages, {sum(len(w.missing) for *_, w in langs)} texts still in English")
    return urls


# ------------------------------------------------------------------ checks
def lint():
    """Problems in the translation files: gaps between the languages, lost figures or links, and English copy nobody translated."""
    import build_content
    from content import features, tools
    wrong, cat = [], {}
    for lang, folder, *_ in shell.LANGS:
        if folder:
            with open(os.path.join(COPY, f"{lang}.json"), encoding="utf-8") as f:
                cat[lang] = json.load(f)
    every, signs = set().union(*cat.values()), lambda s: sorted(re.findall(r"\{\d+\}|</?\d+/?>", s))
    for lang, c in cat.items():
        gap = sorted(every - set(c))
        if gap:
            wrong.append(f"{lang} missing {len(gap)}: {gap[0][:60]!r}")
        wrong += [f"{lang} figures or links differ: {k[:60]!r}" for k, v in c.items() if not v.strip() or signs(k) != signs(v)][:3]
    # the copy as written, with every figure as #
    plain = lambda s: re.sub(r"\{\d+\}%?", "#", re.sub(r"</?\d+/?>", "", s))
    known, block = {plain(k) for k in every}, set(build_content.BLOCKS)

    def walk(v, key=""):
        if isinstance(v, str):
            t = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", v)
            t = plain(split(re.sub(r"\{\{.*?\}\}", "{0}", t))[0])
            if key not in ("block", "route", "next") and v not in block and " " in t and t not in known \
                    and not (t[:2] == "# " and any(k.endswith(t[1:]) for k in known)):        # a line of the day goes in front
                wrong.append(f"not translated: {v[:70]!r}")
        else:
            for k, x in (v.items() if isinstance(v, dict) else ((key, x) for x in v or ())):
                walk(x, k)
    walk(features.COPY)
    walk(tools.COPY)
    return wrong


def check():
    """Problems in the pages build() wrote. Returns (pages, problems)."""
    wrong, n = [], 0
    for lang, folder, *_ in shell.LANGS:
        base = os.path.join(SITE, folder)
        paths = [p for p in (os.path.relpath(os.path.join(d, f), base).replace(os.sep, "/") for d, _, fs in os.walk(base) for f in fs if f.endswith(".html")) if shell.translated(p)]
        for path in paths:
            n += 1
            at = folder + path
            with open(os.path.join(SITE, at), encoding="utf-8") as f:
                doc = f.read()
            say = lambda what: wrong.append(f"{at}: {what}")
            if f'<html lang="{lang}"' not in doc:
                say("lang")
            if f'<link rel="canonical" href="{shell.address(path, folder)}">' not in doc:
                say("canonical")
            if dict(re.findall(r'<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">', doc)) != {
                    **{c: shell.address(path, f) for _, f, _, c, _ in shell.LANGS}, "x-default": shell.address(path)}:
                say("hreflang")
            if NAME in doc or DONE in doc:
                say("a sign for names is left in the text")
            if "{{" in doc or re.search(r">[^<]*\{\d\}[^<]*<", re.sub(r"<script.*?</script>", "", doc, flags=re.S)):
                say("a placeholder is left in the text")
            for url in set(re.findall(r'\s(?:href|src)="([^"#?]+)', doc)):
                if not re.match(r"[a-z]+:", url):
                    file = os.path.normpath(os.path.join(SITE, os.path.dirname(at), url)) if url[0] != "/" else os.path.join(SITE, url[1:])
                    if not os.path.isfile(file):
                        say(f"dead link {url}")
    return n, wrong
