"""Checks that need only the code in git: no data, no network, a few seconds.

Every pull request runs this (.github/workflows/check.yml), and verify.py runs it again before a
release, so a rule lives in one place. Anything that needs built data belongs in verify.py.

Usage: python3 pipeline/verify_code.py
"""
from __future__ import annotations

import glob
import json
import os
import re
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from html import unescape

import build_content
import localize
import site_shell
from content.features import COPY

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "site")
# made by update.sh, not in git
BUILT = ("data/", "indicators/", "features/", "learn/", "tools/", "ja/", "ko/", "de/", "fr/", "nl/", "es/", "zh-tw/")
SAME_EVERYWHERE = {"scr.col.chg"}                # "1D": the English text serves every language

I18N_JS = """
const fs = require("fs"), vm = require("vm");
global.window = {};
JSON.parse(process.argv[1]).forEach((f) => vm.runInThisContext(fs.readFileSync(f, "utf8"), { filename: f }));
const I = window.I18N, locs = I.locales.map((l) => l.code), keys = {};
locs.forEach((c) => { keys[c] = Object.keys(Object.assign({}, I.ui[c], (I.extra || {})[c])); });
console.log(JSON.stringify({ locs, keys }));
"""


def read(*path):
    with open(os.path.join(SITE, *path), encoding="utf-8") as f:
        return f.read()


def syntax(ok, bad):
    files = sorted(glob.glob(os.path.join(SITE, "assets", "**", "*.js"), recursive=True))
    with ThreadPoolExecutor(4) as pool:
        res = list(pool.map(lambda p: subprocess.run(["node", "--check", p], capture_output=True, text=True), files))
    wrong = [f"{os.path.basename(p)}: {r.stderr.strip()[:200]}" for p, r in zip(files, res) if r.returncode]
    if wrong:
        bad("JS 语法", "; ".join(wrong[:3]))
    else:
        ok("JS 语法", f"{len(files)} 个脚本通过 node --check")


def pages(ok, bad):
    html = {n: read(n) for n in ("app.html", "index.html", "faq.html", "about.html", "404.html", "privacy.html", "terms.html")}
    need = {
        "app.html": ["assets/app.js", "assets/styles.css", "assets/shell.css", "assets/shell.js", "assets/zones.js",
                     "assets/research.js", "assets/i18n-panic.js", "data/catalog.js", 'id="gauge"', 'id="sections"',
                     'id="modal"', 'id="res-body"', 'class="sidebar"', 'class="tabbar"', 'id="view-overview"', 'id="view-screener"'],
        "index.html": ["assets/landing.js", "assets/landing.css", "assets/site.js", "assets/zones.js", "data/catalog.js", "data/landing.js", "data/words/en.js",
                       "data/wins.js", "data/site_stats.js", 'class="lp-nav"', 'class="lp-hero"', 'id="signals"', 'id="results"', 'id="watch"'],
    }
    miss = [f"{n} 缺少 {x}" for n, xs in need.items() for x in xs if x not in html[n]]
    lost = [f"{n} 引用了不存在的 {ref}" for n, h in html.items()
            for ref in re.findall(r'(?:src|href)="([^"#?:]+\.(?:js|css|html|svg|png|webp|ico))', h)
            if not ref.lstrip("/").startswith(BUILT) and not os.path.exists(os.path.join(SITE, ref.lstrip("/")))]
    if miss or lost:
        bad("站点结构", "; ".join((miss + lost)[:6]))
    else:
        ok("站点结构", "落地页、工作台、FAQ、About、404 和条款页的挂载点、脚本和样式齐全")

    both = html["app.html"] + html["index.html"]
    old_icons = both.count("data-ico=")
    if old_icons:
        bad("图标系统", f"仍有 {old_icons} 处旧的内联图标占位（data-ico）")
    else:
        ok("图标系统", f"统一使用图标 sprite（{both.count('<use href=' + chr(34) + '#i-')} 处引用）")
    if "--ctl-h" not in read("assets", "shell.css"):
        bad("控件规范", "shell.css 缺少控件尺寸令牌 --ctl-h")
    else:
        ok("控件规范", "按钮/下拉/输入共用 --ctl-h 控件尺寸")


