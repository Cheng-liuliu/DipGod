"""Feature landing pages and Learn articles.

The words live in pipeline/content: features.py holds one entry per workspace module, learn/*.md
one file per article. Tables, charts and every figure in the text come from the day's data, so a
page never quotes an old number. build_pages.py calls build() and adds the result to the sitemap.

Article files start with a header of "key: value" lines, then Markdown (headings, lists, "| a | b |" tables,
the last with the first row as its head) with three additions:
  [text](feature:screener) (learn:slug) (indicator:vix) (stock:AAPL) (app:screener)   internal links
  [^key]                a numbered link to one of the "ref:" lines of the header
  {{name}}              a figure from values(), or on its own line a block from BLOCKS

Usage: python3 pipeline/build_content.py       lint() needs no data and runs on every pull request
"""
import bisect
import datetime as dt
import glob
import html
import json
import math
import os
import re
import shutil
import statistics
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pxstore
import signal_coverage
from content.indicators import NAMES as IND_NAMES
import site_shell as shell  # noqa: E402
from content.features import COPY  # noqa: E402
from content.tools import COPY as TOOL_COPY  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "site")
SITE_URL = (os.environ.get("SITE_URL") or "https://dipgod.com").rstrip("/")
LEARN = os.path.join(ROOT, "pipeline", "content", "learn")
esc = html.escape
CACHE = {}


def load(name):
    if name not in CACHE:
        with open(os.path.join(SITE, "data", f"{name}.json"), encoding="utf-8") as f:
            CACHE[name] = json.load(f)
    return CACHE[name]


def daily(i):
    """The VIX and the yield curve for every trading day; the site's own files keep one point a month
    before the last five years, which hides spikes."""
    if i not in CACHE:
        path = {"vix": "cboe/VIX.csv", "t10y2y": "fred/T10Y2Y.csv"}[i]
        with open(os.path.join(ROOT, "data", "raw", path), encoding="utf-8") as f:
            rows = [r.strip().split(",") for r in f][1:]
        CACHE[i] = [["-".join((r[0][6:], r[0][:2], r[0][3:5])) if "/" in r[0] else r[0], float(r[-1])] for r in rows if r[-1] not in ("", ".")]
    return CACHE[i]


# ------------------------------------------------------------------ small pieces
NAME, RAW = "\u2063", {}       # RAW: path -> page as written here, with the names still marked


def N(text):
    """Marks a name that comes from the data (a company, a person, a sector) with invisible signs, so that
    localize.py does not take it for a sentence. write() removes them."""
    return f"{NAME}{text}{NAME}"


def pct(v, d=1):
    if v is None:
        return "—"
    v = round(v, d)
    return (f"{v:+.{d}f}%" if v else f"{0:.{d}f}%").replace("-", "−")


def tone(v):
    return "up" if (v or 0) > 0 else "down" if (v or 0) < 0 else ""


def signed(v, d=1):
    return f'<span class="{tone(round(v or 0, d))}">{pct(v, d)}</span>'


def money(v):
    for size, unit in ((1e12, "T"), (1e9, "B"), (1e6, "M")):
        if abs(v) >= size:
            return f"${v / size:,.1f}{unit}"
    return f"${v:,.0f}"


def day(d):
    x = dt.date.fromisoformat(d)
    return f"{x:%b} {x.day}, {x.year}"


def stock_href(t):
    return f"../app.html#/overview?s={t}"


def logo(t):
    if os.path.exists(os.path.join(SITE, "assets", "logos", f"{t}.webp")):
        return f'<img class="ct-logo" src="../assets/logos/{t}.webp" alt="" width="28" height="28" loading="lazy">'
    return f'<i class="ct-logo">{esc(t[:1])}</i>'


def stock(t, name="", href=None):
    return (f'<a class="ct-stock" href="{href or stock_href(t)}">{logo(t)}<span><b>{esc(t)}</b>'
            + (f"<small>{N(esc(name))}</small>" if name else "") + "</span></a>")


def table(head, rows, cls=""):
    """The first column is the row's name; the rest are figures. A mark before a
    column's name hides it on small screens: + tablets and phones, * phones, ~ the narrowest phones."""
    hide = [{"+": " class=opt-m", "*": " class=opt", "~": " class=opt-s"}.get(h[:1], "") for h in head]
    th = "".join(f'<th scope="col"{x}>{h.lstrip("+*~")}</th>' for h, x in zip(head, hide))
    body = "".join("<tr>" + "".join(
        f'<th scope="row">{c}</th>' if not k else f'<td{hide[k]}>{c}</td>'
        for k, c in enumerate(r)) + "</tr>" for r in rows)
    return f'<div class="ct-table {cls}"><table><thead><tr>{th}</tr></thead><tbody>{body}</tbody></table></div>'


def window(title, side, body):
    return f'<div class="ct-win"><div class="ct-h"><strong>{title}</strong><span>{side}</span></div>{body}</div>'


def spark(pts):
    v = [p[1] if isinstance(p, list) else p for p in pts]
    lo, hi = min(v), max(v)
    d = " ".join(f"{k / (len(v) - 1) * 90:.1f},{26.5 - (y - lo) / ((hi - lo) or 1) * 25:.1f}" for k, y in enumerate(v))
    side = "up" if v[-1] >= v[0] else "down"
    return (f'<svg class="sp {side}" viewBox="0 0 90 28" preserveAspectRatio="none" aria-hidden="true">'
            f'<polygon class="ar" points="0,28 {d} 90,28"/><polyline class="sl" points="{d}"/></svg>')


def bar(v, top, both=False, cls=""):
    """A length in per cent of top; both=True draws from the middle."""
    w = min(1, abs(v) / (top or 1)) * (50 if both else 100)
    left = 0 if not both else 50 - (w if v < 0 else 0)
    return f'<i class="ct-bar{" both" if both else ""}"><u class="{cls or tone(v)}" style="left:{left:.1f}%;width:{w:.1f}%"></u></i>'


def ticks(lo, hi, n=4):
    raw = (hi - lo) / n
    mag = 10 ** math.floor(math.log10(raw))
    step = next(m * mag for m in (1, 2, 2.5, 5, 10) if m * mag >= raw)
    out, v = [], math.ceil(lo / step - 1e-9) * step
    while v <= hi + 1e-9:
        out.append(round(v, 6))
        v += step
    return out


NBER = [("1980-01", "1980-07"), ("1981-07", "1982-11"), ("1990-07", "1991-03"), ("2001-03", "2001-11"),
        ("2007-12", "2009-06"), ("2020-02", "2020-04")]


def plot(pts, name, unit="", dec=1, zones=(), recessions=False, base=None, lo=None, hi=None, caption="", steps=600, marks=(), bands=(), cols=(), notes=(), band="up"):
    """A line over time. zones: (from, to, class) bands in which the line changes colour. Axis labels are
    HTML, so they keep their size when the drawing is stretched to the width of the page.
    marks: (day, "buy" or "sell") on days that are in pts. bands: (first day, last day, big, small) stretches of time
    drawn in the colour of band, with a label above. cols: (day, height 0 to 1) bars along the bottom. notes: (day, text) under the line."""
    if len(pts) > steps * 2 + 200:                       # the low and the high of each step keep every spike; days with a mark stay
        k, thin, keep = math.ceil(len(pts) / steps), [], {d for d, _ in marks}
        for i in range(0, len(pts), k):
            part = pts[i:i + k]
            thin += sorted({tuple(min(part, key=lambda p: p[1])), tuple(max(part, key=lambda p: p[1])), *(tuple(p) for p in part if p[0] in keep)})
        pts = thin + ([pts[-1]] if thin[-1][0] != pts[-1][0] else [])
    xs = [dt.date.fromisoformat(p[0]).toordinal() for p in pts]
    ys = [p[1] for p in pts]
    lo = min(ys) if lo is None else lo
    hi = max(ys) if hi is None else hi
    pad = (hi - lo) * .05
    lo, hi = (lo if lo == 0 else lo - pad), (hi if hi == 0 else hi + pad)

    def X(x):
        return (x - xs[0]) / (xs[-1] - xs[0]) * 1000

    def Y(y):
        return (hi - y) / (hi - lo) * 300
    line = "M" + "L".join(f"{X(x):.1f},{Y(y):.1f}" for x, y in zip(xs, ys))
    under = over = ""
    if recessions:
        for a, b in NBER:
            x0, x1 = X(dt.date.fromisoformat(a + "-01").toordinal()), X(dt.date.fromisoformat(b + "-28").toordinal())
            if x0 >= 0:
                under += f'<rect class="rec" x="{x0:.1f}" y="0" width="{max(2, x1 - x0):.1f}" height="300"/>'
    uid = re.sub(r"\W", "", name.lower())
    for k, (a, b, cls) in enumerate(zones):
        top, bot = Y(min(hi, b)), Y(max(lo, a))
        under += f'<rect class="z {cls}" x="0" y="{top:.1f}" width="1000" height="{bot - top:.1f}"/>'
        over += (f'<clipPath id="{uid}{k}"><rect x="0" y="{top:.1f}" width="1000" height="{bot - top:.1f}"/></clipPath>'
                 f'<path class="ln {cls}" clip-path="url(#{uid}{k})" d="{line}"/>')
    if base is not None:
        y = Y(base)
        under += (f'<path class="area" d="{line}L1000,{y:.1f}L0,{y:.1f}Z"/>' if not zones else "") + f'<line class="base" x1="0" x2="1000" y1="{y:.1f}" y2="{y:.1f}"/>'
    signs = ""
    num = lambda d: min(xs[-1], max(xs[0], dt.date.fromisoformat(d).toordinal()))  # noqa: E731
    for a, b, big, small in bands:
        x0, x1 = X(num(a)), X(num(b))
        x1 = max(x1, x0 + 7)
        under += f'<rect class="z {band}" x="{x0:.1f}" y="0" width="{x1 - x0:.1f}" height="300"/>'
        if big:
            signs += f'<em class="ct-band" style="left:{(x0 + x1) / 20:.1f}%"><b>{big}</b>{small}</em>'
    if bands:
        over += f'<clipPath id="{uid}b">{re.sub(f" class=.z {band}.", "", "".join(re.findall(f"<rect class=.z {band}.[^>]*>", under)))}</clipPath><path class="ln {band}" clip-path="url(#{uid}b)" d="{line}"/>'
    if cols:
        w = 1000 / (xs[-1] - xs[0]) * 24
        under += '<g class="cols">' + "".join(f'<rect x="{X(num(d)):.1f}" y="{300 - h * 90:.1f}" width="{w:.1f}" height="{h * 90:.1f}"/>' for d, h in cols) + "</g>"
    grid = labels = ""
    for v in ticks(lo, hi):
        grid += f'<line x1="0" x2="1000" y1="{Y(v):.1f}" y2="{Y(v):.1f}"/>'
        labels += f'<span style="top:{Y(v) / 3:.1f}%">{f"{v:,.6f}".rstrip("0").rstrip(".")}{unit}</span>'
    first, last = dt.date.fromordinal(xs[0]).year, dt.date.fromordinal(xs[-1]).year
    step = max(1, math.ceil((last - first) / 6))
    if step > 2:
        step = next(s for s in (5, 10, 20, 50) if s >= step)
    years = ""
    for y in range(first + 1, last + 1):
        x = X(dt.date(y, 1, 1).toordinal()) / 10
        if y % step == 0 and 3 < x < 97:
            years += f'<span style="left:{x:.1f}%">{y}</span>'
    at = dict(zip((p[0] for p in pts), zip(xs, ys)))
    signs += "".join(f'<i class="ct-mark {side}" style="left:{X(at[d][0]) / 10:.2f}%;top:{Y(at[d][1]) / 3:.2f}%">{"B" if side == "buy" else "S"}</i>' for d, side in marks)
    for d, text, *side in notes:
        k = min(range(len(xs)), key=lambda i: abs(xs[i] - num(d)))
        signs += f'<em class="ct-note {"".join(side)}" style="left:{X(xs[k]) / 10:.1f}%;top:{Y(ys[k]) / 3:.1f}%">{text}</em>'
    data = json.dumps([[x - xs[0] for x in xs], [round(y, dec + 1) for y in ys]], separators=(",", ":"))
    return (f'<figure class="ct-plot{" bands" if bands else ""}" data-from="{pts[0][0]}" data-unit="{unit}" data-dec="{dec}" data-lo="{lo:.4f}" data-hi="{hi:.4f}">'
            f'<div class="ct-in"><svg viewBox="0 0 1000 300" preserveAspectRatio="none" role="img" aria-label="{esc(name)}">'
            f'<g class="grid">{grid}</g>{under}<path class="ln" d="{line}"/>{over}</svg>{signs}<div class="ct-y">{labels}</div></div>'
            f'<div class="ct-x">{years}</div><script type="application/json">{data}</script>'
            + (f"<figcaption>{caption}</figcaption>" if caption else "") + "</figure>")


# ------------------------------------------------------------------ blocks from the day's data
PARTS = {"trend": "Trend", "vol": "Volatility", "sentiment": "Sentiment", "macro": "Economy", "liquidity": "Liquidity"}
KINDS = {"cup": "Cup with handle", "ihs": "Inverse head and shoulders", "dbot": "Double bottom", "atri": "Ascending triangle",
         "flag": "Bull flag", "hs": "Head and shoulders", "dtop": "Double top", "dtri": "Descending triangle"}
BULL = ("cup", "ihs", "dbot", "atri", "flag")
ROLES = {"ceo": "CEO", "cfo": "CFO", "coo": "COO", "pres": "President", "chair": "Chair", "officer": "Officer",
         "director": "Director", "owner": "10% owner"}


def names():
    if "names" not in CACHE:
        CACHE["names"] = {s["t"]: s["n"] for s in load("screener")["stocks"]}
    return CACHE["names"]


