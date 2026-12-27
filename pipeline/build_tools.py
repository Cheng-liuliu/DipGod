"""The free tools: site/tools/, one page per question people type into a search engine.

Every page answers the question in its first line with today's figures, then lets the reader dig.
Copy lives in content/tools.py, the list of tools in site_shell.TOOLS. The stock check reads
site/data/px/ in the browser, one ticker at a time, plus tool_names.js once the box is used.

build_pages.py calls build() and adds the result to the sitemap.
"""
import datetime as dt
import html
import json
import os
import re
import shutil
import statistics

import build_content as bc
import pxstore
import site_shell as shell
from backtest_screener import rsi_wilder
from content.tools import COPY

LOW, HIGH = 30, 70
FALLS = (5, 10, 15, 20, 30)
AFTER = ((63, "3 months"), (126, "6 months"), (252, "12 months"))
MARKETS = (("spx", "S&P 500"), ("ndx", "Nasdaq Composite"), ("dji", "Dow Jones"))
SHOW = 25
esc = html.escape
CACHE = {}


def once(f):
    def g(*a):
        k = (f.__name__, *a)
        if k not in CACHE:
            CACHE[k] = f(*a)
        return CACHE[k]
    return g


# ------------------------------------------------------------------ oversold stocks
@once
def etfs():
    """ETF rows in the shape of screener rows, with an RSI worked out from their closes."""
    with open(os.path.join(bc.SITE, "data", "extra_rows.js"), encoding="utf-8") as f:
        rows = json.loads(f.read().split("=", 1)[1].rstrip().rstrip(";"))["rows"]
    out = []
    for r in rows:
        px = pxstore.read(os.path.join(bc.SITE, "data", "px", f'{r["t"]}.js')) if "etf" in r["g"] else None
        if px and len(px) > 60:
            c = [x[1] for x in px]
            out.append({**r, "px": c[-1], "chg": (c[-1] / c[-2] - 1) * 100, "rsi": rsi_wilder(c)[-1], "dd52": (c[-1] / max(c[-252:]) - 1) * 100})
    return out


def extreme(low):
    ok = (lambda v: v < LOW) if low else (lambda v: v > HIGH)
    rows = [s for s in bc.load("screener")["stocks"] + etfs() if s["rsi"] is not None and ok(s["rsi"])]
    return sorted(rows, key=lambda s: -(s["cap"] or 0))


def stocks_only(rows):
    return [s for s in rows if "etf" not in s["g"]]


def list_rows(low):
    sig = bc.load("recent")["rows"]
    out = ""
    for s in extreme(low):
        r = sig.get(s["t"])
        tag = f'<em class="sig-tag {"up" if r[1] == "buy" else "down"}">{r[1].capitalize()}, {dt.date.fromisoformat(r[0]):%b} {int(r[0][8:])}</em>' if r else ""
        kind = "etf" if "etf" in s["g"] else "stock " + " ".join(g for g in s["g"] if g in ("sp500", "ndx"))
        out += (f'<tr data-g="{kind}" data-side="{"low" if low else "high"}" data-r="{s["rsi"]:.1f}" hidden><th scope="row">{bc.stock(s["t"], s["n"], "../app.html#/overview?s=" + s["t"])}</th><td><b>{s["rsi"]:.1f}</b></td>'
                f'<td class="opt">{s["px"]:,.2f}</td><td class="opt">{bc.signed(s["chg"])}</td><td>{bc.signed(s["dd52"], 0)}</td><td class="opt">{tag}</td></tr>')
    return out


def chips(name, items):
    return f'<div class="seg-tabs" data-tabs="{name}">' + "".join(
        f'<button type="button" data-v="{v}" aria-pressed="{"false" if k else "true"}"{"" if k else " class=active"}>{t}</button>' for k, (v, t) in enumerate(items)) + "</div>"


def b_check():
    quick = "".join(f'<button type="button" data-t="{t}">{t}</button>' for t in ("NVDA", "TSLA", "AAPL", "MSFT", "SPY", "QQQ"))
    return (f'<form class="tl-find" role="search" autocomplete="off"><label class="tl-box">{shell.icon("search")}<input type="text" name="s" placeholder="Ticker or company" aria-label="Ticker or company" '
            f'role="combobox" aria-expanded="false" aria-controls="tlHits" autocapitalize="characters" spellcheck="false"></label><button class="btn btn-primary btn-lg">Check</button><ul id="tlHits" role="listbox" hidden></ul></form>'
            f'<div class="tl-quick">{quick}</div>')


