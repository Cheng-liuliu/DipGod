"""Build the static dataset consumed by the website.

Reads data/raw/*, computes indicators, writes:
  site/data/catalog.json      - metadata + latest stats + sparklines
  site/data/series/<id>.json  - full (compacted) time series per indicator
"""
from __future__ import annotations

import glob
import json
import os
import sys
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import readings  # noqa: E402
import web_data  # noqa: E402
from common import (RAW, SITE_DATA, add_days, asof, compact, record, csv_series, downsample,
                    rolling_stat, save_json, sma, stdev)
import indicators as ind_mod
from yahoo import fill_pending_close

NOW = datetime.now(timezone.utc)
PERIOD = {"月": 31, "季": 92}        # these readings carry the first day of their period; `lag` starts at its end


# ------------------------------------------------------------------ loaders
class Sources:
    def __init__(self):
        self._fred = {}
        self._cboe = {}
        self._yahoo = {}
        self._cot = {}
        self._breadth = None
        self._px = {}

    def fred(self, sid):
        if sid in self._fred:
            return self._fred[sid]
        path = os.path.join(RAW, "fred", f"{sid}.csv")
        pts = []
        if os.path.exists(path):
            with open(path, encoding="utf-8", errors="ignore") as f:
                pts = csv_series(f.read())
        self._fred[sid] = pts
        return pts

    def cboe(self, name):
        if name in self._cboe:
            return self._cboe[name]
        path = os.path.join(RAW, "cboe", f"{name}.csv")
        pts = []
        if os.path.exists(path):
            with open(path, encoding="utf-8", errors="ignore") as f:
                txt = f.read()
            header = txt.split("\n", 1)[0].strip().split(",")
            col = "CLOSE" if "CLOSE" in [h.strip() for h in header] else header[-1].strip()
            pts = csv_series(txt, value_col=col)
        self._cboe[name] = pts
        return pts

    def yahoo(self, sym):
        if sym in self._yahoo:
            return self._yahoo[sym]
        safe = sym.replace("^", "_").replace("=", "_").replace("/", "_")
        path = os.path.join(RAW, "yahoo", f"{safe}.json")
        pts = []
        if os.path.exists(path):
            try:
                js = json.load(open(path))
                res = fill_pending_close(js["chart"]["result"][0], os.path.getmtime(path))
                ts = res["timestamp"]
                cl = res["indicators"]["quote"][0]["close"]
                for t, c in zip(ts, cl):
                    if c is None:
                        continue
                    d = datetime.fromtimestamp(t, timezone.utc).strftime("%Y-%m-%d")
                    pts.append([d, float(c)])
                pts.sort(key=lambda p: p[0])
            except Exception:  # noqa: BLE001
                pts = []
        self._yahoo[sym] = pts
        return pts

    def book(self, name, read):
        """A series out of a downloaded spreadsheet, or [] when it has never been downloaded."""
        try:
            with open(os.path.join(RAW, "books", name), "rb") as f:
                return read(f.read())
        except FileNotFoundError:
            return []

    def cot(self, key):
        if key in self._cot:
            return self._cot[key]
        path = os.path.join(RAW, "cftc", f"{key}.json")
        res = None
        if os.path.exists(path):
            rows = json.load(open(path))
            net, netp = [], []
            for r in rows:
                d = (r.get("report_date_as_yyyy_mm_dd") or "")[:10]
                try:
                    lng = float(r["noncomm_positions_long_all"])
                    sht = float(r["noncomm_positions_short_all"])
                    oi = float(r["open_interest_all"])
                except (KeyError, TypeError, ValueError):
                    continue
                if not d or oi <= 0:
                    continue
                net.append([d, lng - sht])
                netp.append([d, (lng - sht) / oi * 100])
            net.sort(key=lambda p: p[0])
            netp.sort(key=lambda p: p[0])
            z52 = []
            vals = []
            for d, v in net:
                vals.append(v)
                if len(vals) > 52:
                    vals.pop(0)
                if len(vals) >= 26:
                    m = sum(vals) / len(vals)
                    sd = stdev(vals)
                    z52.append([d, (v - m) / sd if sd else 0.0])
            res = {"net": net, "net_pct": netp, "z52": z52}
        self._cot[key] = res
        return res

    # -------------------------------------------------- breadth
    def prices(self):
        if self._px:
            return self._px
        # single-copy price store (see pipeline/pxstore.py)
        import pxstore
        for path in sorted(glob.glob(os.path.join(SITE_DATA, "px", "*.js"))):
            sym = os.path.basename(path)[:-3]
            if sym.startswith("_"):
                continue
            try:
                rows = pxstore.read(path)
                if len(rows) > 60:
                    self._px[sym] = ([r[0] for r in rows], [r[1] for r in rows])
            except Exception:  # noqa: BLE001
                continue
        for path in glob.glob(os.path.join(RAW, "universe_px", "*.json")):
            sym = os.path.basename(path)[:-5]
            if sym in self._px:
                continue
            try:
                js = json.load(open(path))
                res = js["chart"]["result"][0]
                ts, cl = res["timestamp"], res["indicators"]["quote"][0]["close"]
                dates, closes = [], []
                for t, c in zip(ts, cl):
                    if c is None:
                        continue
                    dates.append(datetime.fromtimestamp(t, timezone.utc).strftime("%Y-%m-%d"))
                    closes.append(float(c))
                if len(closes) > 60:
                    self._px[sym] = (dates, closes)
            except Exception:  # noqa: BLE001
                continue
        return self._px

    def breadth(self):
        if self._breadth is not None:
            return self._breadth
        px = self.prices()
        if len(px) < 80:
            self._breadth = {}
            return self._breadth

        all_dates = sorted({d for dates, _ in px.values() for d in dates})
        idx = {sym: {d: i for i, d in enumerate(dates)} for sym, (dates, _) in px.items()}
        ma200, ma50 = {}, {}
        for sym, (dates, closes) in px.items():
            ma200[sym] = sma(closes, 200)
            ma50[sym] = sma(closes, 50)

        pct200, pct50, netadv, nhnl, adline = [], [], [], [], []
        cum = 0.0
        for d in all_dates:
            a200 = a50 = n200 = n50 = 0
            up = dn = 0
            nh = nl = 0
            for sym, (dates, closes) in px.items():
                i = idx[sym].get(d)
                if i is None:
                    continue
                c = closes[i]
                m2 = ma200[sym][i]
                if m2 is not None:
                    n200 += 1
                    a200 += 1 if c > m2 else 0
                m5 = ma50[sym][i]
                if m5 is not None:
                    n50 += 1
                    a50 += 1 if c > m5 else 0
                if i > 0:
                    up += 1 if c > closes[i - 1] else 0
                    dn += 1 if c < closes[i - 1] else 0
                if i >= 252:
                    w = closes[i - 251:i + 1]
                    if c >= max(w):
                        nh += 1
                    if c <= min(w):
                        nl += 1
            if n200 >= 100:
                pct200.append([d, a200 / n200 * 100])
                pct50.append([d, a50 / n50 * 100 if n50 else 0])
                netadv.append([d, up - dn])
                nhnl.append([d, nh - nl])
                cum += up - dn
                adline.append([d, cum])

        # 10-day average of net advancers
        sm_adv = []
        for i, (d, v) in enumerate(netadv):
            w = [x[1] for x in netadv[max(0, i - 9):i + 1]]
            sm_adv.append([d, sum(w) / len(w)])

        adn = adline  # cumulative net advancers (家)

        self._breadth = {"pct200": pct200, "pct50": pct50, "net_adv": sm_adv,
                         "nh_nl": nhnl, "ad_line": adn, "n": len(px)}
        return self._breadth


