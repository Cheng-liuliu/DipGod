"""Covers of the Learn articles: a keyword, a diagram that sums the article up, and the logo.

An article describes its cover in its header; there is nothing to draw by hand:

    keyword: Buy / the dip                              (one to three short lines)
    cover: price | line 62 82 50 36 16 | buy 34 41 47 | foot Buy in parts > Give it time

The first word is the kind of diagram, the rest are its parts:

    price   a price line.   line: heights 0-100, evenly spaced · buy / sell: where the marks stand (0-100 across)
            drop 16 47 −20%: the fall between two places · level 72 −10% Correction: a dashed level with its name
    bands   a line over coloured zones.   line · band 0 15 cold Calm: from, to, tone, name (the scale ends at the last band)
    bars    bar 90 up New: length, tone, name
    dots    row CEO 20 64: name and where its dots stand · window 56 84: the stretch that matters
    pairs   pair Inflation > Energy: a cause and what follows
    curves  curve 20 45 80 muted Normal: heights, tone, name
    gauge   zones · zone cold Fear: equal parts from left to right, named at both ends · needle 14
    shapes  the eight chart patterns
    foot    (any kind) words under the diagram: "a > b", or "a > 45 days > b" for an arrow with a time on it;
            up, down or muted in front of a word gives it that colour

Tones: up, down, warn, cold, muted. Figures on a cover must not change with the daily data.

Usage: python3 pipeline/covers.py          draws the covers whose header changed (needs Chrome and Pillow; results go into git)
       python3 pipeline/covers.py --all    draws every cover again
verify_code.py fails when an article has no cover or its picture is out of date.
"""
import hashlib
import html
import json
import math
import os
import random
import re
import shutil
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import SITE_DATA  # noqa: E402

OUT = os.path.normpath(os.path.join(SITE_DATA, "..", "assets", "covers"))   # site/data may not exist yet
LOG = os.path.join(OUT, "covers.json")       # what each picture was drawn from
W, H = 1200, 630
M = 56                                       # margin on every side
X, Y, PW, PH = 532, M, W - M - 532, H - 2 * M  # the panel
FOOT = 92
FONT = "Inter, system-ui, -apple-system, 'Segoe UI', sans-serif"
THEMES = {
    "": {"bg": "#ffffff", "grid": "#f1f1f3", "panel": "#ffffff", "edge": "#cdcdd2", "rule": "#e6e6e8", "ink": "#16171a", "line": "#33343b", "quiet": "#f1f1f3", "pin": "#ffffff",
         "up": "#00a010", "down": "#e04400", "warn": "#b86a00", "cold": "#0b62c4", "muted": "#6b6b74",
         "up-bg": "#dcf8df", "down-bg": "#ffe6da", "warn-bg": "#fff3e0", "cold-bg": "#e2f0ff", "muted-bg": "#ffffff"},
    "-dark": {"bg": "#121212", "grid": "#1b1b1b", "panel": "#161616", "edge": "#444444", "rule": "#2e2e2e", "ink": "#ededed", "line": "#d6d6dc", "quiet": "#262626", "pin": "#0b0b0b",
              "up": "#1fd13a", "down": "#ff6a2b", "warn": "#f5a524", "cold": "#5aa9ff", "muted": "#9a9aa1",
              "up-bg": "#0d3214", "down-bg": "#40190a", "warn-bg": "#33240c", "cold-bg": "#0e2a49", "muted-bg": "#161616"},
}
TONES = ("up", "down", "warn", "cold", "muted")
esc = html.escape


def text(x, y, size, words, fill, anchor="start", weight=650):
    return f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" fill="{fill}" font-weight="{weight}" text-anchor="{anchor}" letter-spacing="{-.018 * size:.2f}">{esc(words)}</text>'


def rect(x, y, w, h, fill, more=""):
    return f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="{fill}" {more}/>'


def rule(x1, y1, x2, y2, ink, w=2, more=""):
    return f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{ink}" stroke-width="{w}" {more}/>'


def arrow(x1, x2, y, ink):
    return rule(x1, y, x2 - 10, y, ink, 3) + f'<path d="M{x2:.1f} {y:.1f}l-15 -9v18z" fill="{ink}"/>'