def b_list():
    body = list_rows(True) + list_rows(False)
    # the first rows are visible without scripts
    head = '<th scope="col">Stock</th><th scope="col">RSI</th><th scope="col" class="opt">Price</th><th scope="col" class="opt">Day</th><th scope="col">From high</th><th scope="col" class="opt">Latest signal</th>'
    for _ in range(SHOW):
        body = body.replace('" hidden>', '">', 1)
    return (f'<div class="tl-res" id="tlRes" aria-live="polite" hidden></div><div class="ct-win tl-list" data-show="{SHOW}"><div class="ct-h tl-bar">'
            + chips("side", (("low", "Oversold"), ("high", "Overbought"))) + chips("group", (("stock", "All stocks"), ("sp500", "S&amp;P 500"), ("ndx", "Nasdaq 100"), ("etf", "ETFs")))
            + chips("sort", (("cap", "Largest"), ("rsi", "RSI"))) + f'</div><div class="ct-table"><table><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table></div>'
            '<p class="tl-none" hidden>None today.</p><button type="button" class="tl-more" hidden></button></div>')


@once
def after_oversold():
    """{horizon: ((median, share up) after turning oversold, the same from any day)}, count, first date."""
    hits, base, n, first = {h: [] for h, _ in RSI_AFTER}, {h: [] for h, _ in RSI_AFTER}, 0, None
    for s in bc.load("screener")["stocks"]:
        if "sp500" not in s["g"]:
            continue
        px = pxstore.read(os.path.join(bc.SITE, "data", "px", f'{s["t"]}.js'))
        if not px or len(px) < 300:
            continue
        c = [x[1] for x in px]
        r = rsi_wilder(c)
        first = min(first or px[0][0], px[0][0])
        turned = [i for i in range(16, len(c)) if r[i] < LOW <= r[i - 1]]
        n += len(turned)
        for h, _ in RSI_AFTER:
            hits[h] += [(c[i + h] / c[i] - 1) * 100 for i in turned if i + h < len(c)]
            base[h] += [(c[i + h] / c[i] - 1) * 100 for i in range(16, len(c) - h)]
    f = lambda v: (statistics.median(v), sum(x > 0 for x in v) / len(v) * 100)  # noqa: E731
    return {h: (f(hits[h]), f(base[h])) for h in hits}, n, first


RSI_AFTER = ((21, "1 month"), (63, "3 months"), (252, "12 months"))


def b_after():
    res, _, _ = after_oversold()
    cell = lambda v: f"{bc.signed(v[0])}<small>{v[1]:.0f}% higher</small>"  # noqa: E731
    return bc.table(["Later", "After turning oversold", "From any day"], [[t, cell(res[h][0]), cell(res[h][1])] for h, t in RSI_AFTER], "two")


# ------------------------------------------------------------------ index falls
@once
def closes(k):
    with open(os.path.join(bc.ROOT, "data", "raw", "panic", f"{k}.csv"), encoding="utf-8") as f:
        return [(d, float(c)) for d, c in (x.strip().split(",")[:2] for x in list(f)[1:]) if c and float(c) > 0]


@once
def below(k):
    """[date, per cent below the highest close so far]."""
    peak, out = 0, []
    for d, c in closes(k):
        peak = max(peak, c)
        out.append((d, (c / peak - 1) * 100))
    return out


@once
def falls(k, size):
    """Falls of at least size per cent, high to new high: indexes of the high, the first close that far down, the low and the recovery."""
    px, out, top, ep = [c for _, c in closes(k)], [], 0, None
    for i, c in enumerate(px):
        if ep:
            if c < px[ep["low"]]:
                ep["low"] = i
            if c >= px[ep["top"]]:
                ep["back"], ep, top = i, None, i
        elif c > px[top]:
            top = i
        elif c <= px[top] * (1 - size / 100):
            ep = {"top": top, "hit": i, "low": i, "back": None}
            out.append(ep)
    return out


@once
def now(k):
    px = closes(k)
    top = max(range(len(px)), key=lambda i: px[i][1])
    low = min(range(top, len(px)), key=lambda i: px[i][1])
    last = px[-1][1]
    return {"last": last, "day": px[-1][0], "high": px[top][1], "high_day": px[top][0], "depth": (last / px[top][1] - 1) * 100,
            "low": (px[low][1] / px[top][1] - 1) * 100, "low_day": px[low][0], "need": (px[top][1] / last - 1) * 100}