# ------------------------------------------------------------------ stats
def stats(points, mode="pct"):
    if not points:
        return None
    d, v = points[-1]
    out = {"date": d, "value": v}

    def change(days):
        p = asof(points, add_days(d, -days))
        if not p or not p[1]:
            return None
        return (v / p[1] - 1) * 100 if mode == "pct" else v - p[1]

    out["chg_1w"] = change(7)
    out["chg_1m"] = change(30)
    out["chg_3m"] = change(91)
    out["chg_1y"] = change(365)
    p5 = rolling_stat(points, 5, "pct")
    z5 = rolling_stat(points, 5, "z")
    out["pct_5y"] = p5[-1][1] if p5 else None
    out["z_5y"] = z5[-1][1] if z5 else None
    span = (datetime.fromisoformat(points[-1][0]) - datetime.fromisoformat(points[0][0])).days / 365.25
    out["pct_window"] = max(1, min(5, round(span)))

    win = [p[1] for p in points if p[0] >= add_days(d, -365 * 5)]
    if win:
        out["min_5y"], out["max_5y"] = min(win), max(win)
    return out


def tone(ind, value, pct):
    """Direction-aware colour tone: 1 = supportive for risk assets."""
    if ind["dir"] == 0 or pct is None:
        return 0
    score = pct if ind["dir"] > 0 else 100 - pct
    if score >= 70:
        return 1
    if score <= 30:
        return -1
    return 0