def zone(v):
    return "hot" if v >= 80 else "warm" if v >= 60 else "mid" if v > 40 else "cool" if v > 20 else "cold"


def b_score():
    c = load("catalog")["composite"]
    rows = "".join(f'<div><span>{PARTS[k]}</span>{bar(p["score"], 100, cls="ink")}<b>{p["score"]:.0f}</b></div>' for k, p in c["subs"].items())
    h = c["history"]
    past = "".join(f"<li><span>{t}</span><b>{h[k][1]:.0f}</b></li>" for k, t in (("w1", "Week ago"), ("m1", "Month ago"), ("y1", "Year ago")))
    s = c["score"]
    return window("Market score", day(c["as_of"]),
                  f'<div class="ct-score"><div><b class="big">{s:.0f}<small>/ 100</small></b><div class="ct-scale"><i style="left:{s:.1f}%"></i></div>'
                  f'<div class="ct-ends"><span>Very weak</span><span>Overheated</span></div><ul>{past}</ul></div><div class="ct-parts">{rows}</div></div>'
                  + plot([p for p in c["series"] if p[0] >= "2006"], "Market score since 2006", dec=0, lo=0, hi=100,
                         zones=((0, 20, "cold"), (80, 100, "hot"))))


def b_signals():
    r, n = load("recent"), names()
    cap = {s["t"]: s["cap"] or 0 for s in load("screener")["stocks"]}
    top = sorted((t for t in r["rows"] if t in n), key=lambda t: -cap[t])[:10]
    rows = [[stock(t, n[t]), f'<em class="sig-tag {"up" if r["rows"][t][1] == "buy" else "down"}">{r["rows"][t][1].capitalize()}</em>',
             day(r["rows"][t][0]), f'{r["rows"][t][3]:,.2f}'] for t in sorted(top, key=lambda t: r["rows"][t][0], reverse=True)]
    return window("Latest signals", f'{len(r["rows"])} in the past month', table(["Stock", "Signal", "~Date", "*Price"], rows))


def signs_of(t):
    """A company's prices and the places of its buy and sell signals in them."""
    path = os.path.join(SITE, "data", "px", f"{t}.js")
    with open(path, encoding="utf-8") as f:
        sides = [[int(i) for i in x.split(",") if i] for x in re.search(r'"s":\[\[([\d,]*)\],\[([\d,]*)\]\]', f.read()).groups()]
    return pxstore.read(path), sides


def marked(t, since, until="9999"):
    """A company's price with every signal it was given."""
    rows, sides = signs_of(t)
    pts = [r[:2] for r in rows if since <= r[0] <= until]
    signs = sorted((rows[i][0], side) for side, idx in zip(("buy", "sell"), sides) for i in idx if since <= rows[i][0] <= until)
    return window(stock(t, names().get(t, t)), "Buy (B) and sell (S) signals", plot(pts, f"{t} share price with buy and sell signals", dec=2, marks=signs))


CORP = r"(,? (Inc|Corporation|Company|Limited|Ltd|plc|PLC|N\.V|S\.A|AG|SE|Holdings?|Incorporated|Manufacturing)\.?)+$"


def tidy(name):
    """A company or fund name without the exchange's paperwork."""
    name = re.sub(r"^State Street (SPDR )?|Morningstar | Unit$|Trust Unit$|^(iShares (Inc|Trust)|KraneShares Trust) (?=iShares|KraneShares)", "", name)
    return re.sub(r"( \(The\)| Sponsored| Unsponsored| Registered| New York Registry| Class [A-C]( .*)?| +SE ADS| Subordinate Voting)+$", "", name).strip()


def cards(tickers, names_):
    """The last signal of each stock or fund, one small card each, newest first."""
    last, out = load("last_signals")["rows"], ""
    for t in sorted((t for t in tickers if last.get(t)), key=lambda t: last[t][0], reverse=True):
        d, side = last[t][:2]
        out += (f'<a href="{stock_href(t)}">{logo(t)}<span><b>{esc(t)}</b><small>{N(esc(short(names_[t])))}</small></span>'
                f'<span><em class="sig-tag {"up" if side == "buy" else "down"}">{side.capitalize()}</em><small>{day(d)}</small></span></a>')
    return f'<div class="ct-sigs">{out}</div>'


def to_app(route, words):
    return f'<p class="lp-more"><a class="btn btn-lg" href="../app.html#/{route}">{words}</a></p>'


def first_year():
    """The rule needs most of two years of prices, so signals start later than the charts."""
    return min(load("signal_coverage")["months"])[:4]


def short(name):
    return re.sub(r"[ ,]+(&( Co\.?)?|and)$", "", re.sub(CORP, "", tidy(name)))


def b_stock_signals():
    """The largest companies and the best-known funds with their last signal; the whole list is in the workspace."""
    last = load("last_signals")["rows"]          # a new company has no signal yet
    big = [s["t"] for s in signal_coverage.largest(load("screener")["stocks"]) if last.get(s["t"])][:18]
    return cards(big + FUNDS, {**funds(), **names()}) + to_app("screener", "Show all signals")


def funds():
    return {r["t"]: r["n"] for r in load("extra_rows")["rows"]}


FUNDS = "SPY QQQ DIA IWM SMH GLD".split()


def b_calls():
    """The homepage's chart of past signals: modules.js fills it."""
    return ('<div class="lw" data-mod="calls"><div class="lw-main"><div class="lw-list"></div><div class="lw-chart"><div class="lw-head"></div><div class="plot"></div></div></div>'
            f'<div class="lw-more"><form class="tl-find" role="search" autocomplete="off"><label class="tl-box">{shell.icon("search")}<input type="text" name="s" placeholder="Search any stock or ETF" aria-label="Search any stock or ETF" role="combobox" aria-expanded="false" aria-controls="lwHits" autocapitalize="characters" spellcheck="false"></label><ul id="lwHits" role="listbox" hidden></ul></form></div></div>')


def b_dots():
    """65 of 100 against 28 of 100, as dots."""
    near = load("signal_coverage")["near"]["big"]
    side = lambda v, title, cls: (f'<div class="{cls}"><b>{v}%</b><span>{title}</span><div role="img" aria-label="{v} of 100">'  # noqa: E731
                                  + "".join(f'<i{" class=on" if k < v else ""}></i>' for k in range(100)) + "</div></div>")
    return f'<div class="ct-dots">{side(near[0], "of our buy signals", "up")}{side(near[1], "of ordinary days", "")}</div>'


def b_near():
    """How close signals come to the turn, against any day of the same stocks."""
    near = load("signal_coverage")["near"]
    out = ""
    for title, k, cls in (("Buy signals within 10% of the low", 0, "up"), ("Sell signals within 10% of the high", 2, "down")):
        out += f"<h3>{title}</h3>" + "".join(
            f'<div><span>{name}</span><span class="two">{bar(near[g][k], 100, cls=cls)}{bar(near[g][k + 1], 100, cls="ink")}</span>'
            f'<span class="two"><b>{near[g][k]}%</b><small>{near[g][k + 1]}%</small></span></div>'
            for g, name in (("big", "100 largest companies"), ("sp500", "S&amp;P 500 stocks"), ("all", "All stocks and ETFs")))
    return window("Signals against any other day", '<b class="ct-leg">Any day</b>', f'<div class="ct-near">{out}</div>')


def stretches(months, n=10, gap=4):
    """The n months with the highest counts, joined when they are at most gap months apart: [(first, last, count of everything between)]."""
    at = lambda m: int(m[:4]) * 12 + int(m[5:]) - 1  # noqa: E731
    out = []
    for m in sorted(sorted(months, key=lambda m: -months[m])[:n]):
        if out and at(m) - at(out[-1][1]) <= gap:
            out[-1][1] = m
        else:
            out.append([m, m])
    return [(a, b, sum(v for m, v in months.items() if a <= m <= b)) for a, b in out]


def month_bands(months, noun="", **kw):
    out = []
    for a, b, k in stretches(months, **kw):
        x, y = dt.date.fromisoformat(a + "-01"), dt.date.fromisoformat(b + "-01")
        name = f"{y:%b %Y}" if a == b else f"{x:%b}–{y:%b %Y}" if a[:4] == b[:4] else f"{x:%b %Y}–{y:%b %Y}"
        out.append((a + "-01", (y + dt.timedelta(31)).replace(day=1).isoformat(), name, f"{k:,} {noun}" if noun else ""))
    return out


def b_zones():
    """The S&P 500 with the stretches in which most buy signals came."""
    months = load("signal_coverage")["months"]
    pts = [p for p in spx() if p[0] >= first_year()]
    top = max(months.values())
    lo, hi = min(p[1] for p in pts), max(p[1] for p in pts)
    return window("S&amp;P 500", '<b class="ct-leg up">Most buy signals</b>', plot(
        pts, "S&P 500 with the months of most buy signals", dec=0, lo=lo - (hi - lo) * .32, hi=hi * 1.1, steps=500,
        bands=month_bands(months, "buys"), cols=[(m + "-01", v / top) for m, v in months.items()]))


def b_wins():
    tiles = "".join(
        f'<a class="win {tone(r[2])}" href="{stock_href(r[0])}" title="{r[3]} → {r[4]}"><div><span>{logo(r[0])}<strong>{esc(r[0])}</strong></span>'
        f'<b>{"+" if r[2] > 0 else "−"}{abs(r[2])}%</b><small>after {r[1]} signal</small><div class="win-c"></div></div></a>' for r in load("wins")[:12])
    return f'<div class="lp-wins" data-mod="wins">{tiles}</div>'


def b_patterns():
    p, n = load("patterns"), names()
    cap = {s["t"]: s["cap"] or 0 for s in load("screener")["stocks"]}
    rows = [[stock(r["t"], n.get(r["t"], "")), KINDS[r["k"]], f'<span class="ct-sp">{spark(r["c"])}</span>', day(r["d"]), f'{r["goal1"]:,.2f}', f'{r["goal"]:,.2f}', f'{r["fail"]:,.2f}']
            for r in sorted(p["rows"], key=lambda r: (r["k"] not in BULL, -cap.get(r["t"], 0)))[:8]]
    return window("New breakouts", f'{len(p["rows"])} stocks', table(["Stock", "*Pattern", "*Chart", "+Breakout", "Target 1", "+Target 2", "Fails at"], rows))


SHAPES = {  # points of the price line in a 120 by 70 box, then the line it breaks through
    "cup": ([(2, 24)] + [(48 - 36 * math.cos(math.pi * k / 14), 14 + 40 * math.sin(math.pi * k / 14)) for k in range(15)] + [(92, 25), (98, 23), (116, 4)], (12, 14, 104, 14)),
    "ihs": ([(2, 12), (18, 42), (32, 22), (54, 62), (74, 22), (90, 42), (102, 22), (116, 6)], (28, 22, 106, 22)),
    "dbot": ([(2, 8), (28, 58), (54, 26), (82, 58), (102, 26), (116, 6)], (48, 26, 108, 26)),
    "atri": ([(2, 62), (22, 20), (38, 50), (56, 20), (70, 38), (84, 20), (92, 28), (100, 20), (116, 4)], (16, 20, 106, 20)),
    "flag": ([(2, 66), (40, 14), (50, 26), (60, 18), (70, 30), (80, 22), (90, 32), (98, 20), (116, 2)], (40, 13, 102, 22)),
    "hs": ([(2, 58), (18, 28), (32, 48), (54, 8), (74, 48), (90, 28), (102, 48), (116, 64)], (28, 48, 106, 48)),
    "dtop": ([(2, 62), (28, 12), (54, 44), (82, 12), (102, 44), (116, 64)], (48, 44, 108, 44)),
    "dtri": ([(2, 8), (22, 50), (38, 20), (56, 50), (70, 32), (84, 50), (92, 42), (100, 50), (116, 66)], (16, 50, 106, 50)),
}


def b_shapes():
    out = ""
    for k, (pts, ln) in SHAPES.items():
        d = " ".join(f"{x:.4g},{y:.4g}" for x, y in pts)
        out += (f'<a class="{"up" if k in BULL else "down"}" href="../learn/chart-patterns.html#{anchor(KINDS[k])}"><svg viewBox="0 0 120 70" aria-hidden="true"><line x1="{ln[0]}" y1="{ln[1]}" x2="{ln[2]}" y2="{ln[3]}"/>'
                f'<polyline points="{d}"/></svg><b>{KINDS[k]}</b><small>{"Bullish" if k in BULL else "Bearish"}</small></a>')
    return f'<div class="ct-shapes">{out}</div>'


def b_odds():
    o = load("patterns")["odds"]
    rows = [[KINDS[k], f'{o[k]["n"]:,}', f'{o[k]["hit1"]:.0f}%', f'{o[k]["any1"]:.0f}%', f'{o[k]["hit"]:.0f}%', f'{o[k]["fail1"]:.0f}%'] for k in KINDS]
    return table(["Pattern", "Past cases", "Target 1", "Random day", "Target 2", "Failed first"], rows)


def b_mail():
    rows = "".join(f'<div class="ml-r">{logo(r["t"])}<span><strong>{r["t"]}</strong><small>{N(esc(r["n"]))}</small></span>'
                   f'<em class="{"up" if r["k"][0] == "low" else "down"}">{"Buy" if r["k"][0] == "low" else "Sell"}</em></div>' for r in load("landing")["mail"])
    return (f'<div class="lp-mail ct-mail"><div class="ml-letter"><div class="ml-h">{shell.MARK}<strong>New signals today</strong></div>{rows}<b class="ml-n">{rows.count("ml-r")}</b></div>'
            '<svg class="ml-env" viewBox="0 0 400 170" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0L200 96L400 0V170H0Z"/>'
            '<path class="fold" d="M0 170L162 78M400 170L238 78"/></svg></div>')