def b_now():
    n = now("spx")
    big = f'{bc.pct(n["depth"])}' if n["depth"] < -.05 else "0%"
    facts = [("All-time high", f'{n["high"]:,.0f}', bc.day(n["high_day"])), ("Latest close", f'{n["last"]:,.0f}', bc.day(n["day"]))]
    if n["low"] < -.05:
        facts += [("Lowest since the high", bc.pct(n["low"]), bc.day(n["low_day"])), ("Needed to get back", bc.pct(n["need"]), "")]
    others = "".join(f'<div><span>{t}</span>{bc.bar(now(k)["depth"], 30)}<b>{bc.pct(now(k)["depth"])}</b></div>' for k, t in MARKETS)
    return bc.window("Below the all-time high", bc.day(n["day"]),
                     f'<div class="ct-score tl-now"><div><b class="big">{big}</b><div class="tl-ix ct-parts">{others}</div></div><dl>'
                     + "".join(f"<div><dt>{a}</dt><dd>{b}{f'<small>{c}</small>' if c else ''}</dd></div>" for a, b, c in facts) + "</dl></div>"
                     + bc.plot([list(x) for x in below("spx")], "S&P 500 below its all-time high", unit="%", dec=1, hi=0, base=0))


def b_often():
    v, cur = [x[1] for x in below("spx")], now("spx")["depth"]
    rows = ""
    for a, b, t in ((0, -5, "Less than 5% below"), (-5, -10, "5% to 10% below"), (-10, -20, "10% to 20% below"), (-20, -101, "More than 20% below")):
        share = sum(b < x <= a for x in v) / len(v) * 100
        here = b < cur <= a
        rows += f'<div{" class=now" if here else ""}><span>{t}{" <em>Today</em>" if here else ""}</span>{bc.bar(share, 60, cls="ink")}<b>{share:.0f}%</b></div>'
    return f'<div class="ct-win"><div class="ct-parts tl-often">{rows}</div></div>'


def dip_table(k, size):
    px, eps = [c for _, c in closes(k)], falls(k, size)
    far = statistics.median((px[e["low"]] / px[e["hit"]] - 1) * 100 for e in eps if e["back"])
    back = [e["back"] - e["hit"] for e in eps if e["back"]]
    any_ = {h: [(px[i + h] / px[i] - 1) * 100 for i in range(len(px) - h)] for h, _ in AFTER}
    rows = []
    for h, t in AFTER:
        v = [(px[e["hit"] + h] / px[e["hit"]] - 1) * 100 for e in eps if e["hit"] + h < len(px)]
        rows.append([t, bc.signed(statistics.median(v)), f"{sum(x > 0 for x in v)} of {len(v)}", bc.signed(statistics.median(any_[h]))])
    facts = f'<dl class="tl-facts"><div><dt>Times since {closes(k)[1][0][:4]}</dt><dd>{len(eps)}</dd></div><div><dt>Fell further, typically</dt><dd>{bc.pct(far, 0)}</dd></div><div><dt>Back at the high, typically</dt><dd>{span(statistics.median(back) / 252 * 365.25)}</dd></div></dl>'
    return facts + bc.table(["Later", "Typical return", "Times higher", "*From any day"], rows)


def b_dip():
    pick = chips("ix", [(k, esc(t)) for k, t in MARKETS]) + '<div class="seg-tabs" data-tabs="fall">' + "".join(
        f'<button type="button" data-v="{f}" aria-pressed="{"true" if f == 10 else "false"}"{" class=active" if f == 10 else ""}>−{f}%</button>' for f in FALLS) + "</div>"
    panes = "".join(f'<div data-pane="{k}-{f}"{"" if (k, f) == ("spx", 10) else " hidden"}>{dip_table(k, f)}</div>' for k, _ in MARKETS for f in FALLS)
    return f'<div class="ct-win tl-dip"><div class="ct-h tl-bar">{pick}</div>{panes}</div>'


def b_falls():
    px, eps = closes("spx"), falls("spx", 10)[::-1]
    rows = [[bc.day(px[e["top"]][0]), bc.day(px[e["low"]][0]) if e["back"] else f'{bc.day(px[e["low"]][0])} so far', f'<span class="down">{bc.pct((px[e["low"]][1] / px[e["top"]][1] - 1) * 100)}</span>',
             gap(px[e["top"]][0], px[e["low"]][0]), gap(px[e["low"]][0], px[e["back"]][0]) if e["back"] else "Not yet"] for e in eps]
    return more(bc.table(["High", "*Low", "Fall", "*High to low", "Low to new high"], rows), 12)