def stroke(points, ink, w=5):
    return '<path d="' + "".join(f"{'L' if k else 'M'}{x:.1f},{y:.1f}" for k, (x, y) in enumerate(points)) + f'" fill="none" stroke="{ink}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"/>'


def wide(words, size):
    """About how wide the words are."""
    return sum(.3 if c in "iljtfr.,' " else .88 if c in "mwMW" else .66 if c.isupper() else .56 for c in words) * size


def rough(heights, seed, n=96, amp=5):
    """(0-100 across, height) of a price line through evenly spaced heights; the same every time."""
    rnd, out, e = random.Random(seed), [], 0
    for i in range(n + 1):
        t = i / n * (len(heights) - 1)
        k = min(int(t), len(heights) - 2)
        e = e * .6 + (rnd.random() - .5) * amp
        out.append((i / n * 100, heights[k] + (heights[k + 1] - heights[k]) * (t - k) + (e if i % n else 0)))
    return out


class Panel:
    """The room for one diagram; x and y take 0-100 across and up."""
    def __init__(self, c, parts, seed, foot):
        self.c, self.parts, self.seed = c, parts, seed
        self.h = PH - (FOOT if foot else 0)

    def all(self, name):
        return [v for k, v in self.parts if k == name]

    def nums(self, name):
        return [float(v) for part in self.all(name) for v in part.split()]

    def x(self, v):
        return X + v / 100 * PW

    def y(self, v, top=34, bottom=34):
        return Y + top + (1 - v / 100) * (self.h - top - bottom)


def price(p):
    c, pts = p.c, rough(p.nums("line"), p.seed)
    room = 78 if p.all("buy") else 34
    top = 78 if p.all("sell") else 40
    at = lambda v: min(pts, key=lambda q: abs(q[0] - v))  # noqa: E731
    xy = lambda q: (p.x(q[0]), p.y(q[1], top, room))  # noqa: E731
    line = [xy(q) for q in pts]
    s = (f'<linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{c["line"]}" stop-opacity=".2"/><stop offset="1" stop-color="{c["line"]}" stop-opacity="0"/></linearGradient>'
         '<path d="' + "".join(f"{'L' if k else 'M'}{x:.1f},{y:.1f}" for k, (x, y) in enumerate(line)) + f'V{Y + p.h}H{X}Z" fill="url(#fade)"/>')
    for k, v in enumerate(p.all("level")):
        at_y, pct, name = v.split(" ", 2)
        ink, y = c["warn" if not k else "down"], p.y(float(at_y), top, room)
        s += rule(X, y, X + PW, y, ink, 3, 'stroke-dasharray="3 9" stroke-linecap="round"') + text(X + 28, y + 46, 36, pct, ink, weight=700) + text(X + 28, y + 82, 28, name, ink)
    for v in p.all("drop"):
        a, b, name = v.split(" ", 2)
        (x1, y1), (x2, y2) = xy(at(float(a))), xy(at(float(b)))
        s += rule(x1 + 16, y1, x2, y1, c["down"], 3, 'stroke-dasharray="3 9" stroke-linecap="round"') + rule(x2, y1, x2, y2 - 32, c["down"], 3)
        s += f'<path d="M{x2:.1f} {y2 - 18:.1f}l-9 -15h18z" fill="{c["down"]}"/>' + text(x2 + 18, y1 + 48, 44, name, c["down"], weight=700)
    s += stroke(line, c["line"])
    for side, way in (("buy", 1), ("sell", -1)):
        for v in p.nums(side):
            x, y = xy(at(v))
            ink = c["up" if way > 0 else "down"]
            s += rule(x, y, x, y + way * 40, ink, 4) + f'<circle cx="{x:.1f}" cy="{y:.1f}" r="8.5" fill="{ink}" stroke="{c["panel"]}" stroke-width="3"/><circle cx="{x:.1f}" cy="{y + way * 44:.1f}" r="24" fill="{ink}"/>'
            s += text(x, y + way * 44 + 10, 28, "B" if way > 0 else "S", c["pin"], "middle", 700)
    return s