def ind(i):
    if "ind" not in CACHE:
        CACHE["ind"] = {x["id"]: x for x in load("catalog")["indicators"]}
    return CACHE["ind"].get(i)


UNIT = {"%": "%", "十亿美元": "B", "万亿美元": "T", "倍": "×"}


def reading(i):
    x = ind(i)
    v = f'{x["latest"]["value"]:,.{x["dec"]}f}{UNIT.get(x["unit"], "")}'
    return ("$" + v if x["unit"].endswith("亿美元") else v).replace("-", "−")


FAR = """vix vvix skew move t10y2y dgs10 dgs2 mortgage30 fedfunds cpi_yoy core_pce_yoy wage_yoy gas_price mich_exp unrate icsa jolts nfp_chg umcsent gdp_qoq rsafs_yoy
 indpro_yoy corp_profits_yoy building_permits new_home_sales home_price_yoy hy_oas cc_delinq buffett cape breadth_200 nh_nl oil dxy nfci m2_yoy savings_rate crypto_fng""".split()


def b_indicators():
    """The well-known indicators that are furthest from the middle of their past five years."""
    rows, near = [], [x for x in map(ind, FAR) if x and x["latest"].get("pct_5y") is not None]
    for x in sorted(near, key=lambda x: -abs(x["latest"]["pct_5y"] - 50))[:10]:
        p = x["latest"]["pct_5y"]
        side = "hot" if p > 50 else "cold"
        text = ("Highest" if p > 50 else "Lowest") + " in 5 years" if min(p, 100 - p) < .5 else f"Higher than {min(99, p):.0f}%" if p > 50 else f"Lower than {min(99, 100 - p):.0f}%"
        rows.append([f'<a href="../indicators/{x["id"]}.html">{esc(ind_name(x["id"]))}</a>', reading(x["id"]), f'<span class="ct-far {side}">{text}</span>',
                     f'<span class="ct-rank"><i class="{side}" style="left:{p:.0f}%"></i></span>'])
    return window("Unusually high or low today", f'{len(load("catalog")["indicators"])} indicators', table(["Indicator", "Now", "Past 5 years", "*Low to high"], rows, "far"))


def heat(v, d=1, full=14):
    a = min(.62, abs(v or 0) / full * .54 + .07)
    return f'<span class="ct-heat" style="background:rgba({"0,193,4" if (v or 0) >= 0 else "247,77,5"},{a:.2f})">{pct(v, d)}</span>'


def b_sectors():
    s = load("sectors")
    rows = [[f'{N(esc(x["name"]))} <small>{x["etf"]}</small>'] + [heat(x["ret"][k]) for k in ("w", "m", "m3", "y1")]
            for x in sorted(s["sectors"], key=lambda x: -(x["ret"]["m"] or 0))]
    return window("Sector performance", day(s["as_of"]), table(["Sector", "~1 week", "1 month", "*3 months", "1 year"], rows, "heat"))


def b_industries():
    s = sorted(load("sectors")["industries"], key=lambda x: -(x["ret"]["m3"] or 0))
    top = max(abs(x["ret"]["m3"] or 0) for x in s)

    def side(rows):
        return "".join(f'<div><span>{N(esc(x["name"]))}</span>{bar(x["ret"]["m3"], top)}<b class="{tone(x["ret"]["m3"])}">{pct(x["ret"]["m3"])}</b></div>' for x in rows)
    return (f'<div class="ct-two"><div class="ct-win"><div class="ct-h"><strong>Leading</strong><span>3 months</span></div><div class="ct-parts">{side(s[:8])}</div></div>'
            f'<div class="ct-win"><div class="ct-h"><strong>Lagging</strong><span>3 months</span></div><div class="ct-parts">{side(s[::-1][:8])}</div></div></div>')


def b_global():
    g = load("global")
    rows = [[f'<img class="flag" src="../assets/flags/{m["id"]}.svg" alt="" width="21" height="14">{N(esc(m["name"]))} <small>{N(esc(m["index"]))}</small>', f'<span class="ct-sp">{spark(m["spark"])}</span>', signed(m["ret"]["m"]), signed(m["ret"]["ytd"]), signed(m["ret"]["y1"])]
            for m in sorted(g["markets"], key=lambda m: -(m["ret"]["ytd"] or 0))]
    return window("Major stock markets", day(g["as_of"]), table(["Market", "*1 year", "*1 month", "This year", "12 months"], rows))


FEAR = {"extreme_fear": "Extreme fear", "fear": "Fear", "neutral": "Neutral", "greed": "Greed", "extreme_greed": "Extreme greed"}


def b_share():
    r = load("crypto")["regimes"]
    parts = "".join(f'<i class="{x["key"]}" style="flex:{x["pct"]}"></i>' for x in r)
    keys = "".join(f'<li><i class="{x["key"]}"></i>{FEAR[x["key"]]}<b>{x["pct"]:.0f}%</b></li>' for x in r)
    return f'<div class="ct-share"><div>{parts}</div><ul>{keys}</ul></div>'


def fear_word(v):
    return next(FEAR[x["key"]] for x in load("crypto")["regimes"] if x["lo"] <= v <= x["hi"])


def b_fear():
    c = load("crypto")
    v = c["latest"]["value"]
    return window("Crypto fear and greed", day(c["latest"]["date"]),
                  f'<div class="ct-now"><b class="big">{v}</b><strong>{fear_word(v)}</strong></div>'
                  + plot(c["fng_series"], "Crypto Fear and Greed Index", dec=0, lo=0, hi=100, zones=((0, 25, "cold"), (75, 100, "hot"))))


def face(f):
    return (f'<img class="ct-logo" src="../assets/filers/{f["id"]}.webp" alt="" width="28" height="28" loading="lazy">' if f["img"]
            else f'<i class="ct-logo">{esc(f["name"][0])}</i>')


def b_holdings():
    """What famous investors traded most in the latest quarter."""
    h = load("holdings")
    want = ("Warren Buffett", "Cathie Wood", "Bill Ackman", "Ray Dalio", "George Soros", "Stanley Druckenmiller", "David Tepper", "Li Lu")

    def most(f, side):
        x = max((x for x in f["changes"] if x["dval"] * side > 0), key=lambda x: abs(x["dval"]), default=None)
        if not x:
            return "–"
        name = f'<a href="{stock_href(x["ticker"])}"><b>{x["ticker"]}</b></a>' if x.get("ticker") else f"<b>{N(esc(tidy(x['name'])))}</b>"
        return f'{name}<small class="{tone(side)}">{"+" if side > 0 else "−"}{money(abs(x["dval"]) * 1e6)}</small>'
    rows = [[f'<a class="ct-stock" href="../app.html#/holdings?f={f["id"]}">{face(f)}<span><b>{N(esc(f["person"]))}</b><small>{N(esc(f["name"]))}</small></span></a>', most(f, 1), most(f, -1), money(f["value"])]
            for f in sorted((f for f in h["filers"] if f["person"] in want and f["quarter"] == h["quarter"]), key=lambda f: want.index(f["person"]))]
    return window("Latest moves of famous investors", f'Q{h["quarter"][-1]} {h["quarter"][:4]}', table(["Investor", "Bought most", "Sold most", "*Portfolio"], rows, "moves"))


def b_flows():
    h = load("holdings")

    def side(title, rows):
        return (f'<div class="ct-win"><div class="ct-h"><strong>{title}</strong><span>Investors</span></div>'
                + table(["Stock", "Investors"], [[stock(r["t"], r["n"]), str(len(r["by"]))] for r in rows[:6]], "bare") + "</div>")
    return f'<div class="ct-two">{side("Most bought", h["bought"])}{side("Most sold", h["sold"])}</div>'


def insider_rows(rows):
    n = names()
    return [[stock(r[1], n.get(r[1], "")), f'{N(esc(r[2].title() if r[2].isupper() else r[2]))} <small>{ROLES.get(r[3], r[3])}</small>', f"<b>{money(r[4])}</b>", day(r[0])] for r in rows[:8]]


def b_insiders():
    """The month in four figures, then the largest purchases."""
    d = load("insiders")
    m = d["win"]["m"].values()
    n, bought, sellers, sold = (sum(v[k] for v in m) for k in range(4))
    nums = "".join(f'<div><span>{t}</span><b{c}>{v}</b></div>' for t, v, c in (
        ("Insiders buying", f"{n:,}", ""), ("Bought", money(bought), ' class="up"'), ("Insiders selling", f"{sellers:,}", ""), ("Sold", money(sold), ' class="down"')))
    return window("Largest purchases", "past month", f'<div class="ct-nums">{nums}</div>' + table(["Stock", "*Buyer", "Value", "*Date"], insider_rows(d["big"])))


def b_ins_sales():
    return window("Largest sales", "past month", table(["Stock", "*Seller", "Value", "*Date"], insider_rows(load("insiders")["sold"])))


def b_buysell():
    m = load("insiders")["months"][-24:]
    top = max(max(x[1], x[2]) for x in m)
    cols = "".join(f'<div title="{x[0]}: {x[1]} buying, {x[2]} selling"><i class="up" style="height:{x[1] / top * 100:.1f}%"></i><i class="down" style="height:{x[2] / top * 100:.1f}%"></i></div>' for x in m)
    years = "".join(f'<span style="left:{k / len(m) * 100:.1f}%">{x[0][:4]}</span>' for k, x in enumerate(m) if x[0].endswith("-01"))
    return ('<figure class="ct-cols"><div class="ct-key"><span><i class="up"></i>Companies with insiders buying</span><span><i class="down"></i>Companies with insiders selling</span></div>'
            f'<div class="ct-bars">{cols}</div><div class="ct-x">{years}</div></figure>')


def drawdown():
    m = load("history")["markets"][0]["m"]
    y, mo, peak, out = 1927, 12, 0, []
    for v in m:
        peak = max(peak, v)
        out.append([f"{y}-{mo:02d}-28", (v / peak - 1) * 100])
        y, mo = (y, mo + 1) if mo < 12 else (y + 1, 1)
    return out


def b_drawdown():
    return plot(drawdown(), "S&P 500 below its last peak", unit="%", dec=0, hi=0, base=0)


def falls():
    return load("panic")["markets"][0]["past"]


def b_falls():
    rows = [[f'{day(p["peak"])}', f'{day(p["low"])}', f'<span class="down">{pct(p["depth"])}</span>', f'{p["days"]:,}', f'{p["rec"]:,}' if p["rec"] else "—"]
            for p in sorted(falls(), key=lambda p: p["depth"])[:10]]
    return table(["Peak", "*Low", "Fall", "*Trading days to the low", "Days back to the peak"], rows)


def b_falls_win():
    return window("S&P 500 below its last peak", "since 1928", b_drawdown())


def b_recent_falls():
    rows = [[f'{day(p["peak"])}', f'{day(p["low"])}', f'<span class="down">{pct(p["depth"])}</span>', f'{p["days"]:,}', f'{p["rec"]:,}' if p["rec"] else "—"]
            for p in falls()[::-1][:8]]
    return table(["Peak", "*Low", "Fall", "*Trading days to the low", "Days back to the peak"], rows)


EVENTS = {"any": "Any day", "drop3": "Day down 3% or more", "off10": "First close 10% below the peak", "off20": "First close 20% below the peak",
          "vix30": "VIX closes above 30", "death": "50-day average falls below the 200-day"}


def events(keys):
    e = {x["k"]: x for x in load("history")["markets"][0]["events"]}
    return table(["After", "Times", "*3 months", "12 months", "Higher a year later"],
                 [[EVENTS[k], f'{e[k]["n"]:,}', signed(e[k]["fwd"]["3m"][0]), signed(e[k]["fwd"]["12m"][0]), f'{e[k]["fwd"]["12m"][1]}%'] for k in keys])


def buckets(i, dec=1):
    b = next(x for x in load("research")["base"] if x["id"] == i)
    now, rows = ind(i)["latest"]["value"], []
    for x in b["buckets"]:
        lo, hi = x["lo"], x["hi"]
        f = f"{{:.{dec}f}}"
        name = f"Below {f.format(hi)}" if lo is None else f"Above {f.format(lo)}" if hi is None else f"{f.format(lo)} to {f.format(hi)}"
        here = (lo is None or now >= lo) and (hi is None or now < hi)
        rows.append([name.replace("-", "−") + (' <em class="sig-tag">now</em>' if here else ""), signed(x["fwd"]["3m"]["med"]), signed(x["fwd"]["12m"]["med"]), f'{x["fwd"]["12m"]["win"]:.0f}%'])
    return table(["Reading", "3 months later", "12 months later", "Higher a year later"], rows)


def b_fall_types():
    p = falls()
    small, big = [x for x in p if x["depth"] > -20], [x for x in p if x["depth"] <= -20]
    mid = lambda g, k: statistics.median(x[k] for x in g)  # noqa: E731
    return table(["", "Fell 10% to 20%", "Fell 20% or more"], [
        ["Times since 1928", str(len(small)), str(len(big))],
        ["Typical fall"] + [f'<span class="down">{pct(mid(g, "depth"), 0)}</span>' for g in (small, big)],
        ["Trading days to the low"] + [f'{mid(g, "days"):.0f}' for g in (small, big)],
        ["Days back to the peak"] + [f'{mid(g, "rec"):.0f}' for g in (small, big)],
        ["Longest way back"] + [f'{max(x["rec"] for x in g):,}' for g in (small, big)]])