def more(tab, first):
    """The table with its rows after the first ones folded away."""
    head, body = tab.split("<tbody>")
    rows = body.split("<tr>")[1:]
    if len(rows) <= first:
        return tab
    body = "".join("<tr>" + r for r in rows[:first]) + "".join("<tr hidden>" + r for r in rows[first:])
    return f'<div class="tl-fold">{head}<tbody>{body}<button type="button" class="tl-more">Show all {len(rows)}</button></div>'


# ------------------------------------------------------------------ bull and bear markets
def days(a, b):
    return (dt.date.fromisoformat(b) - dt.date.fromisoformat(a)).days


def span(d):
    """A number of days in words."""
    if d < 45:
        n, unit = round(d), "day"
    elif d < 700:
        n, unit = round(d / 30.44), "month"
    else:
        n, unit = f"{d / 365.25:.1f}".removesuffix(".0"), "year"
    return bc.N(f"{n} {unit}{'' if str(n) == '1' else 's'}")


def gap(a, b):
    return span(days(a, b))


@once
def phase(k):
    """The market the index is in now: bull or bear, since when, and its change."""
    px, n = closes(k), now(k)
    c = [x[1] for x in px]
    top = max(range(len(c)), key=c.__getitem__)
    low = min(range(top, len(c)), key=c.__getitem__)
    if c[low] <= c[top] * .8:                    # 20% down and no new high since
        after = max(range(low, len(c)), key=c.__getitem__)
        if c[-1] <= c[after] * .8:
            return {"bull": False, "from": after, "since": px[after][0], "chg": (c[-1] / c[after] - 1) * 100, **n}
        if c[after] < c[low] * 1.2:
            return {"bull": False, "from": top, "since": px[top][0], "chg": (c[-1] / c[top] - 1) * 100, **n}
        start = low
    else:
        start = falls(k, 20)[-1]["low"]
    return {"bull": True, "from": start, "since": px[start][0], "chg": (c[-1] / c[start] - 1) * 100, **n}


@once
def cycles():
    """Every S&P 500 bear market since 1956 and the bull markets between them: [bull, from, to or None, change], oldest first."""
    px, p = closes("spx"), phase("spx")
    bears = [e for e in falls("spx", 20) if px[e["top"]][0] >= "1956"]
    out = []
    for k, e in enumerate(bears):
        running = not p["bull"] and k == len(bears) - 1
        out.append([False, e["top"], None if running else e["low"]])
        if not running:
            out.append([True, e["low"], bears[k + 1]["top"] if k + 1 < len(bears) else None])
    return [[b, px[i][0], px[j][0] if j is not None else None, (px[-1 if j is None else j][1] / px[i][1] - 1) * 100] for b, i, j in out]


def b_phase():
    rows = []
    for k, t in MARKETS:
        p = phase(k)
        line = p["high"] * .8 if p["bull"] else closes(k)[min(range(p["from"], len(closes(k))), key=lambda i: closes(k)[i][1])][1] * 1.2
        rows.append([f"<b>{esc(t)}</b>", f'<em class="sig-tag {"up" if p["bull"] else "down"}">{"Bull" if p["bull"] else "Bear"}</em>', bc.day(p["since"]), bc.signed(p["chg"], 0), bc.signed(p["depth"]), f"{line:,.0f}"])
    s = phase("spx")
    word = "Bull market" if s["bull"] else "Bear market"
    return bc.window("S&amp;P 500", bc.day(s["day"]),
                     f'<div class="tl-word"><b class="big {"up" if s["bull"] else "down"}">{word}</b><span>{gap(s["since"], s["day"])}, {bc.pct(s["chg"], 0)}</span></div>'
                     + bc.table(["Index", "Now", "*Since", "~Change", "From high", "*Bear below" if all(phase(k)["bull"] for k, _ in MARKETS) else "*Turns at"], rows))


def b_cycles():
    top = max(abs(c[3]) for c in cycles() if c[0])
    rows = [[f'<em class="sig-tag {"up" if b else "down"}">{"Bull" if b else "Bear"}</em>', bc.day(i), bc.day(j) if j else "Today", gap(i, j or now("spx")["day"]),
             f'<span class="tl-size">{bc.bar(v, top)}{bc.signed(v, 0)}</span>'] for b, i, j, v in cycles()[::-1]]
    return more(bc.table(["Market", "From", "*To", "Length", "Change"], rows, "cyc"), 12)