def bands(p):
    c, rows = p.c, [v.split(" ", 3) for v in p.all("band")]
    end = float(rows[-1][1])
    y = lambda v: Y + p.h * (1 - v / end)  # noqa: E731
    s = ""
    for a, b, tone, name in rows:
        a, b = float(a), float(b)
        s += rect(X, y(b), PW, y(a) - y(b), c[tone + "-bg"])
        mid, thin = (y(a) + y(b)) / 2, y(a) - y(b) < 80
        s += text(X + PW - 28, mid + (12 if thin else -2), 36, name, c[tone], "end")
        if not thin:
            s += text(X + PW - 28, mid + 34, 30, f"{a:g}+" if b == end else f"{a:g}–{b:g}", c[tone], "end", 500)
    return s + stroke([(X + q[0] / 100 * PW * .7, y(q[1])) for q in rough(p.nums("line"), p.seed, 90, 2)], c["line"])


def bars(p):
    c, rows = p.c, [v.split(" ", 2) for v in p.all("bar")]
    step, left = p.h / len(rows), max(wide(r[2], 38) for r in rows) + 60
    s = ""
    for k, (size, tone, name) in enumerate(rows):
        y, full = Y + step * (k + .5), PW - left - 32
        s += text(X + 32, y + 13, 38, name, c["ink"]) + rect(X + left, y - 23, full, 46, c["quiet"]) + rect(X + left, y - 23, full * float(size) / 100, 46, c[tone])
    return s


def dots(p):
    c, rows = p.c, [re.match(r"(.+?) ([\d ]+)$", v).groups() for v in p.all("row")]
    step, left = p.h / len(rows), max(wide(r[0], 38) for r in rows) + 72
    x = lambda v: X + left + v / 100 * (PW - left - 44)  # noqa: E731
    a, b = p.nums("window")
    s = rect(x(a), Y, x(b) - x(a), p.h, c["up-bg"])
    for k, (name, at) in enumerate(rows):
        y = Y + step * (k + .5)
        s += (rule(X, Y + step * k, X + PW, Y + step * k, c["rule"]) if k else "") + text(X + 32, y + 13, 38, name, c["ink"])
        for v in map(float, at.split()):
            hit = a <= v <= b
            s += f'<circle cx="{x(v):.1f}" cy="{y:.1f}" r="{25 if hit else 15}" fill="{c["up"] if hit else c["edge"]}"/>' + (text(x(v), y + 10, 28, "B", c["pin"], "middle", 700) if hit else "")
    return s


def pairs(p):
    c, rows = p.c, [v.split(" > ") for v in p.all("pair")]
    step, cut = p.h / len(rows), max(wide(r[0], 38) for r in rows) + 60
    s = ""
    for k, (cause, then) in enumerate(rows):
        y = Y + step * (k + .5)
        s += (rule(X, Y + step * k, X + PW, Y + step * k, c["rule"]) if k else "") + text(X + 32, y + 13, 38, cause, c["ink"], weight=550)
        s += arrow(X + cut, X + cut + 62, y, c["muted"]) + text(X + cut + 90, y + 13, 38, then, c["up"], weight=700)
    return s