def b_berkshire():
    """Berkshire's ten largest holdings, each with what it did in the quarter."""
    f = next(x for x in load("holdings")["filers"] if x["id"] == "berkshire")
    did, top = {x["name"]: x for x in f["changes"]}, f["top"][:10]
    name = lambda x: stock(x["ticker"], x["name"]) if x.get("ticker") else N(esc(x["name"]))  # noqa: E731
    move = lambda x: f'{act(x)}<small class="{tone(x["dval"])}">{"+" if x["dval"] > 0 else "−"}{money(abs(x["dval"]) * 1e6)}</small>' if x else "–"  # noqa: E731
    rows = [[name(x), money(x["value"]), f'{x["weight"]:.1f}%', move(did.get(x["name"]))] for x in top]
    return window("Berkshire Hathaway", f'Q{f["quarter"][-1]} {f["quarter"][:4]}', table(["Stock", "*Value", "*Portfolio", "Last quarter"], rows, "moves"))


CASES = os.path.join(ROOT, "pipeline", "content", "cases.json")       # written by freeze_cases.py
RULES = {     # what confirms a pattern, the usual target and the usual stop
    "cup": ("A close above the rim of the cup", "Depth of the cup, added to the rim", "Below the low of the handle"),
    "ihs": ("A close above the neckline", "Head to neckline, added to the neckline", "Below the right shoulder"),
    "dbot": ("A close above the high between the two lows", "Height of the W, added to the breakout", "Back below the middle of the W"),
    "atri": ("A close above the flat top", "Widest part of the triangle, added to the top", "Below the last higher low"),
    "flag": ("A close above the top of the flag", "Length of the pole, added to the breakout", "Below the low of the flag"),
    "hs": ("A close below the neckline", "Head to neckline, taken off the neckline", "Above the right shoulder"),
    "dtop": ("A close below the low between the two highs", "Height of the M, taken off the breakdown", "Back above the middle of the M"),
    "dtri": ("A close below the flat bottom", "Widest part of the triangle, taken off the bottom", "Above the last lower high"),
}


def cases(name):
    if "cases" not in CACHE:
        with open(CASES, encoding="utf-8") as f:
            CACHE["cases"] = json.load(f)
    return CACHE["cases"][name]


def b_pattern(k):
    """The shape with its breakout, target and stop, next to the rules for trading it."""
    pts, ln = SHAPES[k]
    up, lvl, (x1, y1) = k in BULL, ln[3], pts[-2]
    ys = [y for _, y in pts]
    tall = pts[0][1] - pts[1][1] if k == "flag" else max(ys[:-1]) - lvl if up else lvl - min(ys)
    s = -1 if up else 1                                   # up the page is a smaller y
    goal, stop, xb = lvl + s * tall, lvl - s * tall / 2, 107
    after = [(xb + 9, lvl + s * tall * .4), (xb + 19, lvl + s * tall * .22), (xb + 40, goal)]
    top, bottom = min(ys + [goal]) - 12, max(ys + [stop]) + 12
    poly = lambda p, c: f'<polyline class="{c}" points="{" ".join(f"{x:.4g},{y:.4g}" for x, y in p)}"/>'  # noqa: E731
    lab = lambda y, t, c="": f'<text class="{c}" x="208" y="{y + 3:.4g}" text-anchor="end">{t}</text>'  # noqa: E731
    act, goal_t, stop_t = RULES[k]
    return (f'<div class="ct-pat {"up" if up else "down"}"><svg viewBox="0 {top:.4g} 210 {bottom - top:.4g}" role="img" aria-label="{KINDS[k]}: breakout, target and stop">'
            f'<line x1="{ln[0]}" y1="{ln[1]}" x2="{xb + 44}" y2="{lvl}"/><line class="g" x1="{xb}" x2="166" y1="{goal:.4g}" y2="{goal:.4g}"/><line class="s" x1="{xb}" x2="166" y1="{stop:.4g}" y2="{stop:.4g}"/>'
            f'{poly(pts[:-1] + [(xb, lvl)], "p")}{poly([(xb, lvl)] + after, "a")}<circle cx="{xb}" cy="{lvl}" r="3.2"/>'
            f'{lab(goal, "Target", "g")}{lab(lvl, "Breakout" if up else "Breakdown")}{lab(stop, "Stop")}</svg>'
            f'<dl><div><dt>{"Buy signal" if up else "Sell signal"}</dt><dd>{act}</dd></div><div><dt>Target</dt><dd>{goal_t}</dd></div><div><dt>Stop</dt><dd>{stop_t}</dd></div></dl></div>')


def case_svg(r, up):
    """A real breakout: the pattern, the price for 60 trading days after it, target and stop."""
    W, H, p, v, cut = 260, 168, 6, r["c"], r["x"][-1]
    lo, hi = min(v + [r["goal"], r["fail"]]), max(v + [r["goal"], r["fail"]])
    X = lambda i: p + i / (len(v) - 1) * (W - 2 * p)  # noqa: E731
    Y = lambda y: H - 16 - (y - lo) / (hi - lo) * (H - 32)  # noqa: E731
    line = lambda pts: "M" + "L".join(f"{X(i):.1f},{Y(y):.1f}" for i, y in pts)  # noqa: E731
    x0, side = X(cut), "up" if up else "down"
    flat = lambda y, c, t, above: (f'<path class="{c}" d="M{x0:.1f},{Y(y):.1f}H{W - p}"/>'  # noqa: E731
                                   f'<text class="{c}" x="{x0 + 6:.1f}" y="{Y(y) + (-5 if above else 13):.1f}">{t}</text>')
    knots = list(zip(r["x"][:-1], [v[i] for i in r["x"][:-1]])) + [(cut, r["level"])]
    return (f'<svg class="{side}" viewBox="0 0 {W} {H}" aria-hidden="true"><path class="l" d="M{X(r["x"][0]):.1f},{Y(r["level"]):.1f}H{x0:.1f}"/>'
            f'<path class="c" d="{line(list(enumerate(v))[:cut + 1])}"/><path class="k" d="{line(knots)}"/><path class="a {tone(r["end"])}" d="{line(list(enumerate(v))[cut:])}"/>'
            f'{flat(r["goal"], "g", "Target", up)}{flat(r["fail"], "s", "Stop", not up)}<circle cx="{x0:.1f}" cy="{Y(v[cut]):.1f}" r="3.2"/></svg>')


def case_card(r, k, kind=False):
    now, goal = r["c"][r["x"][-1]], r["goal"]
    won, days = r["hit"]
    text = f"Target {pct((goal / now - 1) * 100, 0)} hit in {days} days" if won == 1 else f"Stopped out after {days} days"
    return (f'<a class="ct-case" href="{stock_href(r["t"])}"><span class="ct-stock">{logo(r["t"])}<span><b>{r["t"]}</b><small>{KINDS[k] if kind else N(esc(names().get(r["t"], "")))}</small></span></span>'
            f'{case_svg(r, k in BULL)}<span class="ct-case-f"><span>{day(r["d"])}<br>{text}</span><span><b class="{tone(r["end"])}">{pct(r["end"], 0)}</b><small>60 days later</small></span></span></a>')


def b_cases(k):
    up, out = k in BULL, "".join(case_card(r, k) for r in cases("patterns")[k])
    live = sum(r["k"] == k for r in load("patterns")["rows"])
    name = KINDS[k][0].lower() + KINDS[k][1:]
    label = f'See {live} {"stock" if live == 1 else "stocks"} breaking {"out of" if up else "down from"} {"an" if name[0] in "ai" else "a"} {name}' if live else f"See the latest {name} breakouts"
    return f'<div class="ct-cases">{out}</div><p class="ct-go"><a class="btn arrow" href="../app.html#/patterns?k={k}">{label}</a></p>'


def b_pattern_wins():
    """Nine famous breakouts that reached their target: the best of each pattern, then the best of the rest."""
    won = {k: sorted((r for r in cases("patterns")[k] if r["hit"][0] == 1), key=lambda r: -abs(r["end"])) for k in KINDS}
    first = [(won[k][0], k) for k in KINDS if won[k]]
    rest = sorted(((r, k) for k in KINDS for r in won[k][1:]), key=lambda x: -abs(x[0]["end"]))
    return f'<div class="ct-cases nine">{"".join(case_card(r, k, True) for r, k in sorted(first + rest[:9 - len(first)], key=lambda x: -x[0]["end"]))}</div>'


def b_targets():
    """Breakouts of the past 60 trading days that have already reached a target, largest companies first."""
    n, cap = names(), {s["t"]: s["cap"] or 0 for s in load("screener")["stocks"]}
    won = sorted((r for r in load("patterns")["done"] if r["hit1"][0] == 1 and r["t"] in n), key=lambda r: -cap.get(r["t"], 0))[:10]
    rows = [[stock(r["t"], short(n[r["t"]])), KINDS[r["k"]], day(r["d"]), f'{r["goal1"]:,.2f}', f'{r["hit1"][1]} days', f'{r["goal"]:,.2f}', f'{r["hit"][1]} days' if r["hit"][0] == 1 else "–"] for r in won]
    return table(["Stock", "*Pattern", "*Breakout", "Target 1", "Hit in", "+Target 2", "+Hit in"], rows)


def b_pattern_rules():
    rows = [[f'<a href="../learn/chart-patterns.html#{anchor(KINDS[k])}">{KINDS[k]}</a>', f'<em class="sig-tag {"up" if k in BULL else "down"}">{"Buy" if k in BULL else "Sell"}</em>', RULES[k][0], RULES[k][1]] for k in KINDS]
    return table(["Pattern", "Signal", "When", "*Target"], rows, "words")


def b_pattern_sheet():
    o = load("patterns")["odds"]
    rows = [[f'<a href="#{anchor(KINDS[k])}">{KINDS[k]}</a>', f'<span class="{"up" if k in BULL else "down"}">{"Up" if k in BULL else "Down"}</span>',
             "Continuation" if k in ("cup", "atri", "flag", "dtri") else "Reversal", RULES[k][0], f'{o[k]["hit1"]:.0f}%', f'{o[k]["hit"]:.0f}%'] for k in KINDS]
    return table(["Pattern", "Points", "*Type", "*Signal", "Hit target 1", "Hit target 2"], rows, "words")


def spx():
    """S&P 500 closes since 1927."""
    if "spx" not in CACHE:
        with open(os.path.join(ROOT, "data", "raw", "panic", "spx.csv"), encoding="utf-8") as f:
            CACHE["spx"] = [(d, float(c)) for d, c in (x.strip().split(",")[:2] for x in list(f)[1:]) if c]
    return CACHE["spx"]


def spx_at(d):
    """The S&P 500's close on a day, or the last one before it."""
    if "spx_days" not in CACHE:
        CACHE["spx_days"] = [p[0] for p in spx()]
    return spx()[bisect.bisect_right(CACHE["spx_days"], d) - 1][1]


def past(key, since, gap=0):
    """[date, 1, 3, 6 and 12 months later] of an event, newest first; events within gap days of the one before are left out."""
    out = []
    for r in sorted(next(x for x in load("history")["markets"][0]["events"] if x["k"] == key)["list"]):
        if r[0] >= since and (not out or (dt.date.fromisoformat(r[0]) - dt.date.fromisoformat(out[-1][0])).days > gap):
            out.append(r)
    return out[::-1]


def later(v):
    return signed(v, 0) if v is not None else "–"


NEWS = {"2025-04-03": "Tariffs", "2024-08-05": "Yen carry trade unwinds", "2022-09-26": "Rate hikes", "2022-06-13": "Inflation, rate hikes", "2022-04-26": "Inflation, war in Ukraine",
        "2022-02-28": "War in Ukraine", "2022-01-25": "Rate hike fears", "2022-02-22": "War in Ukraine", "2021-12-01": "Omicron", "2021-01-27": "GameStop squeeze", "2020-10-26": "Covid second wave",
        "2020-09-03": "Tech sell-off", "2020-02-27": "Covid", "2020-03-12": "Covid", "2018-12-21": "Rate hikes", "2018-11-23": "Rate hikes", "2018-02-05": "Volatility funds collapse",
        "2018-02-08": "Volatility funds collapse", "2015-08-24": "China devalues the yuan", "2011-08-04": "US debt downgrade", "2010-05-06": "Flash crash, Greek debt", "2008-07-09": "Financial crisis",
        "2007-11-26": "Financial crisis", "2000-04-14": "Dot-com crash", "2001-03-12": "Dot-com crash", "1998-08-14": "Russian debt crisis", "1997-10-27": "Asian crisis",
        "1990-08-17": "Gulf War", "1987-10-15": "Black Monday", "1987-10-19": "Black Monday"}


def when(d):
    return day(d) + (f"<small>{NEWS[d]}</small>" if d in NEWS else "")


def b_dips():
    s, rows = falls() + ([load("panic")["markets"][0]["current"]] if load("panic")["markets"][0]["current"] else []), []
    for r in past("off10", "1980"):
        f = next((x for x in s if x["peak"] < r[0] <= x["low"]), None)
        low = (f.get("trough") or f["depth"]) if f else None
        rows.append([when(r[0]), f"−{abs(low):.0f}%" if low else "–", later(r[2]), later(r[4])])
    return table(["S&P 500 first down 10%", "~Total fall", "3 months later", "12 months later"], rows, "dates")


def b_bears():
    return table(["S&P 500 first down 20%", "*3 months later", "6 months later", "12 months later"], [[when(r[0]), later(r[2]), later(r[3]), later(r[4])] for r in past("off20", "1929")], "dates")


def b_spikes():
    return table(["VIX first above 30", "*3 months later", "6 months later", "12 months later"], [[when(r[0]), later(r[2]), later(r[3]), later(r[4])] for r in past("vix30", "2010", 80)], "dates")


def b_stock_falls():
    n = names()
    rows = [[stock(r["t"], n.get(r["t"], "")), day(r["d"]), f'<span class="down">{pct(r["low"], 0)}</span>' if r["low"] else "0%", later(r["m12"])] for r in cases("falls")]
    return table(["Stock", "*First 30% below its high", "Fell further", "A year later"], rows)