def time_axis(ok, bad):
    """Charts must map X from calendar time, not from point index: compact() keeps daily points for
    recent years but monthly ones for older history, so index spacing would distort decades."""
    app = read("assets", "app.js")
    i0 = app.find("function drawChart(")
    i1 = app.find("/* ---------------------------------------------------------------- modal */")
    chart = app[i0:i1] if 0 <= i0 < i1 else ""
    want = ["const times = pts.map((p) => T(p[0]));",
            "((times[i] - t0) / tSpan) * pw",
            "nearestIdx(mx)",
            "const timeOK = times.every",   # guarded fallback for bad dates
            "spanYears > 4"]                # even calendar-year ticks
    miss = [w for w in want if w not in chart]
    legacy = chart.count("(i * pw) / (pts.length - 1)")   # allowed only inside the timeOK fallback
    if not chart or miss or legacy > 1:
        bad("图表时间轴", f"drawChart 未使用日历时间映射，缺 {miss} / 旧映射 {legacy} 处")
    else:
        ok("图表时间轴", "X / 刻度 / 悬浮 / 拖选均按真实日期映射，长短跨度等距")


def translations(ok, bad):
    """Every key in all 8 languages, and every key the code or pages name in quotes exists."""
    files = [os.path.join(SITE, f) for f in re.findall(r'src="(assets/i18n[^"?]*\.js)', read("app.html"))]
    r = subprocess.run(["node", "-e", I18N_JS, json.dumps(files)], capture_output=True, text=True)
    if r.returncode:
        return bad("界面文案", f"翻译文件无法加载：{r.stderr.strip()[:200]}")
    info = json.loads(r.stdout)
    locs, keys = info["locs"], {c: set(k) for c, k in info["keys"].items()}
    if len(locs) != 8 or {"zh-CN", "ar"} & set(locs):
        bad("语言数量", f"{len(locs)} 种: {locs}")
    else:
        ok("语言数量", "、".join(locs))
    code = "".join(read("assets", f) for f in ("app.js", "company.js", "research.js", "account.js"))
    used = set(re.findall(r'\bt\("([\w.-]+)"[,)]', code)) | set(re.findall(r'data-i18n(?:-[a-z]+)?="([\w.-]+)"', read("app.html")))
    unknown = sorted(used - keys["en"])
    # some old keys exist only in English and Traditional Chinese (index names, or no longer shown),
    # so a gap counts when the code names the key or at least three languages have it
    every = set().union(*keys.values())
    due = {k for k in every if k in used and k not in SAME_EVERYWHERE or sum(k in v for v in keys.values()) > 2}
    miss = {c: sorted(due - k)[:5] for c, k in keys.items() if due - k}
    if miss or unknown:
        bad("界面文案", f"缺翻译 {miss}，用到但没有定义 {unknown[:8]}")
    else:
        ok("界面文案", f"{len(due)} 个键 × {len(locs)} 种语言齐全，代码直接引用的 {len(used)} 个都有定义")


SITE_JS = """
const fs = require("fs"), vm = require("vm");
global.window = {};
JSON.parse(process.argv[1]).forEach((f) => vm.runInThisContext(fs.readFileSync(f, "utf8"), { filename: f }));
console.log(JSON.stringify(window.DIPGOD_SITE));
"""


def help_pages(ok, bad):
    """FAQ, About, 404 and the landing page carry the English copy in their HTML for search engines
    and for visitors without scripts; it has to be the text site.js would put there."""
    files = [os.path.join(SITE, "assets", f"i18n-{n}.js") for n in ("site", "help", "home")]
    r = subprocess.run(["node", "-e", SITE_JS, json.dumps(files)], capture_output=True, text=True)
    if r.returncode:
        return bad("帮助页文案", f"文案文件无法加载：{r.stderr.strip()[:200]}")
    pack, wrong, used = json.loads(r.stdout), [], set()
    for name in ("faq.html", "about.html", "404.html", "privacy.html", "terms.html", "index.html"):
        # landing.js fills the figures, so a line with {n} in it reads differently until then
        for _, key, text in re.findall(r'<(\w+)\b[^>]*data-l="([\w.-]+)"[^>]*>(.*?)</\1>', read(name), re.S):
            used.add(key)
            if key in pack["en"] and "{" not in pack["en"][key] and unescape(re.sub(r"<[^>]+>", "", text)) != pack["en"][key]:
                wrong.append(f"{name} {key}")
            elif key not in pack["en"] and name != "index.html":
                wrong.append(f"{name} 用到未定义的 {key}")
    idle = sorted(set(pack["en"]) - used - {"w.buy", "w.sell", "em.new", "top"})
    empty = [f"{c} {k}" for c, v in pack.items() for k, x in v.items() if not x.strip()]
    if wrong or idle or empty or len(pack) != 8:
        bad("帮助页文案", f"与文案不一致 {wrong[:4]}，没用到 {idle[:4]}，空白 {empty[:4]}，语言 {sorted(pack)}")
    else:
        ok("帮助页文案", f"{len(pack['en'])} 条 × {len(pack)} 种语言齐全，网页里的英文与文案一致")