def curves(p):
    c, s = p.c, ""
    for v in p.all("curve"):
        nums, tone, name = re.match(r"([\d. ]+) (\w+) (.+)", v).groups()
        pts = [float(n) for n in nums.split()]
        n, out = 40, []
        for i in range(n + 1):                 # a smooth line through three heights
            t = i / n
            out.append((p.x(9 + t * 82), p.y((1 - t) ** 2 * pts[0] + 2 * t * (1 - t) * pts[1] + t * t * pts[2])))
        ink = c[tone]
        s += stroke(out, ink, 8) + "".join(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="14" fill="{ink}" stroke="{c["panel"]}" stroke-width="4"/>' for x, y in (out[0], out[-1]))
        s += text(out[0][0] - 14, out[0][1] + (62 if pts[0] < pts[2] else -30), 38, name, ink, weight=700)
    return s


def gauge(p):
    c, zones = p.c, [v.split(" ", 1) for v in p.all("zone")]
    cx, cy, r, w = X + PW / 2, Y + p.h / 2 + 108, 228, 84
    spot = lambda t, q: (cx - q * math.cos(math.pi * t), cy - q * math.sin(math.pi * t))  # noqa: E731
    s = ""
    for k, (tone, _) in enumerate(zones):
        (x1, y1), (x2, y2) = spot(k / len(zones) + (.006 if k else 0), r), spot((k + 1) / len(zones) - (.006 if k < len(zones) - 1 else 0), r)
        fill, soft = tone.split("-")[0], tone.endswith("-soft")
        s += f'<path d="M{x1:.1f} {y1:.1f}A{r} {r} 0 0 1 {x2:.1f} {y2:.1f}" fill="none" stroke="{c["edge"] if fill == "muted" else c[fill]}" stroke-width="{w}" opacity="{.45 if soft else 1}"/>'
    t = p.nums("needle")[0] / 100
    (x, y), (a, b), (d, e) = spot(t, r - w / 2 - 16), spot(t - .5, 13), spot(t + .5, 13)
    s += f'<path d="M{x:.1f} {y:.1f}L{a:.1f} {b:.1f}L{d:.1f} {e:.1f}Z" fill="{c["ink"]}"/><circle cx="{cx}" cy="{cy}" r="22" fill="{c["ink"]}"/>'
    first, last = zones[0], zones[-1]
    return s + text(X + 32, cy + 62, 36, first[1], c[first[0]], weight=700) + text(X + PW - 32, cy + 62, 36, last[1], c[last[0]], "end", 700)


def shapes(p):
    from build_content import BULL, SHAPES
    c, s, w, h = p.c, "", PW / 4, p.h / 2
    for k, (key, (pts, ln)) in enumerate(sorted(SHAPES.items(), key=lambda x: x[0] not in BULL)):
        x0, y0 = X + k % 4 * w, Y + k // 4 * h
        put = lambda q: (x0 + 18 + q[0] / 120 * (w - 36), y0 + h / 2 + (q[1] - 35) * 1.5)  # noqa: B023,E731
        (x1, y1), (x2, y2) = put(ln[:2]), put(ln[2:])
        ink = c["up" if key in BULL else "down"]
        s += rect(x0, y0, w, h, "none", f'stroke="{c["rule"]}" stroke-width="2"') + rule(x1, y1, x2, y2, c["muted"], 3, 'stroke-dasharray="3 7"') + stroke([put(q) for q in pts], ink, 6)
    return s


KINDS = {"price": price, "bands": bands, "bars": bars, "dots": dots, "pairs": pairs, "curves": curves, "gauge": gauge, "shapes": shapes}


def footer(c, words):
    y, parts = Y + PH - FOOT, []
    for w in words.split(" > "):
        tone, _, rest = w.partition(" ")
        parts.append((rest, c[tone]) if tone in TONES else (w, c["ink"]))
    (first, ink1), (last, ink2) = parts[0], parts[-1]
    s = rule(X, y, X + PW, y, c["rule"]) + text(X + 32, y + 58, 36, first, ink1) + text(X + PW - 32, y + 58, 36, last, ink2, "end")
    if len(parts) == 3:
        a, b = X + 32 + wide(first, 36) + 26, X + PW - 32 - wide(last, 36) - 26
        s += arrow(a, b, y + 56, c["muted"]) + text((a + b) / 2, y + 40, 30, parts[1][0], c["muted"], "middle", 600)
    return s


def svg(a, theme=""):
    """The cover of one article (its header fields) as an SVG document."""
    c, lines = THEMES[theme], [x.strip() for x in a["keyword"].split(" / ")]
    kind, *rest = [x.strip() for x in a["cover"].split(" | ")]
    parts = [tuple((r + " ").split(" ", 1)) for r in rest]
    parts = [(k, v.strip()) for k, v in parts]
    foot = next((v for k, v in parts if k == "foot"), "")
    s = rect(0, 0, W, H, c["bg"])
    s += "".join(rule(x, 0, x, H, c["grid"], 1.5) for x in range(M, W, 32)) + "".join(rule(0, y, W, y, c["grid"], 1.5) for y in range(M - 32, H, 37))
    size = 92
    s += "".join(text(M - 5, M + 68 + k * 94, size, ln, c["ink"], weight=700) for k, ln in enumerate(lines))
    s += f'<g transform="translate({M} {H - M - 56}) scale(1.4)"><path d="M0 0h40v40H0z" fill="{c["ink"]}"/><path d="M7 11l11 17" stroke="{c["bg"]}" stroke-width="4.4"/><path d="M16.2 30L33 10" stroke="#00c104" stroke-width="4.4"/></g>'
    s += text(M + 74, H - M - 14, 42, "DipGod", c["ink"], weight=700)
    s += rect(X, Y, PW, PH, c["panel"])
    s += f'<clipPath id="p"><rect x="{X}" y="{Y}" width="{PW}" height="{PH}"/></clipPath><g clip-path="url(#p)">' + KINDS[kind](Panel(c, parts, a["slug"], foot)) + (footer(c, foot) if foot else "") + "</g>"
    s += rect(X, Y, PW, PH, "none", f'stroke="{c["edge"]}" stroke-width="2"')
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" font-family="{FONT}">{s}</svg>'


def mark(a):
    return hashlib.sha256("".join(svg(a, t) for t in THEMES).encode()).hexdigest()[:16]


def drawn():
    if not os.path.exists(LOG):
        return {}
    with open(LOG, encoding="utf-8") as f:
        return json.load(f)


def lint(arts):
    """Articles without a cover, with one that cannot be drawn, or with an old picture."""
    bad, log = [], drawn()
    for a in arts:
        s = a["slug"]
        if not a.get("keyword") or not a.get("cover"):
            bad.append(f"{s}: no keyword or cover in the header (see covers.py)")
            continue
        long = [ln for ln in a["keyword"].split(" / ") if wide(ln.strip(), 92) > X - M]
        if long or len(a["keyword"].split(" / ")) > 3:
            bad.append(f"{s}: keyword too long for the cover: {long or a['keyword']}")
        try:
            now = mark(a)
        except (KeyError, ValueError, IndexError, AttributeError) as e:
            bad.append(f"{s}: cover cannot be drawn: {e!r}")
            continue
        if log.get(s) != now or not all(os.path.exists(os.path.join(OUT, f"{s}{t}.png")) for t in THEMES):
            bad.append(f"{s}: cover out of date, run python3 pipeline/covers.py")
    return bad


def chrome():
    for x in (os.environ.get("CHROME"), "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", *map(shutil.which, ("google-chrome", "chromium", "chrome"))):
        if x and os.path.exists(x):
            return x
    sys.exit("covers: Chrome not found; set CHROME to its path")


def main():
    from PIL import Image

    from build_content import articles
    arts, log = articles(), drawn()
    todo = [a for a in arts if a.get("cover") and ("--all" in sys.argv or log.get(a["slug"]) != mark(a) or not all(os.path.exists(os.path.join(OUT, f"{a['slug']}{t}.png")) for t in THEMES))]
    os.makedirs(OUT, exist_ok=True)
    browser = chrome() if todo else ""
    for a in todo:
        with tempfile.TemporaryDirectory() as tmp:
            page, shot = os.path.join(tmp, "c.html"), os.path.join(tmp, "c.png")
            with open(page, "w", encoding="utf-8") as f:       # ids repeat in the two themes, so each gets a document of its own
                f.write("<!doctype html><meta charset=utf-8><style>body{margin:0}iframe{display:block;border:0}</style>"
                        + "".join(f'<iframe width="{W}" height="{H}" srcdoc="{esc("<!doctype html><style>body{margin:0}svg{display:block}</style>" + svg(a, t))}"></iframe>' for t in THEMES))
            subprocess.run([browser, "--headless=new", f"--user-data-dir={tmp}/profile", "--hide-scrollbars", "--force-device-scale-factor=1",
                            f"--window-size={W},{H * len(THEMES)}", f"--screenshot={shot}", f"file://{page}"], check=True, capture_output=True, timeout=60)
            image = Image.open(shot).convert("RGB")
            for k, t in enumerate(THEMES):
                image.crop((0, k * H, W, (k + 1) * H)).quantize(256, method=Image.Quantize.MAXCOVERAGE, dither=Image.Dither.NONE).save(os.path.join(OUT, f"{a['slug']}{t}.png"), optimize=True)
        log[a["slug"]] = mark(a)
        print(f"cover: {a['slug']}")
    log = {a["slug"]: log[a["slug"]] for a in arts if a["slug"] in log}
    with open(LOG, "w", encoding="utf-8") as f:
        json.dump(log, f, indent=1)
        f.write("\n")
    for name in os.listdir(OUT):                                # covers of articles that are gone
        if name.endswith(".png") and re.sub(r"(-dark)?\.png$", "", name) not in log:
            os.remove(os.path.join(OUT, name))
    bad = lint(arts)
    print("\n".join(bad) if bad else f"covers: {len(arts)} up to date, {len(todo)} drawn")
    sys.exit(bool(bad))


if __name__ == "__main__":
    main()