def b_inversions():
    month = lambda d: f"{dt.date.fromisoformat(d + '-01' if len(d) == 7 else d):%b %Y}"  # noqa: E731
    rows = []
    for e in cases("inversions")[::-1]:
        lead = f'{(int(e["rec"][:4]) - int(e["d"][:4])) * 12 + int(e["rec"][5:]) - int(e["d"][5:7])} months' if e["rec"] else "–"
        rows.append([month(e["d"]), month(e["rec"]) if e["rec"] else "None so far", lead, later(e["m12"])])
    return table(["First inverted", "Next recession", "*Gap", "S&P 500 a year later"], rows)


def b_sector_years():
    y, now, names_ = cases("sector_years"), {x["etf"]: x for x in load("sectors")["sectors"]}, {}
    for t in y:
        names_[t] = now[t]["name"] if t in now else "S&P 500"
    years = sorted({k for r in y.values() for k in r})
    rows = [[f"<b>{names_[t]}</b>" if t == "SPY" else esc(names_[t])] + [heat(r.get(k), 0, 45) if k in r else "–" for k in years] for t, r in y.items()]
    return table(["Sector"] + [("+" if k < "2021" else "*" if k < "2023" else "") + k for k in years], rows, "heat years")


def calm(v):
    return "calm" if v < 15 else "normal" if v < 20 else "nervous" if v < 30 else "panic"


def panics():
    """Bitcoin after the index first fell to 10 or below; readings within 60 days count as one episode."""
    if "panics" in CACHE:
        return CACHE["panics"]
    with open(os.path.join(ROOT, "data", "raw", "extra", "fng.json"), encoding="utf-8") as f:
        fear = sorted((dt.datetime.fromtimestamp(int(x["timestamp"]), dt.timezone.utc).date(), int(x["value"])) for x in json.load(f)["data"])
    with open(os.path.join(ROOT, "data", "raw", "yahoo", "BTC-USD.json"), encoding="utf-8") as f:
        r = json.load(f)["chart"]["result"][0]
    btc = {dt.datetime.fromtimestamp(t, dt.timezone.utc).date(): c for t, c in zip(r["timestamp"], r["indicators"]["quote"][0]["close"]) if c}
    out, last = [], None
    for d, v in fear:
        if v <= 10:
            if d in btc and (not last or (d - last).days > 60):
                fwd = [btc.get(d + dt.timedelta(n)) for n in (30, 90, 365)]
                out.append([d.isoformat(), v, btc[d]] + [(x / btc[d] - 1) * 100 if x else None for x in fwd])
            last = d
    CACHE["panics"] = out[::-1]
    return CACHE["panics"]


def b_panics():
    return table(["Index at 10 or below", "*Bitcoin", "*30 days later", "90 days later", "A year later"],
                 [[day(d), f"${p:,.0f}", later(a), later(b), later(c)] for d, _, p, a, b, c in panics()])


ACTS = {"new": "New", "add": "Added", "trim": "Trimmed", "exit": "Sold out"}


def act(x):
    return f'<em class="sig-tag {"up" if x["action"] in ("new", "add") else "down"}">{ACTS[x["action"]]}</em>'


def b_berkshire_moves():
    f = next(x for x in load("holdings")["filers"] if x["id"] == "berkshire")
    rows = [[stock(x["ticker"], x["name"]) if x.get("ticker") else N(esc(x["name"])), act(x), f'<span class="{tone(x["dval"])}">{"+" if x["dval"] > 0 else "−"}{money(abs(x["dval"]) * 1e6)}</span>'] for x in f["changes"][:8]]
    return window("Berkshire's latest moves", f'Q{f["quarter"][-1]} {f["quarter"][:4]}', table(["Stock", "Move", "~Value"], rows))


def b_filer_moves():
    """The biggest move of the best-known investors last quarter."""
    want, by = ("berkshire", "pershing", "duquesne", "appaloosa", "ark", "soros", "bridgewater", "himalaya"), {f["id"]: f for f in load("holdings")["filers"]}
    rows = []
    for f in (by[i] for i in want if i in by):
        x = next((c for c in f["changes"] if c.get("ticker")), None)
        rows.append([f'<a class="ct-stock" href="../app.html#/holdings">{face(f)}<span><b>{N(esc(f["person"]))}</b><small>{N(esc(f["name"]))}</small></span></a>',
                     money(f["value"]), f'<a href="{stock_href(f["top"][0]["ticker"])}">{f["top"][0]["ticker"]}</a>' if f["top"][0].get("ticker") else "–",
                     f'<a href="{stock_href(x["ticker"])}">{x["ticker"]}</a> {act(x)}' if x else "–"])
    return table(["Investor", "*Portfolio", "~Top stock", "Biggest move"], rows)


def companies():
    """Past clusters: three or more insiders of a company buying $50,000 or more each within 30 days, and its shares since."""
    if "clusters" in CACHE:
        return CACHE["clusters"]
    cap, out = {s["t"]: s["cap"] or 0 for s in load("screener")["stocks"]}, []
    last = dt.date.fromisoformat(load("screener")["as_of"])
    old = (last - dt.timedelta(150)).isoformat()
    for t in sorted((t for t in names() if t.isalpha() and len(t) < 5), key=lambda t: -cap[t]):
        path = os.path.join(SITE, "data", "co", f"{t}.js")
        if len(out) == 10 or not os.path.exists(path):
            continue
        with open(path, encoding="utf-8") as f:
            trades = json.loads(f.read().split("]=", 1)[1].rstrip(";\n ")).get("i", [])
        buys = sorted((r for r in trades if r[4] > 0 and r[7] >= 50000 and r[1] <= old), key=lambda r: r[1])
        for r in buys:
            end_ = (dt.date.fromisoformat(r[1]) + dt.timedelta(30)).isoformat()
            w = [x for x in buys if r[1] <= x[1] <= end_]
            if len({x[2] for x in w}) >= 3:
                seen = max(x[0] for x in w)
                px = pxstore.read(os.path.join(SITE, "data", "px", f"{t}.js"))
                then = next((x[1] for x in px if x[0] > seen), None)
                if then:
                    out.append((t, len({x[2] for x in w}), sum(x[7] for x in w), seen, (px[-1][1] / then - 1) * 100))
                break
    CACHE["clusters"] = out
    return out


def b_clusters_past():
    n = names()
    return table(["Stock", "Insiders", "*Bought", "*Filed by", "Since then"], [[stock(t, n[t]), str(k), money(v), day(d), later(r)] for t, k, v, d, r in companies()])


def b_clusters():
    """Stocks that two or more insiders bought in the past month, and the price since the last purchase."""
    n, m, rows = names(), load("insiders")["win"]["m"], []
    for k, v, t in sorted(((v[0], v[1], t) for t, v in m.items() if t in n and v[0] >= 2), reverse=True)[:8]:
        px = pxstore.read(os.path.join(SITE, "data", "px", f"{t}.js"))
        then = next((x[1] for x in px if x[0] >= m[t][4]), None)
        rows.append([stock(t, n[t]), str(k), money(v), day(m[t][4]), later((px[-1][1] / then - 1) * 100 if then else None)])
    return window("Several insiders buying", "past month", table(["Stock", "Insiders", "*Bought", "*Last purchase", "Since then"], rows))


def trade_card(r, label, end_):
    """The price before and after one reported trade."""
    W, H, p, v, cut = 260, 150, 6, r["c"], r["x"]
    lo, hi, up = min(v), max(v), r["end"] > 0
    X = lambda i: p + i / (len(v) - 1) * (W - 2 * p)  # noqa: E731
    Y = lambda y: H - 26 - (y - lo) / (hi - lo) * (H - 52)  # noqa: E731
    line = lambda a, b: "M" + "L".join(f"{X(i):.1f},{Y(v[i]):.1f}" for i in range(a, b))  # noqa: E731
    x, y = X(cut), Y(v[cut])
    svg = (f'<svg viewBox="0 0 {W} {H}" aria-hidden="true"><path class="c" d="{line(0, cut + 1)}"/><path class="a {tone(r["end"])}" d="{line(cut, len(v))}"/>'
           f'<path class="s" d="M{x:.1f},{y:.1f}V{H - 18 if up else 18}"/><circle class="o" cx="{x:.1f}" cy="{y:.1f}" r="4.5"/><text class="o" x="{p}" y="{H - 5 if up else 12}">{label}</text></svg>')
    return (f'<a class="ct-case" href="{stock_href(r["t"])}"><span class="ct-stock">{logo(r["t"])}<span><b>{r["t"]}</b><small>{N(esc(r["who"]))}</small></span></span>'
            f'{svg}<span class="ct-case-f"><span>{day(r["d"])}</span><span><b class="{tone(r["end"])}">{pct(r["end"], 0)}</b><small>{end_}</small></span></span></a>')


TITLES = {"ceo": "CEO", "cfo": "CFO", "director": "Director", "owner": "Large owner"}


def b_trades(kind):
    verb = "sold" if kind == "sales" else "bought"
    return '<div class="ct-cases">' + "".join(
        trade_card(r, f'{TITLES[r["role"]]} {verb} {money(r["v"])}' if r["role"] else f'Bought {money(r["v"])}', "a year later" if kind == "funds" else "6 months later")
        for r in cases("trades")[kind]) + "</div>"


# ------------------------------------------------------------------ blocks of the other feature pages
def cols(rows, dec=0, labels=True, name=""):
    """Columns up and down from a zero line: (label, value)."""
    top, low = max(0, max(v for _, v in rows)), min(0, min(v for _, v in rows))
    span = (top - low) or 1
    body = "".join(f'<div title="{k}: {pct(v, dec)}"><i class="{tone(v)}" style="top:{(top - max(v, 0)) / span * 100:.1f}%;height:{abs(v) / span * 100:.1f}%"></i>'
                   + (f'<b style="top:{(top - max(v, 0)) / span * 100:.1f}%">{pct(v, dec)[:-1]}<s>%</s></b><span>{k}</span>' if labels else "") + "</div>" for k, v in rows)
    return f'<div class="ct-updown{" named" if labels else ""}" role="img" aria-label="{esc(name)}">{body}<u style="top:{top / span * 100:.1f}%"></u></div>'


LOWS = (("1982-02", "1982"), ("1990-10", "1990"), ("2002-09", "Dot-com"), ("2009-02", "2008 crisis"), ("2020-03", "Covid"))


def b_score_long():
    c, notes = load("catalog")["composite"]["series"], []
    for m, text in LOWS:                                  # the lowest reading within six months of the date
        mid = dt.date.fromisoformat(m + "-15")
        near = [p for p in c if abs((dt.date.fromisoformat(p[0]) - mid).days) < 190]
        if near:
            d = min(near, key=lambda p: p[1])[0]
            notes.append((d, f"{text}<i>{pct((spx_at(str(int(d[:4]) + 1) + d[4:]) / spx_at(d) - 1) * 100, 0)}</i>"))
    return window("Market score", "since 1975", plot(c, "Market score since 1975", dec=0, lo=0, hi=100, zones=((0, 30, "cold"), (80, 100, "hot")), notes=notes))


def b_score_after():
    """The S&P 500 a year after each level of the score, month ends since 1975."""
    last, month = spx()[-1][0], {}
    for d, v in load("catalog")["composite"]["series"]:
        month[d[:7]] = (d, v)
    rows = []
    for lo, hi, name in ((0, 25, "Below 25"), (25, 35, "25 to 35"), (35, 50, "35 to 50"), (50, 65, "50 to 65"), (65, 101, "Above 65")):
        got = []
        for d, v in month.values():
            end = str(int(d[:4]) + 1) + d[4:]
            if lo <= v < hi and end <= last:
                got.append((spx_at(end) / spx_at(d) - 1) * 100)
        if len(got) > 5:
            rows.append((name, statistics.median(got)))
    return cols(rows, 0, name="S&P 500 twelve months after each market score")


def ind_name(i):
    return IND_NAMES[i][0]


def ind_card(i):
    x = ind(i)
    return f'<a href="../indicators/{i}.html"><span>{esc(ind_name(i))}</span><strong>{reading(i)}</strong>{spark(x["spark"])}</a>'


def ind_grid(ids):
    return f'<div class="mac-grid">{"".join(ind_card(i) for i in ids if ind(i) and i in IND_NAMES)}</div>'


KEY = "cpi_yoy fedfunds dgs10 t10y2y unrate icsa gdpnow home_price_yoy vix hy_oas cape margin_debt".split()
COINS = "btc eth btc_dominance crypto_mcap btc_mvrv_z btc_nupl btc_puell btc_mayer btc_ahr999 alt_season stable_supply btc_funding".split()


def b_score_parts():
    out = ""
    for k, p in load("catalog")["composite"]["subs"].items():
        items = "".join(f'<li><a href="../indicators/{x["id"]}.html">{esc(ind_name(x["id"]))}</a></li>' for x in p["parts"] if x["id"] in IND_NAMES)
        out += f'<div><h3>{PARTS[k]}</h3><b>{p["score"]:.0f}</b>{bar(p["score"], 100, cls="ink")}<ul>{items}</ul></div>'
    return f'<div class="ct-five">{out}</div>'


CATS = {"trend": "Price trend", "breadth": "Market breadth", "vol": "Volatility", "sentiment": "Sentiment", "rates": "Interest rates", "credit": "Credit",
        "liquidity": "Liquidity", "growth": "Growth and jobs", "inflation": "Inflation", "crypto": "Crypto"}


def b_all_indicators():
    """Every indicator page, by category."""
    out = ""
    for c in load("catalog")["categories"]:
        items = [i["id"] for i in load("catalog")["indicators"] if i["cat"] == c["id"] and i["id"] in IND_NAMES]
        out += f'<div><h3>{CATS.get(c["id"], c["id"].title())}</h3><ul>' + "".join(f'<li><a href="../indicators/{i}.html">{esc(ind_name(i))}</a></li>' for i in items) + "</ul></div>"
    return f'<div class="ct-index">{out}</div>'