def main():
    src = Sources()
    inds = ind_mod.build(src)
    print(f"built {len(inds)} indicators")

    catalog, series_out = [], {}
    spx = next(i["series"] for i in inds if i["id"] == "spx")
    missing = []
    for ind in inds:
        pts = ind["series"]
        st = stats(pts, ind["chg"])
        if not st:
            missing.append(ind["id"])
            continue
        pct = st.get("pct_5y")
        catalog.append({
            "id": ind["id"], "name": ind["name"], "cat": ind["cat"], "unit": ind["unit"],
            "dec": ind["dec"], "freq": ind["freq"], "source": ind["source"],
            "src_id": ind["src_id"], "desc": ind["desc"], "read": ind["read"],
            "dir": ind["dir"], "chg": ind["chg"], "lag": ind["lag"], "url": ind["url"],
            "latest": st, "tone": tone(ind, st["value"], pct),
            "spark": downsample([p for p in pts if p[0] >= add_days(pts[-1][0], -730)], 70),
            "range": [pts[0][0], pts[-1][0]],
        })
        series_out[ind["id"]] = {"id": ind["id"], "unit": ind["unit"], "dec": ind["dec"],
                                 "points": compact(pts, 5),
                                 "rec": record(pts),
                                 **readings.study(ind["id"], pts, ind["chg"], ind["lag"] + PERIOD.get(ind["freq"], 0), spx, readings.STOCKS)}

    comp = ind_mod.composite(inds)
    if comp:
        print(f"composite score: {comp['score']} as of {comp['as_of']}")

    generated = NOW.strftime("%Y-%m-%d %H:%M UTC")
    cat_obj = {
        "generated_at": generated,
        "categories": [{"id": c, "name": n, "desc": d} for c, n, d in ind_mod.CATS],
        "indicators": catalog,
        "composite": comp,
        "gaps": [
            {"name": "AAII 散户情绪调查", "reason": "官网返回 403，无免费 API，完整历史需会员"},
            {"name": "Cboe Put/Call 比率", "reason": "历史档案需逐日抓取，CDN 对自动化访问返回 403"},
            {"name": "NAAIM 基金经理持仓指数", "reason": "官网图表由 JS 渲染，无表格或公开 API；历史序列仅对会员开放"},
            {"name": "ISM 制造业 / 服务业 PMI", "reason": "ISM 自 2016 年起不再授权 FRED 转载；用纽约联储和费城联储制造业调查代替"},
            {"name": "标普 CoreLogic 房价指数", "reason": "版权归标普；用公开的 FHFA 房价指数代替"},
            {"name": "ICE BofA 信用利差完整历史", "reason": "FRED 仅对免费用户开放近 3 年，故信用类指标分位窗口为 3 年"},
        ],
        "counts": {"indicators": len(catalog), "universe": (src.breadth() or {}).get("n", 0)},
    }
    for sid, obj in series_out.items():
        save_json(os.path.join(SITE_DATA, "series", f"{sid}.json"), obj)

    # JS wrappers so the site also works when opened directly from disk (file://)
    save_json(os.path.join(SITE_DATA, "catalog.json"), cat_obj)
    web_data.write("catalog")
    for sid, obj in series_out.items():
        with open(os.path.join(SITE_DATA, "series", f"{sid}.js"), "w", encoding="utf-8") as f:
            f.write(f'window.DIPGOD_SERIES=window.DIPGOD_SERIES||{{}};'
                    f'window.DIPGOD_SERIES["{sid}"]=')
            json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))
            f.write(";")

    print(f"catalog: {len(catalog)} indicators, series files: {len(series_out)}")
    if missing:
        print("missing:", missing)


if __name__ == "__main__":
    main()