BLOCKS = {
    "oversold": lambda c: (b_check(), b_list(), [(c["after"], b_after())]),
    "drawdown": lambda c: ("", b_now(), [(c["dip"], b_dip()), (c["often"], b_often()), (c["list"], b_falls())]),
    "bullbear": lambda c: ("", b_phase(), [(c["list"], b_cycles()), (c["mood"], bc.b_score())]),
}


# ------------------------------------------------------------------ figures and pages
def values():
    n, s, res = now("spx"), phase("spx"), after_oversold()
    bears = [(days(i, j), -v) for b, i, j, v in cycles() if not b and j]
    bulls = [(days(i, j), v) for b, i, j, v in cycles() if b and j]
    mean = statistics.mean
    depth = -n["depth"]
    kind = "bull" if s["bull"] else "bear"
    flip = (f'The S&P 500 would have to close at {n["high"] * .8:,.0f} or lower, which is 20% below its high of {n["high"]:,.0f}. That is {(1 - n["high"] * .8 / n["last"]) * 100:.0f}% below the latest close.'
            if s["bull"] else "It already is one. It ends once the S&P 500 has climbed 20% from its lowest close.")
    return {
        "os_n": len(stocks_only(extreme(True))), "ob_n": len(stocks_only(extreme(False))), "os_sig": sum(bc.load("recent")["rows"].get(x["t"], ("", ""))[1] == "buy" for x in stocks_only(extreme(True))), "os_day": bc.day(bc.load("screener")["as_of"]), "os_since": res[2][:4],
        "os_up3": f"{res[0][63][0][1]:.0f}%", "any_up3": f"{res[0][63][1][1]:.0f}%",
        "dd_line": (f'The S&P 500 closed {depth:.1f}% below its all-time high of {n["high"]:,.0f}, set on {bc.day(n["high_day"])}.' if depth >= .05
                    else f'The S&P 500 closed at an all-time high of {n["high"]:,.0f} on {bc.day(n["day"])}.'),
        "dd_need": f'{n["need"]:.1f}%', "dd_n10": len(falls("spx", 10)), "dd_n20": len(falls("spx", 20)),
        "bb_line": f'We are in a {kind} market. The S&P 500 is {"up" if s["chg"] > 0 else "down"} {abs(s["chg"]):.0f}% since {bc.day(s["since"])}.', "bb_flip": flip,
        "bear_avg": f"{mean(x[1] for x in bears):.0f}%", "bear_len": span(mean(x[0] for x in bears)), "bull_avg": f"{mean(x[1] for x in bulls):.0f}%", "bull_len": span(mean(x[0] for x in bulls)),
        "bear_min": span(min(bears)[0]), "bear_max": span(max(bears)[0]),
    }


def page(key, slug, vals):
    c, path = COPY[key], f"tools/{slug}.html"
    txt = lambda s: bc.inline(s, vals, [])  # noqa: E731
    plain = lambda s: html.unescape(re.sub(r"<[^>]+>", "", txt(s)))  # noqa: E731
    top, stage, parts = BLOCKS[key](c)
    secs = "".join(f'<section class="lp-sec{"" if k % 2 else " grey"}"><div class="lp-wrap"><h2>{txt(h)}</h2>' + (f'<p class="lp-sub">{txt(p)}</p>' if p else "") + f"{b}</div></section>"
                   for k, ((h, p), b) in enumerate(parts))
    odd = len(parts) % 2
    faq = "".join(f'<details{" open" if not k else ""}><summary><span>{txt(q)}</span>{shell.icon("chevron-down")}</summary><p>{txt(a)}</p></details>' for k, (q, a) in enumerate(c["faq"]))
    tool = next(t for t in shell.TOOLS if t[0] == key)
    arts = {a["slug"]: a for a in bc.articles()}
    main = f"""<main id="main" lang="en" data-tool="{key}" data-day="{bc.load("screener")["as_of"]}">
<section class="lp-hero ct-hero"><canvas class="lp-wave" aria-hidden="true"></canvas><div class="lp-wrap">
<h1>{txt(c["h1"])}</h1>
<p class="lp-sub">{txt(c["sub"]).replace("all-time", "all&#8209;time")}</p>
{top}</div></section>
<section class="lp-stage ct-stage"><div class="lp-wrap">{stage}</div></section>
{secs}
<section class="lp-sec{"" if odd else " grey"}" id="faq"><div class="lp-wrap"><h2>Common questions</h2><div class="lp-faq">{faq}</div></div></section>
<section class="lp-sec{" grey" if odd else ""}"><div class="lp-wrap"><h2>Keep going</h2>{bc.tool_cards([t[0] for t in shell.TOOLS if t[0] != key])}{bc.feature_cards(tool[3])}{bc.article_cards([arts[s] for s in tool[4]])}</div></section>
{bc.end(c["route"], c["end"])}
</main>"""
    data = bc.ld(bc.crumbs(("Tools", "tools/index.html"), (c["name"], path)),
                 {"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": plain(q), "acceptedAnswer": {"@type": "Answer", "text": plain(a)}} for q, a in c["faq"]]})
    desc = plain(c["desc"])
    if not 90 <= len(desc) <= 175:
        print(f"  WARNING tools/{slug}: description has {len(desc)} characters")
    bc.write(path, c["title"], desc, main, data, script="find tools")
    return path