def b_steps():
    out = "".join(f"<li><h3>{h}</h3><p>{p}</p></li>" for h, p in (
        ("Star your stocks", "Pick from {n} stocks and ETFs.".format(n=f'{load("site_stats")["instruments"]:,}')),
        ("Sign in", "Use your Google account. Email alerts are on from the start."),
        ("Get the email", "It comes after the US market closes, on days with a new signal.")))
    return f'<ol class="ct-steps">{out}</ol>'


def b_rotation():
    """Sectors by their lead over the S&P 500: three months across, one month up."""
    s = [x for x in load("sectors")["sectors"] if x["rel"]["m3"] is not None and x["rel"]["m"] is not None]
    mx, my = (max(abs(x["rel"][k]) for x in s) * 1.18 for k in ("m3", "m"))
    X, Y = (lambda v: 50 + v / mx * 50), (lambda v: 50 - v / my * 50)
    taken = [(X(x["rel"]["m3"]) - 1, Y(x["rel"]["m"]) - 2, X(x["rel"]["m3"]) + 1, Y(x["rel"]["m"]) + 2) for x in s]
    dots = ""
    for x in s:                                           # the first side of the dot where the name covers nothing
        px, py, w = X(x["rel"]["m3"]), Y(x["rel"]["m"]), len(x["name"]) * .82
        side = {"": (px + 1.5, py - 2, px + 1.5 + w, py + 2), "left": (px - 1.5 - w, py - 2, px - 1.5, py + 2),
                "over": (px - w / 2, py - 6.5, px + w / 2, py - 2.5), "under": (px - w / 2, py + 2.5, px + w / 2, py + 6.5)}
        free = [k for k, b in side.items() if b[0] > 0 and b[2] < 100 and not any(b[0] < t[2] and t[0] < b[2] and b[1] < t[3] and t[1] < b[3] for t in taken)]
        k = free[0] if free else ""
        taken.append(side[k])
        dots += f'<span class="{k}" style="left:{px:.1f}%;top:{py:.1f}%"><i class="{tone(x["rel"]["m"])}"></i><b>{N(esc(x["name"]))}</b><b>{x["etf"]}</b></span>'
    return window("Sector rotation", "against the S&amp;P 500", f'<div class="ct-rot"><div><em>Improving</em><em>Leading</em><em>Lagging</em><em>Weakening</em>{dots}</div></div>')


def b_markets10():
    """Ten-year gain of each index in its own currency."""
    rows = []
    for m in load("global")["markets"]:
        rows.append((m, (m["px"] / m["series"][0][1] - 1) * 100))
    rows.sort(key=lambda x: -x[1])
    top = rows[0][1]
    years = dt.date.fromisoformat(rows[0][0]["date"]).year - int(rows[0][0]["series"][0][0][:4])
    return window("Stock market returns", f"{years} years", '<div class="ct-parts wide">' + "".join(
        f'<div><span><img class="flag" src="../assets/flags/{m["id"]}.svg" alt="" width="21" height="14">{N(esc(m["name"]))}</span>{bar(v, top)}<b class="{tone(v)}">{pct(v, 0)}</b></div>' for m, v in rows) + "</div>")


def b_world_falls():
    """What each market did while the S&P 500 went from peak to low, in its own currency."""
    c, by = cases("world_falls"), {m["id"]: m for m in load("global")["markets"]}
    rows = [[f'<img class="flag" src="../assets/flags/{k}.svg" alt="" width="21" height="14">{N(esc(by[k]["name"]))}'] + [heat(v, 0, 35) for v in r] for k, r in c["rows"].items() if k in by]
    return table(["Market"] + [f'{name}<small>{a[:4]}</small>' for name, a, _ in c["falls"]], rows, "heat falls")


def b_movers():
    """Industries whose rank by performance changed most between the past three months and the past month."""
    s = [x for x in load("sectors")["industries"] if x["ret"]["m"] is not None and x["ret"]["m3"] is not None]
    was, now = ({x["name"]: k for k, x in enumerate(sorted(s, key=lambda x: -x["ret"][p]), 1)} for p in ("m3", "m"))
    order = sorted(was, key=lambda n: now[n] - was[n])

    def side(title, rows, cls):
        return f'<div class="ct-win"><div class="ct-h"><strong>{title}</strong></div>' + table(
            ["Industry", "3 months", "1 month"], [[N(esc(n)), f"#{was[n]}", f'<b class="{cls}">#{now[n]}</b>'] for n in rows], "bare") + "</div>"
    return f'<div class="ct-two">{side("Moving up", order[:8], "up")}{side("Falling back", order[::-1][:8], "down")}</div>'


def example():
    """A buy signal of a well-known stock and the year after it, from the close of the next day."""
    if "example" not in CACHE:
        picks = [("AMD", "2025-04", "2025-05"), ("AAPL", "2025-04", "2025-05"), ("META", "2022-10", "2022-12")]
        for t, since, until in picks + [(r[0], r[3], r[3] + "z") for r in load("wins") if r[1] == "buy"]:
            rows, sides = signs_of(t)
            i = next((i for i in sides[0] if since <= rows[i][0] < until), None)
            if i is not None and i + 253 < len(rows) and rows[i + 253][1] > rows[i + 1][1]:
                CACHE["example"] = {"t": t, "rows": rows[max(0, i - 90):i + 254], "d": rows[i][0], "from": rows[i + 1][1], "to": rows[i + 253][1]}
                break
    return CACHE["example"]


def b_example():
    e = example()
    nums = "".join(f"<div><span>{k}</span><b{c}>{v}</b></div>" for k, v, c in (
        ("Buy signal", day(e["d"]), ""), ("Price the next day", f'${e["from"]:,.2f}', ""), ("A year later", f'${e["to"]:,.2f}', ""), ("Change", pct((e["to"] / e["from"] - 1) * 100, 0), ' class="up"')))
    return window(stock(e["t"], names()[e["t"]]), "", f'<div class="ct-nums">{nums}</div>' + plot([r[:2] for r in e["rows"]], f'{N(e["t"])} share price around one buy signal', dec=2, marks=((e["d"], "buy"),)))


def b_fx():
    out = "".join(f'<a href="../app.html#/global"><span>{N(esc(m["name"]))}</span><strong>{m["px"]:,.4g}</strong>{spark(m["series"][::max(1, len(m["series"]) // 90)])}</a>' for m in load("global")["fx"])
    return f'<div class="mac-grid three">{out}</div>'


def b_btc_fear():
    """Bitcoin with its stretches of extreme fear: a reading below 25, joined over gaps of up to three weeks."""
    c, runs = load("crypto"), []
    for d, v in c["fng_series"]:
        if v < 25:
            if runs and (dt.date.fromisoformat(d) - dt.date.fromisoformat(runs[-1][1])).days <= 21:
                runs[-1][1] = d
            else:
                runs.append([d, d])
    runs = [r for r in runs if (dt.date.fromisoformat(r[1]) - dt.date.fromisoformat(r[0])).days >= 14]
    return window("Bitcoin price", '<b class="ct-leg cold">Extreme fear</b>', plot(c["btc_series"], "Bitcoin price with days of extreme fear", dec=0, bands=[(a, b, "", "") for a, b in runs], band="cold"))


def b_owned():
    h = load("holdings")
    top = len(h["most"][0]["by"])
    return window("Most owned stocks", f'{len(h["filers"])} investors', table(["Stock", "~", "Investors"], [[stock(r["t"], tidy(r["n"])), bar(len(r["by"]), top, cls="ink"), str(len(r["by"]))] for r in h["most"][:8]])) + to_app("holdings", "See more stocks")


def b_investors():
    out = "".join(f'<a href="../app.html#/holdings?f={f["id"]}">{face(f)}<span><b>{N(esc(f["person"] or f["name"]))}</b><small>{N(esc(f["name"])) if f["person"] else format(f["count"], ",") + " stocks"}</small></span><span><b>{money(f["value"])}</b></span></a>'
                  for f in sorted(load("holdings")["filers"], key=lambda f: (f["kind"] != "investor", -f["value"]))[:12])
    return f'<div class="ct-sigs">{out}</div>' + to_app("holdings", f'See all {len(load("holdings")["filers"])} investors')


def full_years():
    m = load("history")["markets"][0]
    return [x for x in m["years"] if m["as_of"][:4] > str(x[0]) or m["as_of"][5:] >= "12-29"]


def b_after_falls():
    e = {x["k"]: x for x in load("history")["markets"][0]["events"]}
    return cols([(name, e[k]["fwd"]["12m"][0]) for k, name in (("any", "Any day"), ("drop3", "Down 3% in a day"), ("off10", "Down 10%"), ("vix30", "VIX above 30"), ("off20", "Down 20%"))],
                name="Average S&P 500 return over the 12 months after each event")


def b_years():
    y = full_years()
    ends = "".join(f'<span style="left:{(k + .5) / len(y) * 100:.1f}%">{r[0]}</span>' for k, r in enumerate(y) if r[0] % 10 == 0)
    return f'{cols([(r[0], r[1]) for r in y], 1, False, "S&P 500 return of every year")}<div class="ct-x years">{ends}</div>'


def b_seasons():
    return cols([(f"{dt.date(2000, x['m'], 1):%b}", x["avg"]) for x in load("research")["seasonality"]], 1, name="Average S&P 500 return of each month")


BLOCKS = {      # name in the text -> what it draws
    "score": b_score, "signals": b_signals, "wins": b_wins, "patterns": b_patterns, "shapes": b_shapes, "odds": b_odds, "mail": b_mail,
    "indicators": b_indicators, "sectors": b_sectors, "industries": b_industries, "global": b_global, "fear": b_fear, "share": b_share,
    "holdings": b_holdings, "flows": b_flows, "insiders": b_insiders, "buysell": b_buysell, "falls_win": b_falls_win, "falls": b_falls,
    "recent_falls": b_recent_falls, "drawdown": b_drawdown,
    "events_dip": lambda: events(("any", "off10", "off20", "drop3", "vix30")),
    "events_fall": lambda: events(("any", "off10", "off20")),
    "calls": b_calls, "dots": b_dots, "zones": b_zones, "stock_signals": b_stock_signals, "near": b_near,
    "score_long": b_score_long, "score_after": b_score_after, "score_parts": b_score_parts, "pattern_wins": b_pattern_wins, "pattern_rules": b_pattern_rules, "targets": b_targets,
    "steps": b_steps, "all_indicators": b_all_indicators, "key_indicators": lambda: ind_grid(KEY), "rotation": b_rotation, "markets10": b_markets10, "world_falls": b_world_falls, "movers": b_movers, "example": b_example, "fx": b_fx,
    "btc_fear": b_btc_fear, "crypto_grid": lambda: ind_grid(COINS), "owned": b_owned, "investors": b_investors,
    "years": b_years, "after_falls": b_after_falls, "seasons": b_seasons, "marked_amzn": lambda: marked("AMZN", "2021-09"), "marked_intc": lambda: marked("INTC", "2022-01"),
    "marked_pypl": lambda: marked("PYPL", "2021-06"),
    "falls_table": b_falls, "sheet": b_pattern_sheet, "dips": b_dips, "bears": b_bears, "spikes": b_spikes, "stock_falls": b_stock_falls, "inversions": b_inversions,
    "sector_years": b_sector_years, "panics": b_panics, "berkshire_moves": b_berkshire_moves, "filer_moves": b_filer_moves,
    "ins_bought": lambda: b_trades("buys"), "ins_sold": lambda: b_trades("sales"), "ins_sales": b_ins_sales, "fund_cases": lambda: b_trades("funds"), "clusters": b_clusters, "clusters_past": b_clusters_past,
    **{f"pattern_{k}": (lambda k=k: b_pattern(k)) for k in KINDS}, **{f"cases_{k}": (lambda k=k: b_cases(k)) for k in KINDS}, "fall_types": b_fall_types, "berkshire": b_berkshire,
    "vix_buckets": lambda: buckets("vix"), "curve_buckets": lambda: buckets("t10y2y", 2),
    "vix_chart": lambda: plot(daily("vix"), "VIX since 1990", dec=1, lo=0, hi=90, zones=((30, 200, "hot"),), notes=(("1998-10-08", "Russian default", "hot"), ("2008-11-20", "2008 crisis", "hot"), ("2020-03-16", "Covid", "hot"), ("2025-04-08", "Tariffs", "hot"))),
    "curve_chart": lambda: plot(daily("t10y2y"), "10-year minus 2-year Treasury yield", unit="%", dec=2, base=0, recessions=True,
                                zones=((-9, 0, "hot"),), caption="Shaded: US recessions dated by the NBER."),
    "fear_chart": lambda: plot(load("crypto")["fng_series"], "Crypto Fear and Greed Index", dec=0, lo=0, hi=100, zones=((0, 25, "cold"), (75, 100, "hot"))),
}


def opposite():
    """Share of days on which the VIX and the S&P 500 moved in opposite directions."""
    with open(os.path.join(ROOT, "data", "raw", "cboe", "SPX.csv"), encoding="utf-8") as f:
        spx = {"-".join((r[0][6:], r[0][:2], r[0][3:5])): float(r[-1]) for r in (x.strip().split(",") for x in list(f)[1:]) if r[-1]}
    d = [(v, spx[k]) for k, v in daily("vix") if k in spx]
    moves = [((b[0] - a[0]), (b[1] - a[1])) for a, b in zip(d, d[1:]) if a[0] != b[0] and a[1] != b[1]]
    return sum((x > 0) != (y > 0) for x, y in moves) / len(moves) * 100