def languages(ok, bad):
    """The seven other languages of the public pages: every sentence is there, with its figures and links."""
    wrong = localize.lint()
    if wrong:
        bad("多语言页面文案", f"{len(wrong)} 处：" + "; ".join(wrong[:5]))
    else:
        ok("多语言页面文案", f"{len(site_shell.LANGS) - 1} 种语言的译文齐全，英文文案都有对应翻译")


def shared_shell(ok, bad):
    """One header and footer on every page, and a landing page for every sidebar module."""
    stale = site_shell.sync(write=False)
    routes = set(re.findall(r'data-route="([\w-]+)"', read("app.html"))) - {"settings"}
    odd = sorted(routes ^ set(site_shell.SLUG)) + sorted(set(site_shell.SLUG) ^ set(COPY))
    if stale or odd:
        bad("导航与功能页", f"页头页脚过期 {stale}（运行 python3 pipeline/site_shell.py），侧栏与功能页不对应 {odd}")
    else:
        ok("导航与功能页", f"{len(site_shell.PAGES)} 个页面的页头页脚一致，{len(routes)} 个侧栏模块都有功能页")


def content(ok, bad):
    wrong = build_content.lint()
    if wrong:
        bad("功能页与文章", "; ".join(wrong[:6]))
    else:
        ok("功能页与文章", f"{len(COPY)} 个功能页、{len(build_content.articles())} 篇文章的标题、描述、站内链接和参考来源齐全")


def wording(ok, bad):
    lp, app, landing = read("index.html"), read("app.html"), read("assets", "landing.js")
    old = [x for x in ("回调、突破、过热三类条件", "96 个指标", "11 个维度", "2,882", "11 dimensions",
                       "96 US indicators", "1.76M", "96 indicators", "3,001 equities") if x in lp + landing]
    fixed = re.findall(r"\d[\d,]{3,} (?:instruments|equities)|\d{4} 只标的", landing + lp)
    with open(os.path.join(ROOT, "pipeline", "build_pages.py"), encoding="utf-8") as f:
        text = lp + app + landing + read("assets", "app.js") + f.read()
    # user-facing pages carry no method notes or source lists (2026-12-24)
    notes = [x for x in ("Method and sources", "How it is built", "How to read it", "How reliable the rules are") if x in text]
    names = [os.path.relpath(p, ROOT) for p in glob.glob(os.path.join(SITE, "*.html")) + glob.glob(os.path.join(SITE, "assets", "*.*"))
             if p.endswith((".html", ".js", ".css")) and re.search("signalyst|signalregime", read(os.path.relpath(p, SITE)), re.I)]
    if old or fixed or notes or names or "applyStats()" not in landing:
        bad("页面文案", f"旧文案 {old}，写死的标的数 {fixed[:3]}，说明性文案 {notes}，旧项目名 {names[:3]}，或落地页未应用 site_stats.js")
    else:
        ok("页面文案", "没有旧文案、写死的数字、说明性文案或旧项目名")


def run(ok, bad):
    for check in (syntax, pages, time_axis, translations, help_pages, languages, shared_shell, content, wording):
        try:
            check(ok, bad)
        except Exception as e:  # noqa: BLE001  one broken check must not hide the others
            bad(check.__name__, f"检查本身出错：{e!r}")


if __name__ == "__main__":
    failed = []

    def show(state, name, detail=""):
        print(f"[{state}] {name}  {detail}")
        if state == "FAIL":
            failed.append(name)
            if os.environ.get("GITHUB_ACTIONS"):
                print(f"::error title={name}::{detail}")
    run(lambda *a: show("PASS", *a), lambda *a: show("FAIL", *a))
    print(f"\n{'失败 ' + str(len(failed)) + ' 项' if failed else '全部通过'}")
    sys.exit(bool(failed))