def candles():
    out, y = "", 128
    for k, step in enumerate((14, 18, -6, 22, 16, 24, -18, -24, 8, -26)):
        x, top, h = 24 + k * 30, min(y, y - step), abs(step)
        out += f'<g class="{"up" if step > 0 else "down"}"><path d="M{x},{top - 9}V{top + h + 9}"/><rect x="{x - 7}" y="{top}" width="14" height="{h}"/></g>'
        y -= step
    return out


RSI_LINE = "M8,64L28,50L46,62L66,36L84,46L104,70L124,58L146,88L164,78L186,112L200,104L222,132L240,120L262,96L284,102L312,74"
ART = {      # one drawing per tool for the cards of tools/index.html, 320 by 150
    "oversold": ('<rect class="z" x="0" y="100" width="320" height="50"/><path class="d" d="M0,100H320"/><clipPath id="artLow"><rect x="0" y="100" width="320" height="50"/></clipPath>'
                 f'<path class="l" d="{RSI_LINE}"/><path class="l low" clip-path="url(#artLow)" d="{RSI_LINE}"/><circle class="low" cx="222" cy="132" r="5"/>'),
    "drawdown": ('<path class="f" d="M176,24L196,52L212,44L236,92L252,80L276,118V24Z"/><path class="d" d="M0,24H320"/>'
                 '<path class="l" d="M8,126L34,108L52,116L82,84L102,94L132,54L150,62L176,24L196,52L212,44L236,92L252,80L276,118"/><circle cx="176" cy="24" r="5"/>'
                 '<path class="m" d="M298,32V110M291,102L298,111L305,102"/>'),
    "bullbear": candles(),
}


def index():
    path = "tools/index.html"
    cards = "".join(f'<a href="{slug}.html"><svg viewBox="0 0 320 150" aria-hidden="true">{ART[k]}</svg><h2>{esc(COPY[k]["name"])}</h2><p>{esc(COPY[k]["card"])}</p></a>' for k, slug, *_ in shell.TOOLS)
    main = f"""<main id="main" lang="en">
<section class="lp-hero ct-hero"><canvas class="lp-wave" aria-hidden="true"></canvas><div class="lp-wrap"><h1>Free stock market tools</h1><p class="lp-sub">Quick answers on oversold stocks, market falls and bull or bear markets, updated every trading day.</p></div></section>
<section class="ct-hub"><div class="lp-wrap"><div class="tl-cards">{cards}</div></div></section>
</main>"""
    bc.write(path, "Free Stock Market Tools", "Free tools for investors: today's oversold stocks, how far the S&P 500 is from its all-time high, and whether this is a bull or bear market.",
             main, bc.ld(bc.crumbs(("Tools", path))))
    return path


def build():
    """Write every page and the ticker list of the stock check. Returns [(path, last change)] for the sitemap."""
    shutil.rmtree(os.path.join(bc.SITE, "tools"), ignore_errors=True)
    rows = [[s["t"], s["n"]] for s in sorted(bc.load("screener")["stocks"] + etfs(), key=lambda s: -(s["cap"] or 0))]
    with open(os.path.join(bc.SITE, "data", "tool_names.js"), "w", encoding="utf-8") as f:
        f.write("window.DIPGOD_NAMES=" + json.dumps(rows, ensure_ascii=False, separators=(",", ":")) + ";")
    vals, day = {**bc.values(), **values()}, bc.load("screener")["as_of"]
    urls = [(index(), day)] + [(page(t[0], t[1], vals), day) for t in shell.TOOLS]
    print(f"tools: {len(shell.TOOLS)} pages, {vals['os_n']} oversold, {vals['ob_n']} overbought, {vals['bb_line']}")
    return urls


if __name__ == "__main__":
    build()