def values():
    """Figures an article or a page may use in its text."""
    p, e = load("panic")["markets"][0], {x["k"]: x for x in load("history")["markets"][0]["events"]}
    vix = next(x for x in load("research")["base"] if x["id"] == "vix")["buckets"]
    curve = next(x for x in load("research")["base"] if x["id"] == "t10y2y")["buckets"]
    m, h, o, c = load("insiders")["months"], load("holdings"), load("patterns"), load("crypto")
    cur, st, last = p["current"], load("site_stats"), m[-2]
    fg = {x["key"]: x["pct"] for x in c["regimes"]}
    buff = next(f for f in h["filers"] if f["id"] == "berkshire")
    vd = daily("vix")
    high, low = max(vd, key=lambda x: x[1]), min(vd, key=lambda x: x[1])
    cover = load("signal_coverage")
    near = cover["near"]
    fresh = [s["t"] for s in signal_coverage.largest(load("screener")["stocks"]) if load("recent")["rows"].get(s["t"], ("", ""))[1] == "buy"]
    best = max(load("global")["markets"], key=lambda m: m["px"] / m["series"][0][1])
    v = {
        "near_buy": near["all"][0], "near_any": near["all"][1], "near_sell": near["all"][2], "near_any_high": near["all"][3],
        "big_buy": near["big"][0], "big_any": near["big"][1], "signals_from": first_year(), "signals_all": f'{cover["total"]:,}',
        "fresh_n": len(fresh), "fresh": N(", ".join(f'{short(names()[t])} ({t})' for t in fresh[:8]) or "none"),
        "sp500_n": sum("sp500" in s["g"] for s in load("screener")["stocks"]), "etf_n": sum("etf" in (r.get("g") or []) for r in load("extra_rows")["rows"]),
        "years_up": sum(x[1] > 0 for x in full_years()), "years_n": len(full_years()),
        "best_month": N(f'{dt.date(2000, max(load("research")["seasonality"], key=lambda x: x["avg"])["m"], 1):%B}'), "worst_month": N(f'{dt.date(2000, min(load("research")["seasonality"], key=lambda x: x["avg"])["m"], 1):%B}'),
        "sector_best": N(max(load("sectors")["sectors"], key=lambda x: x["ret"]["m"] or -99)["name"]), "sector_best_y": N(max(load("sectors")["sectors"], key=lambda x: x["ret"]["y1"] or -99)["name"]),
        "market_best": N(best["name"]), "market_best_v": f'{best["px"] / best["series"][0][1] * 100 - 100:.0f}%',
        "most_owned": N(h["most"][0]["n"]), "most_owned_n": len(h["most"][0]["by"]), "targets_n": sum(r["hit1"][0] == 1 for r in o["done"]),
        "ex_t": N(example()["t"]), "ex_day": day(example()["d"]), "ex_gain": f'{(example()["to"] / example()["from"] - 1) * 100:.0f}%',
        "stocks": f'{st["instruments"]:,}', "equities": f'{st["equities"]:,}', "indicators": st["indicators"], "filers": len(h["filers"]), "filers_more": len(h["filers"]) - 2,
        "signals_month": len(load("recent")["rows"]), "score": f'{load("catalog")["composite"]["score"]:.0f}',
        "falls": p["stats"]["n"], "falls20": p["stats"]["worst20"], "fall_mid": f'{-p["stats"]["medDepth"]:.0f}%', "fall_days": p["stats"]["medDays"],
        "fall_worst": f'{-min(x["depth"] for x in p["past"]):.0f}%',
        "now_below": f'{-cur["depth"]:.1f}%' if cur else "0%", "now_peak": day(cur["peak"]) if cur else "", "now_low": f'{-cur["trough"]:.1f}%' if cur else "0%",
        "vix_now": reading("vix"), "vix_day": day(ind("vix")["latest"]["date"]), "vix_top": f'{vix[-1]["lo"]:.0f}', "vix_low": f'{vix[0]["hi"]:.0f}',
        "vix_top_12m": pct(vix[-1]["fwd"]["12m"]["med"], 0).lstrip("+"), "vix_low_12m": pct(vix[0]["fwd"]["12m"]["med"], 0).lstrip("+"),
        "vix_max": f"{high[1]:.2f}", "vix_max_day": day(high[0]), "vix_min": f"{low[1]:.2f}", "vix_min_day": day(low[0]),
        "vix_mid": f"{statistics.median(x[1] for x in vd):.1f}", "vix_30_share": f"{sum(x[1] > 30 for x in vd) / len(vd) * 100:.0f}%", "vix_opposite": f"{opposite():.0f}%",
        "curve_now": reading("t10y2y"), "curve_day": day(ind("t10y2y")["latest"]["date"]),
        "curve_low_12m": pct(curve[0]["fwd"]["12m"]["med"], 0).lstrip("+"),
        "ins_month": f"{dt.date.fromisoformat(last[0] + '-01'):%B %Y}", "ins_buy": last[1], "ins_sell": last[2],
        "ins_flips": sum(x[1] > x[2] for x in m), "ins_ratio": f"{sum(x[2] for x in m) / sum(x[1] for x in m):.0f}",
        "quarter": f'Q{h["quarter"][-1]} {h["quarter"][:4]}', "buffett_value": money(buff["value"]), "buffett_count": buff["count"],
        "buffett_top": N(buff["top"][0]["name"]), "buffett_weight": f'{buff["top"][0]["weight"]:.0f}%',
        "pat_cases": f'{sum(x["n"] for x in o["odds"].values()):,}', "pat_now": len(o["rows"]),
        "fear_now": c["latest"]["value"], "fear_word": N(fear_word(c["latest"]["value"]).lower()), "fear_day": day(c["latest"]["date"]),
        "fear_ext": f'{fg["extreme_fear"]:.0f}%', "greed_ext": f'{fg["extreme_greed"]:.0f}%', "fear_both": f'{fg["extreme_fear"] + fg["fear"]:.0f}%',
        "sectors_n": len(load("sectors")["sectors"]), "industries_n": len(load("sectors")["industries"]), "markets_n": len(load("global")["markets"]),
    }
    depth = -cur["depth"] if cur else 0
    v["fall_now"] = (f'{"No, not today" if depth < 10 else "Yes" if depth < 20 else "Yes, and it is a bear market"}. The S&P 500 is {v["now_below"]} below its peak of {v["now_peak"]}'
                     + (f', after falling as much as {v["now_low"]}.' if cur["trough"] < cur["depth"] - .5 else ".")) if cur else "No. The S&P 500 is at or close to a record high."
    curve_v = ind("t10y2y")["latest"]["value"]
    v["curve_word"] = (f'{"Yes" if curve_v < 0 else "No"}. On {v["curve_day"]} the 10-year Treasury yielded {abs(curve_v):.2f} percentage points {"less" if curve_v < 0 else "more"} than the 2-year.')
    v["vix_word"] = calm(ind("vix")["latest"]["value"])
    for key, col in (("panic90", 4), ("panic365", 5)):
        seen = [r[col] for r in panics() if r[col] is not None]
        v[key], v[key + "_n"] = sum(x > 0 for x in seen), len(seen)
    since = [r[4] for r in companies()]
    v["cluster_up"], v["cluster_n"] = sum(x > 0 for x in since), len(since)
    v["odds1_low"], v["odds1_high"] = (f'{f(x["hit1"] for k, x in o["odds"].items() if k in KINDS):.0f}%' for f in (min, max))
    v["odds_low"], v["odds_high"] = (f'{f(x["hit"] for k, x in o["odds"].items() if k in KINDS):.0f}%' for f in (min, max))
    for k in ("any", "off10", "off20", "vix30"):
        v[f"{k}_n"], v[f"{k}_12m"], v[f"{k}_up"] = f'{e[k]["n"]:,}', pct(e[k]["fwd"]["12m"][0], 0).lstrip("+"), f'{e[k]["fwd"]["12m"][1]}%'
    return v


# ------------------------------------------------------------------ text to HTML
APP = {r for r, _, _, _ in shell.FEATURES}


def target(ref):
    """An internal reference as a link from a page one folder down."""
    kind, _, name = ref.partition(":")
    return {"feature": lambda: f"../features/{shell.SLUG[name]}.html", "learn": lambda: f"../learn/{name}.html",
            "tool": lambda: f"../tools/{next(t[1] for t in shell.TOOLS if t[0] == name)}.html",
            "indicator": lambda: f"../indicators/{name}.html", "stock": lambda: stock_href(name),
            "app": lambda: f"../app.html#/{name}", "page": lambda: f"../{name}"}[kind]()


def inline(s, vals, refs):
    s = esc(s, quote=False)
    s = re.sub(r"\{\{(\w+)\}\}", lambda m: esc(str(vals[m[1]])), s)
    s = re.sub(r"\[\^(\w+)\]", lambda m: f'<sup><a href="#ref-{refs.index(m[1]) + 1}" aria-label="Source {refs.index(m[1]) + 1}">{refs.index(m[1]) + 1}</a></sup>', s)
    s = re.sub(r"\[([^\]]+)\]\((\w+:[^)]+)\)", lambda m: f'<a href="{m[2] if m[2].startswith("http") else target(m[2])}">{m[1]}</a>', s)
    s = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", s)
    return re.sub(r"\*(.+?)\*", r"<em>\1</em>", s)


def anchor(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def markdown(text, vals=None, refs=(), block=None):
    out = []
    for part in re.split(r"\n\s*\n", text.strip()):
        part = part.strip()
        solo = re.fullmatch(r"\{\{(\w+)\}\}", part)
        if solo and solo[1] in BLOCKS:
            out.append(f'<div class="ct-block">{(block or (lambda b: BLOCKS[b]()))(solo[1])}</div>')
        elif part.startswith("### "):
            out.append(f"<h3>{inline(part[4:], vals, refs)}</h3>")
        elif part.startswith("## "):
            out.append(f'<h2 id="{anchor(part[3:])}">{inline(part[3:], vals, refs)}</h2>')
        elif part.startswith("| "):
            rows = [[inline(c.strip(), vals, refs) for c in ln.strip().strip("|").split("|")] for ln in part.splitlines()]
            out.append(f'<div class="ct-block">{table(rows[0], rows[1:], "words")}</div>')
        elif re.match(r"\d+\. ", part):
            first = int(part.split(".")[0])
            out.append(("<ol>" if first == 1 else f'<ol start="{first}">') + "".join(f"<li>{inline(' '.join(x.split()), vals, refs)}</li>" for x in re.split(r"(?:^|\n)\d+\. ", part)[1:]) + "</ol>")
        elif part.startswith("- "):
            out.append("<ul>" + "".join(f"<li>{inline(x.strip(), vals, refs)}</li>" for x in re.split(r"(?:^|\n)- ", part)[1:]) + "</ul>")
        else:
            out.append(f"<p>{inline(' '.join(part.split()), vals, refs)}</p>")
    return "\n".join(out)


def article(path):
    """A Learn file as a dict: header fields, refs in the order they are first cited, body."""
    with open(path, encoding="utf-8") as f:
        head, body = f.read().split("\n---\n", 1)
    a = {"slug": os.path.basename(path)[:-3], "body": body, "refs": {}, "holds": []}
    for ln in head.strip().splitlines():
        k, _, v = ln.partition(": ")
        if k == "ref":
            key, who, title, where, url = (x.strip() for x in v.split(" | "))
            a["refs"][key] = (who, title, where, url)
        elif k == "holds":
            a["holds"].append(v)
        else:
            a[k] = v
    a["features"], a["related"] = a["features"].split(), a["related"].split()
    a["cited"] = list(dict.fromkeys(re.findall(r"\[\^(\w+)\]", body)))
    return a


def articles():
    if "articles" not in CACHE:
        CACHE["articles"] = sorted((article(p) for p in glob.glob(os.path.join(LEARN, "*.md"))), key=lambda a: int(a["order"]))
    return CACHE["articles"]


# ------------------------------------------------------------------ pages
def ld(*items):
    return "".join('<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", **i}, ensure_ascii=False).replace("<", "\\u003c") + "</script>\n" for i in items)


def crumbs(*items):
    return {"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": k + 1, "name": n, "item": f"{SITE_URL}/{p}"} for k, (n, p) in enumerate((("DipGod", ""), *items))]}


def write(path, title, desc, main, data, kind="website", script="", image="share.png"):
    out = os.path.join(SITE, path)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    doc = shell.document(path, title, desc, main, css=("content",), ld=data, kind=kind, image=image)
    mods = set(re.findall(r'data-mod="(\w+)"', main))
    if mods:
        need = (["data/landing.js"] if "calls" in mods else []) + (["assets/zones.js", "assets/find.js"] if "calls" in mods else []) + ["assets/modules.js"]
        doc = doc.replace("<script>Site.start();</script>", "".join(f'<script src="../{x}"></script>\n' for x in need) + "<script>Site.start();</script>")
    doc = doc.replace('<script>Site.start();</script>', '<script src="../assets/content.js"></script>\n'
                      + ("".join(f'<script src="../assets/{x}.js"></script>\n' for x in script.split())) + '<script>Site.start();</script>')
    RAW[path] = doc
    with open(out, "w", encoding="utf-8") as f:
        f.write(doc.replace(NAME, ""))


def trail(*items):
    return '<nav class="ct-trail" aria-label="Breadcrumb">' + " / ".join(f'<a href="{h}">{esc(t)}</a>' for t, h in items) + "</nav>"


def feature_cards(routes):
    ico = {r: i for r, _, i, _ in shell.FEATURES}
    return '<div class="ct-feats">' + "".join(
        f'<a href="../features/{shell.SLUG[r]}.html">{shell.icon(ico[r])}<b data-l="n.{r}">{shell.W["n." + r]}</b><small data-l="d.{r}">{shell.W["d." + r]}</small></a>' for r in routes) + "</div>"


def tool_cards(keys):
    return '<div class="ct-feats">' + "".join(
        f'<a href="../tools/{slug}.html">{shell.icon(ico)}<b>{esc(TOOL_COPY[k]["name"])}</b><small>{esc(TOOL_COPY[k]["card"])}</small></a>' for k, slug, ico, _, _ in shell.TOOLS if k in keys) + "</div>"


def minutes(a):
    return max(2, round(len(re.sub(r"\{\{\w+\}\}|\(\w+:[^)]*\)", "", a["body"]).split()) / 220))


def cover(a):
    """The article's picture in both themes; the page shows the one it needs (covers.py draws them)."""
    return '<span class="ct-cover">' + "".join(
        f'<img class="{c}" src="../assets/covers/{a["slug"]}{t}.png" alt="" width="1200" height="630" loading="lazy">' for c, t in (("day", ""), ("night", "-dark"))) + "</span>"


def article_cards(arts, h="h3"):
    return '<div class="ct-arts">' + "".join(
        f'<a href="../learn/{a["slug"]}.html">{cover(a)}<small>{esc(a["topic"])}</small><{h}>{esc(a["title"])}</{h}></a>' for a in arts) + "</div>"


def end(route, words):
    return (f'<section class="lp-end"><canvas class="lp-bg" aria-hidden="true"></canvas><div class="lp-wrap"><h2>{esc(words)}</h2>'
            f'<a class="btn btn-lg" href="../app.html#/{route}">Try it free</a></div></section>')


def feature_page(route, slug, vals, arts):
    c = COPY[route]
    path = f"features/{slug}.html"
    txt = lambda s: inline(s, vals, [])  # noqa: E731
    points = '<div class="ct-points">' + "".join(f"<div><h3>{txt(h)}</h3><p>{txt(p)}</p></div>" for h, p in c["points"]) + "</div>"
    results = c["more"][0][2] == "wins"            # past calls first: the reasons go under them
    more = "".join(f'<section class="lp-sec{" grey" if k % 2 else ""}"><div class="lp-wrap"><h2>{txt(h)}</h2>'
                   + (f'<p class="lp-sub">{txt(p)}</p>' if p else "") + f"{BLOCKS[b]()}{points if results and k == 1 else str()}</div></section>" for k, (h, p, b) in enumerate(c.get("more", ()), 1))
    faq = "".join(f'<details{" open" if not k else ""}><summary><span>{txt(q)}</span>{shell.icon("chevron-down")}</summary><p>{txt(a)}</p></details>' for k, (q, a) in enumerate(c["faq"]))
    read = [a for a in arts if route in a["features"]][:3]
    others = [r for g in shell.GROUPS for r, _, _, gg in shell.FEATURES if gg == g and r in c["next"]]
    odd = len(c.get("more", ())) % 2
    main = f"""<main id="main" lang="en">
<section class="lp-hero ct-hero"><canvas class="lp-bg" aria-hidden="true"></canvas><div class="lp-wrap">
<h1>{txt(c["h1"])}</h1>
<p class="lp-sub">{txt(c["sub"])}</p>
<div class="lp-cta"><a class="btn btn-primary btn-lg" href="../app.html#/{route}">{esc(c["cta"])}</a></div>
</div></section>
<section class="lp-stage ct-stage"><div class="lp-wrap">{BLOCKS[c["block"]]()}
{"" if results else points}</div></section>
{more}
<section class="lp-sec{"" if odd else " grey"}" id="faq"><div class="lp-wrap"><h2>Common questions</h2><div class="lp-faq">{faq}</div></div></section>
<section class="lp-sec{" grey" if odd else ""}"><div class="lp-wrap"><h2>Keep going</h2>{article_cards(read)}{tool_cards([t[0] for t in shell.TOOLS if route in t[3]])}{feature_cards(others)}</div></section>
{end(route, c["end"])}
</main>"""
    plain = lambda s: re.sub(r"<[^>]+>", "", txt(s))  # noqa: E731
    data = ld(crumbs(("Features", "features/index.html"), (shell.W["n." + route], path)),
              {"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": html.unescape(plain(q)), "acceptedAnswer": {"@type": "Answer", "text": html.unescape(plain(a))}} for q, a in c["faq"]]})
    write(path, c["title"], c["desc"], main, data)
    return path


def features_index():
    parts = "".join(f'<h2 data-l="n.g.{g}">{shell.W["n.g." + g]}</h2>' + feature_cards([r for r, _, _, gg in shell.FEATURES if gg == g]) for g in shell.GROUPS)
    main = f"""<main id="main">
<section class="lp-hero ct-hero"><canvas class="lp-bg" aria-hidden="true"></canvas><div class="lp-wrap"><h1 data-l="n.h">{shell.W["n.h"]}</h1><p class="lp-sub" data-l="n.p">{shell.W["n.p"]}</p></div></section>
<section class="ct-hub"><div class="lp-wrap">{parts}</div></section>
</main>"""
    path = "features/index.html"
    write(path, "Features: signals, charts and market data", "Buy and sell signals, chart patterns, market indicators, 13F holdings, insider trades and more. See everything DipGod can do, free.",
          main, ld(crumbs(("Features", path))))
    return path


def side_card(route):
    """Follows the reader beside an article; on narrow screens it sits under the contents."""
    ico = next(i for r, _, i, _ in shell.FEATURES if r == route)
    return (f'<aside class="ct-side"><div>{shell.icon(ico)}<b>{esc(COPY[route]["end"])}</b><small>{shell.W["d." + route]}</small>'
            f'<a class="btn btn-primary" href="../app.html#/{route}">{esc(COPY[route]["cta"])}</a></div></aside>')


def article_page(a, vals, arts):
    path = f'learn/{a["slug"]}.html'
    refs = "".join(f'<li id="ref-{k + 1}">{esc(who)}. <a href="{esc(url)}" rel="noopener" target="_blank">{esc(title)}</a>. {esc(where)}.</li>'
                   for k, (who, title, where, url) in enumerate(a["refs"][r] for r in a["cited"]))
    toc = "".join(f'<li><a href="#{anchor(h)}">{inline(h, vals, a["cited"])}</a></li>' for h in re.findall(r"(?m)^## (.+)$", a["body"]))
    lead, rest = a["body"].strip().split("\n\n", 1)
    by = {x["slug"]: x for x in arts}
    first = a["features"][0]                              # the feature the article is about
    d = dt.date.fromisoformat(a["updated"])
    main = f"""<canvas class="lp-bg" aria-hidden="true"></canvas>
<main id="main" lang="en">
<article class="ct-article ct-read">
{trail(("Learn", "index.html"), (a["topic"], "index.html"))}
<h1>{esc(a["title"])}</h1>
<p class="ct-by"><a href="../about.html">DipGod</a> · <time datetime="{a["updated"]}">{d:%B} {d.day}, {d.year}</time> · {minutes(a)} min read</p>
{cover(a)}
<div class="ct-body">{markdown(lead, vals, a["cited"])}
<nav class="ct-toc" aria-label="Contents"><ul>{toc}</ul></nav>
{side_card(first)}
{markdown(rest, vals, a["cited"])}
<p class="ct-go"><a class="btn btn-primary btn-lg" href="../app.html#/{first}">{esc(COPY[first]["cta"])}</a></p>
<h2 id="sources">Sources</h2><ol class="ct-refs">{refs}</ol></div>
</article>
<section class="lp-sec grey"><div class="lp-wrap"><h2>Keep going</h2>{tool_cards([t[0] for t in shell.TOOLS if a["slug"] in t[4]])}{article_cards([by[s] for s in a["related"]])}{feature_cards(a["features"])}</div></section>
{end(first, COPY[first]["end"])}
</main>"""
    asked = re.split(r"(?m)^### ", a["body"].split("\n## Common questions\n", 1)[1])[1:] if "\n## Common questions\n" in a["body"] else []
    plain = lambda s: html.unescape(re.sub(r"<sup>.*?</sup>|<[^>]+>", "", inline(" ".join(s.split()), vals, a["cited"])))  # noqa: E731
    faq = [{"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": plain(q), "acceptedAnswer": {"@type": "Answer", "text": plain(t)}}
                                               for q, t in (x.split("\n", 1) for x in asked)]}] if asked else []
    data = ld(*faq, crumbs(("Learn", "learn/index.html"), (a["title"], path)),
              {"@type": "Article", "headline": a["title"], "description": a["desc"], "datePublished": a["date"], "dateModified": a["updated"],
               "mainEntityOfPage": f"{SITE_URL}/{path}", "image": f"{SITE_URL}/assets/covers/{a['slug']}.png",
               "author": {"@type": "Organization", "name": "DipGod", "url": f"{SITE_URL}/about.html"},
               "publisher": {"@type": "Organization", "name": "DipGod", "url": SITE_URL, "logo": {"@type": "ImageObject", "url": f"{SITE_URL}/assets/touch-icon.png"}},
               "citation": [a["refs"][r][3] for r in a["cited"]]})
    write(path, a["seo"], a["desc"], main, data, "article", image=f"covers/{a['slug']}.png")
    return path, a["updated"]


def learn_index(arts):
    path = "learn/index.html"
    main = f"""<main id="main" lang="en">
<section class="lp-hero ct-hero"><canvas class="lp-bg" aria-hidden="true"></canvas><div class="lp-wrap"><h1>Learn how markets move</h1><p class="lp-sub">Clear guides to the questions investors ask, with real stocks and real numbers.</p></div></section>
<section class="ct-hub"><div class="lp-wrap">{article_cards(arts, "h2")}</div></section>
</main>"""
    write(path, "Learn: how the stock market works", "Plain answers on buying the dip, the VIX, yield curves, corrections, 13F filings, insider buying, chart patterns and more.",
          main, ld(crumbs(("Learn", path))))
    return path, max(a["updated"] for a in arts)


def holds(rule, raw):
    """Whether a comparison the text relies on ("off10_12m > any_12m") is still true in today's data."""
    a, op, b = rule.split()
    num = lambda k: float(re.sub(r"[^\d.−-]", "", str(raw[k])).replace("−", "-")) if k in raw else float(k)  # noqa: E731
    return num(a) > num(b) if op == ">" else num(a) < num(b)


def build():
    """Write every page. Returns [(path, last change)] for the sitemap."""
    for d in ("features", "learn"):
        shutil.rmtree(os.path.join(SITE, d), ignore_errors=True)
    vals, arts, today = values(), articles(), load("screener")["as_of"]
    urls = [(features_index(), today)] + [(feature_page(r, s, vals, arts), today) for r, s, _, _ in shell.FEATURES]
    urls += [learn_index(arts)] + [article_page(a, vals, arts) for a in arts]
    for a in arts:
        for rule in a["holds"]:
            if not holds(rule, vals):
                print(f"  WARNING learn/{a['slug']}: the text says {rule}, the data no longer does")
    print(f"content: {len(shell.FEATURES)} feature pages, {len(arts)} articles")
    return urls


def lint():
    """Problems in the copy that need no data to find."""
    bad, arts = [], articles()
    slugs = {a["slug"] for a in arts}
    routes = {r for r, _, _, _ in shell.FEATURES}

    def meta(where, title, desc):
        if not 25 <= len(title) <= 55:
            bad.append(f"{where}: title has {len(title)} characters (25 to 55)")
        if not 90 <= len(desc) <= 160:
            bad.append(f"{where}: description has {len(desc)} characters (90 to 160)")

    def links(where, text):
        for kind, name in re.findall(r"\]\((\w+):([^)]+)\)", text):
            if (kind == "feature" and name not in routes) or (kind == "learn" and name not in slugs) or (kind == "tool" and name not in TOOL_COPY) or kind not in ("feature", "learn", "tool", "indicator", "stock", "app", "page", "https"):
                bad.append(f"{where}: link to {kind}:{name}")
    if set(TOOL_COPY) != {t[0] for t in shell.TOOLS}:
        bad.append("tools.py and site_shell.TOOLS differ")
    for k, c in TOOL_COPY.items():
        meta(k, c["title"], "x" * 100)         # the description carries today's figures; build_tools checks it
        links(k, json.dumps(c))
    for k, _, _, feats, reads in shell.TOOLS:
        bad += [f"{k}: unknown {x}" for x in feats + reads if x not in routes | slugs]
    if set(COPY) != routes:
        bad.append(f"features.py and site_shell.FEATURES differ: {sorted(set(COPY) ^ routes)}")
    for r, c in COPY.items():
        meta(r, c["title"], c["desc"])
        links(r, json.dumps(c))
        if not any(r in a["features"] for a in arts):
            bad.append(f"{r}: no Learn article belongs to it")
        bad += [f"{r}: next → {x}" for x in c["next"] if x not in routes or x == r]
    import covers
    bad += covers.lint(arts)
    for a in arts:
        meta(a["slug"], a["seo"], a["desc"])
        links(a["slug"], a["body"])
        body = re.findall(r"\]\((\w+):", a["body"])
        if len(a["cited"]) < 4:
            bad.append(f"{a['slug']}: {len(a['cited'])} sources")
        if sum(k in ("feature", "learn", "indicator", "stock", "app") for k in body) < 5:
            bad.append(f"{a['slug']}: fewer than five internal links")
        bad += [f"{a['slug']}: source {k} {why}" for k, why in
                [(k, "is not listed") for k in a["cited"] if k not in a["refs"]] + [(k, "is never cited") for k in a["refs"] if k not in a["cited"]]]
        bad += [f"{a['slug']}: related → {x}" for x in a["related"] if x not in slugs or x == a["slug"]]
        bad += [f"{a['slug']}: unknown feature {x}" for x in a["features"] if x not in routes]
    return bad


if __name__ == "__main__":
    for x in lint():
        print("  lint:", x)
    build()
