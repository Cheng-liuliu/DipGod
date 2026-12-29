"""Indicator catalogue: definitions + calculations.

Every indicator is derived only from free public data downloaded by fetch.py.
Each record carries source attribution, an interpretation note, and a
direction flag used for colour-coding and for the composite score.
"""
from __future__ import annotations

import math

import xls
from common import (add_days, align_asof, asof, diff_series, pct_change, ratio_series,
                    rolling_apply, rolling_stat, sma, stdev, yoy)

CATS = [
    ("trend", "趋势与动量", "价格结构、均线、动量与回撤"),
    ("vol", "波动率与尾部风险", "期权隐含波动率与风险溢价"),
    ("breadth", "市场宽度", "上涨是否由多数股票参与"),
    ("sentiment", "情绪与仓位", "期货持仓与风险偏好轮动"),
    ("rates", "利率与收益率曲线", "政策利率、长端利率与期限结构"),
    ("inflation", "通胀", "物价、工资与通胀预期"),
    ("growth", "就业与增长", "劳动力市场与实体经济活动"),
    ("liquidity", "流动性与金融条件", "美联储资产负债表、货币与金融压力"),
    ("credit", "信用与风险偏好", "信用利差与跨资产风险偏好"),
]

FRED_URL = "https://fred.stlouisfed.org/series/{sid}"
CBOE_URL = "https://www.cboe.com/tradable-products/vix/vix-historical-data"
YF_URL = "https://finance.yahoo.com/quote/{sym}"
SHILLER_URL = "https://shillerdata.com/"
FINRA_URL = "https://www.finra.org/rules-guidance/key-topics/margin-accounts/margin-statistics"
CFTC_URL = "https://www.cftc.gov/MarketReports/CommitmentsofTraders/index.htm"


# ------------------------------------------------------------------ helpers
def rsi(points, n=14):
    out, gains, losses = [], [], []
    prev = None
    for d, v in points:
        if prev is not None:
            ch = v - prev
            gains.append(max(ch, 0.0))
            losses.append(max(-ch, 0.0))
            if len(gains) > n:
                gains.pop(0)
                losses.pop(0)
            if len(gains) == n:
                ag, al = sum(gains) / n, sum(losses) / n
                out.append([d, 100 - 100 / (1 + (ag / al if al else 999))])
        prev = v
    return out


def drawdown(points):
    peak, out = None, []
    for d, v in points:
        peak = v if peak is None or v > peak else peak
        out.append([d, (v / peak - 1) * 100])
    return out


def realized_vol(points, n=20):
    rets, out, prev = [], [], None
    for d, v in points:
        if prev:
            rets.append(math.log(v / prev))
            if len(rets) > n:
                rets.pop(0)
            if len(rets) == n:
                out.append([d, stdev(rets) * math.sqrt(252) * 100])
        prev = v
    return out


def rolling_high_low_pos(points, n=252):
    out, vals = [], []
    for d, v in points:
        vals.append(v)
        if len(vals) > n:
            vals.pop(0)
        if len(vals) == n:
            lo, hi = min(vals), max(vals)
            out.append([d, (v - lo) / (hi - lo) * 100 if hi > lo else 50.0])
    return out


def ma_dev(points, n=200):
    vals = [v for _, v in points]
    m = sma(vals, n)
    return [[d, (v / m[i] - 1) * 100] for i, (d, v) in enumerate(points)
            if m[i] is not None]


def ma_spread(points, fast=50, slow=200):
    vals = [v for _, v in points]
    a, b = sma(vals, fast), sma(vals, slow)
    return [[d, (a[i] / b[i] - 1) * 100] for i, (d, _) in enumerate(points)
            if a[i] is not None and b[i] is not None]


def normalize_ratio(points, base=100.0):
    if not points:
        return []
    b = points[0][1]
    return [[d, v / b * base] for d, v in points]


def streak_negative(points):
    """Consecutive observations below zero (e.g. inverted curve duration)."""
    run, out = 0, []
    for d, v in points:
        run = run + 1 if v < 0 else 0
        out.append([d, float(run)])
    return out


def weekly(points, weekday=2, last=False):
    """Keep the first observation of each ISO week, or the last one."""
    out, seen = [], set()
    for d, v in reversed(points) if last else points:
        y, w, _ = __import__("datetime").date.fromisoformat(d).isocalendar()
        key = (y, w)
        if key not in seen:
            seen.add(key)
            out.append([d, v])
    if last:
        out.reverse()
    return out


def monthly(points):
    """Keep the last observation of each calendar month (month-end grid)."""
    out, seen = [], set()
    for d, v in reversed(points):
        k = d[:7]
        if k not in seen:
            seen.add(k)
            out.append([d, v])
    out.reverse()
    return out


# ------------------------------------------------------------------ catalogue
def build(src):
    """Return list of indicator dicts."""
    out = []

    def add(id, name, cat, series, unit, dec, freq, source, src_id, desc, read,
            direction=0, chg="pct", lag=0, url=None):
        if not series or len(series) < 5:
            return
        out.append(dict(id=id, name=name, cat=cat, series=series, unit=unit, dec=dec,
                        freq=freq, source=source, src_id=src_id, desc=desc, read=read,
                        dir=direction, chg=chg, lag=lag,
                        url=url or FRED_URL.format(sid=src_id)))

    g = src.fred
    spx = src.cboe("SPX")
    ndx = src.yahoo("^NDX")
    rut = src.yahoo("^RUT")
    dji = src.yahoo("^DJI")
    nya = src.yahoo("^NYA")
    spy = src.yahoo("SPY")
    iwm = src.yahoo("IWM")
    rsp = src.yahoo("RSP")
    hyg = src.yahoo("HYG")
    tlt = src.yahoo("TLT")
    xly = src.yahoo("XLY")
    xlp = src.yahoo("XLP")

    # ---------------- trend
    add("spx", "标普500指数", "trend", spx, "点", 0, "日", "Cboe", "SPX",
        "美国大盘股基准指数，覆盖约 500 家大型上市公司，按市值加权。",
        "长期上升趋势代表风险资产环境健康；跌破 200 日均线通常意味着中期趋势转弱。",
        1, "pct", 0, CBOE_URL)
    add("ndx", "纳斯达克100指数", "trend", ndx, "点", 0, "日", "Yahoo Finance", "^NDX",
        "纳斯达克市值最大的 100 家非金融公司，科技权重极高。",
        "科技与成长股的风险偏好温度计；相对标普走强时，市场更愿意承担久期风险。",
        1, "pct", 0, YF_URL.format(sym="%5ENDX"))
    add("rut", "罗素2000指数", "trend", rut, "点", 0, "日", "Yahoo Finance", "^RUT",
        "美国小盘股基准，对国内经济与信贷条件更敏感。",
        "小盘股相对走弱往往先于信用环境收紧出现。",
        1, "pct", 0, YF_URL.format(sym="%5ERUT"))
    add("dji", "道琼斯工业指数", "trend", dji, "点", 0, "日", "Yahoo Finance", "^DJI",
        "30 家大型蓝筹公司，价格加权指数。",
        "传统行业与防御性权重的代表，与纳指形成风格对照。",
        1, "pct", 0, YF_URL.format(sym="%5EDJI"))
    add("nya", "纽交所综合指数", "trend", nya, "点", 0, "日", "Yahoo Finance", "^NYA",
        "在纽交所上市的全部普通股，覆盖面远宽于标普 500。",
        "比标普更能反映「普通股票」的整体表现，适合观察宽度是否扩散。",
        1, "pct", 0, YF_URL.format(sym="%5ENYA"))
    add("spx_ma200_dev", "标普500 相对 200 日均线", "trend", ma_dev(spx, 200), "%", 2, "日",
        "Cboe", "SPX", "收盘价相对 200 日移动平均线的偏离幅度。",
        "> +5% 为强势扩张区，< -5% 为趋势破坏区；极端偏离（>10%）后常出现均值回归。",
        1, "abs", 0, CBOE_URL)
    add("spx_ma50_200", "50/200 日均线差", "trend", ma_spread(spx, 50, 200), "%", 2, "日",
        "Cboe", "SPX", "50 日均线相对 200 日均线的位置差，即「金叉/死叉」的连续读数。",
        "由负转正为金叉（趋势转多），由正转负为死叉；差值越大趋势越陡。",
        1, "abs", 0, CBOE_URL)
    add("spx_mom_12m", "标普500 12 个月动量", "trend", pct_change(spx, 365), "%", 2, "日",
        "Cboe", "SPX", "当前点位相对一年前的涨跌幅。",
        "经典趋势过滤器：为正时长期做多胜率显著更高；转负通常伴随衰退或熊市。",
        1, "abs", 0, CBOE_URL)
    add("spx_dd", "标普500 距历史高点回撤", "trend", drawdown(spx), "%", 2, "日",
        "Cboe", "SPX", "当前点位相对历史最高收盘价的跌幅。",
        "0 表示处于历史新高；-10% 为技术性回调，-20% 为技术性熊市。",
        -1, "abs", 0, CBOE_URL)
    add("spx_rsi", "标普500 RSI(14)", "trend", rsi(spx, 14), "", 1, "日",
        "Cboe", "SPX", "14 日相对强弱指标，衡量近期涨跌动能的比值。",
        "> 70 超买、< 30 超卖；在强趋势中 RSI 可长期钝化，需结合均线判断。",
        0, "abs", 0, CBOE_URL)
    add("spx_range", "标普500 52 周区间位置", "trend", rolling_high_low_pos(spx, 252), "%", 1,
        "日", "Cboe", "SPX", "当前价在近 252 个交易日最高与最低价之间的百分位。",
        "接近 100 表示处于一年高位（强势但可能拥挤），接近 0 表示处于一年低位。",
        1, "abs", 0, CBOE_URL)
    add("ndx_spx", "纳指100 / 标普500 相对强弱", "trend",
        normalize_ratio(ratio_series(ndx, spx)), "指数", 1, "日", "Yahoo Finance", "^NDX/^GSPC",
        "纳斯达克 100 与标普 500 的比值，起点归一为 100。",
        "上行代表成长股跑赢、风险偏好上升；下行代表资金转向价值与防御。",
        1, "pct", 0, YF_URL.format(sym="%5ENDX"))
    add("rut_spy", "小盘 / 大盘 相对强弱", "trend",
        normalize_ratio(ratio_series(iwm, spy)), "指数", 1, "日", "Yahoo Finance", "IWM/SPY",
        "罗素 2000 ETF 与标普 500 ETF 的比值，起点归一为 100。",
        "小盘跑赢通常出现在流动性宽松、信用利差收窄阶段；持续走弱是风险信号。",
        1, "pct", 0, YF_URL.format(sym="IWM"))
    add("rv20", "标普500 20 日已实现波动率", "trend", realized_vol(spx, 20), "%", 1, "日",
        "Cboe", "SPX", "近 20 个交易日对数收益率标准差年化后的实际波动幅度。",
        "与 VIX 对比可判断期权定价是否偏贵；> 30 属于高波动环境。",
        -1, "abs", 0, CBOE_URL)

    # ---------------- volatility
    vix = src.cboe("VIX")
    vix3m = src.cboe("VIX3M")
    vvix = src.cboe("VVIX")
    skew = src.cboe("SKEW")
    vix9d = src.cboe("VIX9D")
    vix1d = src.cboe("VIX1D")
    add("vix", "VIX 恐慌指数", "vol", vix, "", 2, "日", "Cboe", "VIX",
        "标普 500 期权隐含的未来 30 天年化波动率，由一篮子虚值期权价格反推。",
        "< 15 市场自满、15–20 常态、> 25 紧张、> 35 恐慌；极端高点常对应阶段性底部。",
        -1, "abs", 0, CBOE_URL)
    add("vix_pctl", "VIX 5 年历史百分位", "vol", rolling_stat(vix, 5, "pct"), "%", 0, "日",
        "Cboe", "VIX", "当前 VIX 在过去 5 年分布中所处的百分位。",
        "> 80 表示波动率处于历史高位（恐慌），< 20 表示极度平静，两者都需警惕反转。",
        -1, "abs", 0, CBOE_URL)
    add("vix_term", "VIX 期限结构（VIX/VIX3M）", "vol", ratio_series(vix, vix3m), "倍", 3, "日",
        "Cboe", "VIX/VIX3M", "近月波动率与三个月波动率的比值。",
        "< 1 为正向期限结构（平静），> 1 为倒挂（近端恐慌），历史上倒挂常出现在急跌中。",
        -1, "abs", 0, CBOE_URL)
    add("vvix", "VVIX 波动率的波动率", "vol", vvix, "", 1, "日", "Cboe", "VVIX",
        "VIX 期权的隐含波动率，衡量市场对波动率本身的不确定性。",
        "> 120 说明市场对尾部风险的定价在上升，即使 VIX 还没起来。",
        -1, "abs", 0, CBOE_URL)
    add("skew", "SKEW 尾部风险指数", "vol", skew, "", 1, "日", "Cboe", "SKEW",
        "标普 500 虚值看跌与虚值看涨期权隐含波动率之差，衡量偏斜程度。",
        "> 135 表示市场为下行保护支付更高溢价，尾部担忧升温。",
        -1, "abs", 0, CBOE_URL)
    add("vix9d", "VIX9D 9 天波动率", "vol", vix9d, "", 2, "日", "Cboe", "VIX9D",
        "期限最短的官方波动率指数之一，对短期事件（数据、会议）最敏感。",
        "VIX9D 高于 VIX 说明冲击集中在眼前，通常几天内消化。",
        -1, "abs", 0, CBOE_URL)
    add("vix1d", "VIX1D 单日波动率", "vol", vix1d, "", 2, "日", "Cboe", "VIX1D",
        "标普 500 未来一个交易日的隐含波动率。",
        "用于观察事件日的定价，例如 CPI 公布或美联储决议当天。",
        -1, "abs", 0, CBOE_URL)
    add("vol_premium", "波动率风险溢价（VIX − 20 日已实现）", "vol",
        diff_series(vix, realized_vol(spx, 20)), "", 2, "日", "Cboe", "VIX/SPX",
        "隐含波动率减去同期已实现波动率。",
        "持续为正说明卖方策略有利可图；转负通常出现在急跌初期，隐含波动率来不及反应。",
        -1, "abs", 0, CBOE_URL)

    add("move", "MOVE 债券波动率", "vol", src.yahoo("^MOVE"), "点", 1, "日", "Yahoo Finance",
        "^MOVE", "ICE BofA MOVE 指数：由美国国债期权价格反推的债市隐含波动率。",
        "> 120 说明债市剧烈波动，通常伴随股债相关性上升；可以理解为「债券版 VIX」。",
        -1, "abs", 0, YF_URL.format(sym="%5EMOVE"))

    # ---------------- breadth
    br = src.breadth()
    if br:
        add("breadth_200", "成分股高于 200 日均线比例", "breadth", br.get("pct200"), "%", 1, "日",
            "Yahoo Finance", "S&P 500 constituents",
            "标普 500 成分股中收盘价高于 200 日均线的比例。",
            "> 60% 宽度健康，< 40% 说明多数股票已在走弱，指数上涨可能只靠权重股。",
            1, "abs", 0, "https://en.wikipedia.org/wiki/List_of_S%26P_500_companies")
        add("breadth_50", "成分股高于 50 日均线比例", "breadth", br.get("pct50"), "%", 1, "日",
            "Yahoo Finance", "S&P 500 constituents",
            "成分股中收盘价高于 50 日均线的比例，对短期趋势更敏感。",
            "短期超卖时该指标会快速跌到 10% 以下，往往对应反弹窗口。",
            1, "abs", 0, "https://en.wikipedia.org/wiki/List_of_S%26P_500_companies")
        add("ad_net", "涨跌家数净差（10 日均）", "breadth", br.get("net_adv"), "家", 0, "日",
            "Yahoo Finance", "S&P 500 constituents",
            "每日上涨家数减下跌家数，取 10 日移动平均。",
            "持续为负说明下跌是普遍现象；指数新高但净差走低是典型顶背离。",
            1, "abs", 0, "https://en.wikipedia.org/wiki/List_of_S%26P_500_companies")
        add("nh_nl", "52 周新高 − 新低", "breadth", br.get("nh_nl"), "家", 0, "日",
            "Yahoo Finance", "S&P 500 constituents",
            "创 52 周新高与创新低的股票数量之差。",
            "健康牛市应长期为正；新低数量骤增是宽度恶化的早期信号。",
            1, "abs", 0, "https://en.wikipedia.org/wiki/List_of_S%26P_500_companies")
        add("ad_line", "腾落线（累计涨跌家数）", "breadth", br.get("ad_line"), "家", 0, "日",
            "Yahoo Finance", "S&P 500 constituents",
            "每日净涨跌家数的累计值，起点归一为 1000。",
            "与指数同向创新高确认趋势；指数新高而腾落线不创新高，说明参与度在收缩。",
            1, "pct", 0, "https://en.wikipedia.org/wiki/List_of_S%26P_500_companies")
    add("rsp_spy", "等权 / 市值权 标普500", "breadth", normalize_ratio(ratio_series(rsp, spy)),
        "指数", 1, "日", "Yahoo Finance", "RSP/SPY",
        "等权标普 500 ETF 与市值加权 ETF 的比值，起点归一为 100。",
        "上行代表普涨行情，下行代表少数大权重股拉动指数，宽度在恶化。",
        1, "pct", 0, YF_URL.format(sym="RSP"))

    # ---------------- sentiment / positioning
    es = src.cot("ES")
    nq = src.cot("NQ")
    vx = src.cot("VIX")
    zn = src.cot("ZN")
    if es:
        add("cot_es_net", "E-mini 标普500 投机净持仓", "sentiment", es["net"], "张", 0, "周",
            "CFTC", "13874A",
            "CFTC COT 报告中非商业（投机）多头减空头的净持仓，每周二数据、周五发布。",
            "净持仓持续攀升说明投机资金看多；极端高位往往对应拥挤交易与回调风险。",
            1, "abs", 3, CFTC_URL)
        add("cot_es_z", "标普500 净持仓 52 周 Z-score", "sentiment", es["z52"], "", 2, "周",
            "CFTC", "13874A",
            "净持仓相对过去 52 周均值标准差的偏离程度。",
            "> +2 为历史极端多头（拥挤），< -2 为极端空头（潜在反转买点）。",
            0, "abs", 3, CFTC_URL)
    if nq:
        add("cot_nq_net", "纳指100 投机净持仓", "sentiment", nq["net"], "张", 0, "周",
            "CFTC", "20974+",
            "纳斯达克 100 期货非商业净持仓。",
            "科技股仓位的拥挤度指标，与纳指走势背离时需警惕。",
            1, "abs", 3, CFTC_URL)
    if vx:
        add("cot_vix_net", "VIX 期货投机净持仓", "sentiment", vx["net"], "张", 0, "周",
            "CFTC", "1170E1",
            "VIX 期货非商业净持仓，正值为净多（押注波动率上升）。",
            "极端净空通常出现在市场极度自满时，是尾部风险的逆向指标。",
            -1, "abs", 3, CFTC_URL)
    if zn:
        add("cot_zn_net", "10 年期美债投机净持仓", "sentiment", zn["net"], "张", 0, "周",
            "CFTC", "043602",
            "10 年期国债期货非商业净持仓，正值为净多（押注利率下行）。",
            "反映机构对久期风险的偏好，极端值常与利率拐点同时出现。",
            0, "abs", 3, CFTC_URL)
    add("hyg_tlt", "高收益债 / 长债 相对强弱", "sentiment",
        normalize_ratio(ratio_series(hyg, tlt)), "指数", 1, "日", "Yahoo Finance", "HYG/TLT",
        "高收益债 ETF 与 20 年期以上国债 ETF 的比值，起点归一为 100。",
        "上行代表资金追逐信用风险（risk-on），下行代表避险（risk-off）。",
        1, "pct", 0, YF_URL.format(sym="HYG"))
    add("xly_xlp", "可选消费 / 必需消费", "sentiment", normalize_ratio(ratio_series(xly, xlp)),
        "指数", 1, "日", "Yahoo Finance", "XLY/XLP",
        "可选消费与必需消费板块 ETF 的比值，起点归一为 100。",
        "经典周期/防御轮动指标，上行说明家庭消费预期改善。",
        1, "pct", 0, YF_URL.format(sym="XLY"))

    add("margin_debt", "融资余额", "sentiment", src.book("margin.xlsx", xls.margin_debt), "十亿美元", 0, "月",
        "FINRA", "MARGIN", "投资者用股票作抵押向券商借的钱。",
        "随股市上涨而增加；从高位快速下降往往伴随大跌。", 0, "pct", 20, FINRA_URL)

    # ---------------- rates
    add("dgs10", "10 年期美债收益率", "rates", g("DGS10"), "%", 2, "日", "FRED", "DGS10",
        "美国 10 年期国债的市场收益率，全球资产定价的锚。",
        "快速上行压制估值（尤其成长股）；4% 上下常被视为心理关口。",
        -1, "abs", 0)
    add("dgs2", "2 年期美债收益率", "rates", g("DGS2"), "%", 2, "日", "FRED", "DGS2",
        "2 年期国债收益率，最贴近市场对美联储政策路径的定价。",
        "与联邦基金利率的差值反映市场预期的降息/加息幅度。",
        -1, "abs", 0)
    add("dgs3mo", "3 个月美债收益率", "rates", g("DGS3MO"), "%", 2, "日", "FRED", "DGS3MO",
        "3 个月期国库券收益率，几乎锚定当前政策利率。",
        "与 10 年期利差是纽约联储的衰退概率模型输入之一。",
        -1, "abs", 0)
    add("dgs30", "30 年期美债收益率", "rates", g("DGS30"), "%", 2, "日", "FRED", "DGS30",
        "30 年期国债收益率，反映长期增长、通胀与财政风险溢价。",
        "快速上行常与财政赤字担忧、期限溢价回升相关。",
        -1, "abs", 0)
    add("t10y2y", "10Y − 2Y 期限利差", "rates", g("T10Y2Y"), "%", 2, "日", "FRED", "T10Y2Y",
        "10 年期与 2 年期国债收益率之差。",
        "倒挂（< 0）是经典衰退前兆，但衰退通常在重新转正之后才真正开始。",
        1, "abs", 0)
    add("t10y3m", "10Y − 3M 期限利差", "rates", g("T10Y3M"), "%", 2, "日", "FRED", "T10Y3M",
        "10 年期与 3 个月国库券收益率之差。",
        "比 10Y-2Y 更贴近政策利率，倒挂后 6–18 个月内出现衰退的历史概率较高。",
        1, "abs", 0)
    add("real10", "10 年期实际收益率", "rates", g("DFII10"), "%", 2, "日", "FRED", "DFII10",
        "TIPS 隐含的 10 年期实际利率，剔除通胀预期后的真实资金成本。",
        "实际利率快速上行对黄金、成长股与高估值资产压力最大。",
        -1, "abs", 0)
    add("be10", "10 年通胀预期（盈亏平衡）", "rates", g("T10YIE"), "%", 2, "日", "FRED", "T10YIE",
        "名义国债与 TIPS 收益率之差，即市场定价的 10 年通胀预期。",
        "> 2.5% 说明通胀预期脱锚风险上升；快速回落则反映需求担忧。",
        -1, "abs", 0)
    add("be5", "5 年通胀预期", "rates", g("T5YIE"), "%", 2, "日", "FRED", "T5YIE",
        "5 年期盈亏平衡通胀率。",
        "对能源价格与短期供需更敏感，波动大于 10 年版本。",
        -1, "abs", 0)
    add("mortgage30", "30 年固定房贷利率", "rates", g("MORTGAGE30US"), "%", 2, "周", "FRED",
        "MORTGAGE30US", "美国 30 年期固定利率房贷的平均合同利率。",
        "直接影响购房负担能力，是房地产周期的领先变量。",
        -1, "abs", 0)
    add("fedfunds", "联邦基金有效利率", "rates", g("FEDFUNDS"), "%", 2, "月", "FRED", "FEDFUNDS",
        "银行间隔夜拆借的实际成交利率，政策利率的运行结果。",
        "与 2 年期利差反映市场对政策路径的预期差。",
        -1, "abs", 0)
    add("curve_inv", "收益率曲线倒挂持续天数", "rates", streak_negative(g("T10Y2Y")), "天", 0,
        "日", "FRED", "T10Y2Y", "10Y-2Y 利差连续为负的交易日数量。",
        "倒挂持续时间越长，历史上后续衰退的深度往往越大；归零代表曲线修复。",
        0, "abs", 0)

    add("term_premium", "10 年期期限溢价", "rates", g("THREEFYTP10"), "%", 2, "日", "FRED",
        "THREEFYTP10",
        "10 年期国债收益率中无法由未来短端利率预期解释的部分，即投资者要求的期限补偿（Kim-Wright 模型）。",
        "期限溢价上行意味着长端利率在为财政与通胀风险定价，对估值的杀伤力大于单纯的政策利率上行。",
        -1, "abs", 3)

    add("sofr", "SOFR 担保隔夜融资利率", "rates", g("SOFR"), "%", 2, "日", "FRED", "SOFR",
        "以美债作抵押的隔夜借款利率，取代了 LIBOR。",
        "平时贴近联邦基金利率，突然跳高说明短期资金紧张。", -1, "abs", 1)

    # ---------------- inflation
    add("cpi_yoy", "CPI 同比", "inflation", yoy(g("CPIAUCSL")), "%", 2, "月", "FRED", "CPIAUCSL",
        "消费者物价指数（全部项目）的同比增速，经季节调整。",
        "美联储目标为 2%；> 4% 通常迫使政策保持紧缩。",
        -1, "abs", 15)
    add("core_cpi_yoy", "核心 CPI 同比", "inflation", yoy(g("CPILFESL")), "%", 2, "月", "FRED",
        "CPILFESL", "剔除食品与能源的 CPI 同比，更能反映通胀趋势。",
        "核心通胀黏性决定紧缩持续时间，是美联储最关注的指标之一。",
        -1, "abs", 15)
    add("pce_yoy", "PCE 物价同比", "inflation", yoy(g("PCEPI")), "%", 2, "月", "FRED", "PCEPI",
        "个人消费支出价格指数同比，美联储官方 2% 目标的基准指标。",
        "与 CPI 的差值反映消费篮子结构差异，通常 PCE 略低。",
        -1, "abs", 30)
    add("core_pce_yoy", "核心 PCE 同比", "inflation", yoy(g("PCEPILFE")), "%", 2, "月", "FRED",
        "PCEPILFE", "剔除食品与能源的 PCE 同比，美联储最看重的通胀指标。",
        "回到 2% 附近是政策转向宽松的前提条件。",
        -1, "abs", 30)
    add("ppi_yoy", "PPI 同比", "inflation", yoy(g("PPIACO")), "%", 2, "月", "FRED", "PPIACO",
        "生产者价格指数（全部商品）同比。",
        "领先于 CPI 约 1–2 个季度，上游价格压力向终端传导的先行指标。",
        -1, "abs", 15)
    add("wage_yoy", "平均时薪同比", "inflation", yoy(g("CES0500000003")), "%", 2, "月", "FRED",
        "CES0500000003", "私营部门生产与非管理人员平均时薪同比。",
        "> 4% 说明工资-物价螺旋压力仍在，是服务通胀的核心来源。",
        -1, "abs", 10)
    add("sticky_yoy", "粘性 CPI 同比", "inflation", g("CORESTICKM159SFRBATL"), "%", 2, "月",
        "FRED", "CORESTICKM159SFRBATL",
        "亚特兰大联储计算的粘性价格 CPI 同比，只包含调整缓慢的分项。",
        "比 headline CPI 更能反映通胀的持久性，回落通常更慢。",
        -1, "abs", 20)
    add("median_cpi_yoy", "中位 CPI 同比", "inflation", g("MEDCPIM158SFRBCLE"), "%", 2, "月",
        "FRED", "MEDCPIM158SFRBCLE",
        "克利夫兰联储计算的中位 CPI 同比，剔除极端分项。",
        "衡量通胀的「广度」，比均值更稳健。",
        -1, "abs", 20)
    add("t5yifr", "5年5年远期通胀预期", "inflation", g("T5YIFR"), "%", 2, "日", "FRED", "T5YIFR",
        "市场对未来 5 年之后 5 年的通胀预期，被视为通胀预期的锚。",
        "持续偏离 2% 说明市场对美联储的信誉产生怀疑。",
        -1, "abs", 0)

    add("mich_exp", "密歇根 1 年通胀预期", "inflation", g("MICH"), "%", 1, "月", "FRED", "MICH",
        "密歇根大学调查的消费者对未来 1 年通胀的预期。",
        "与 5–10 年预期对比可判断通胀预期是否脱锚；短端飙升更常见于能源冲击。",
        -1, "abs", 10)

    add("food_cpi_yoy", "食品 CPI 同比", "inflation", yoy(g("CPIUFDSL")), "%", 2, "月", "FRED", "CPIUFDSL",
        "食品价格同比，包括超市和餐馆。", "消费者感受最深的通胀，受天气、能源和人工影响。", -1, "abs", 15)
    add("gas_price", "美国汽油价格", "inflation", g("GASREGW"), "美元", 2, "周", "FRED", "GASREGW",
        "全美普通汽油每加仑均价，每周公布。", "上涨会挤压其他消费，并很快推高 CPI。", -1, "pct", 1)

    # ---------------- growth
    _payems = g("PAYEMS")
    _chg = [[_payems[i][0], _payems[i][1] - _payems[i - 1][1]] for i in range(1, len(_payems))]
    add("nfp_chg", "非农新增就业（3 个月均值）", "growth",
        rolling_apply(_chg, 3, lambda w: sum(w) / len(w)), "千人", 0, "月", "FRED", "PAYEMS",
        "非农就业人数的月度变化，取 3 个月移动平均，单位为千人。",
        "> 150k 视为劳动力市场健康，< 50k 接近停滞；连续负值通常意味着衰退已经开始。",
        1, "abs", 5)
    add("unrate", "失业率", "growth", g("UNRATE"), "%", 1, "月", "FRED", "UNRATE",
        "美国 civilian 劳动力中的失业比例。",
        "从周期低点上行 0.5pp 即触发 Sahm 规则，是衰退的经典确认信号。",
        -1, "abs", 5)
    add("payems_yoy", "非农就业同比", "growth", yoy(g("PAYEMS")), "%", 2, "月", "FRED", "PAYEMS",
        "非农就业人数的同比增速。",
        "低于 0 表示就业在收缩，通常伴随衰退；1% 附近为「不冷不热」区间。",
        1, "abs", 5)
    add("icsa", "初请失业金人数（4 周均值）", "growth",
        rolling_apply(g("ICSA"), 4, lambda w: sum(w) / len(w)), "人", 0, "周",
        "FRED", "ICSA", "首次申请失业救济人数的 4 周移动平均，单位为人数。",
        "低点持续抬升是劳动力市场转弱的第一个高频信号。",
        -1, "abs", 5)
    add("ccsa", "持续申领失业金人数", "growth", g("CCSA"), "人", 0, "周", "FRED", "CCSA",
        "连续领取失业救济的人数，反映再就业难度。",
        "比初请更滞后但更稳定，持续上升说明失业正在长期化。",
        -1, "abs", 5)
    add("jolts", "职位空缺数", "growth", g("JTSJOL"), "千人", 0, "月", "FRED", "JTSJOL",
        "非农部门的职位空缺数量（JOLTS 调查）。",
        "空缺/失业人数比值回落说明劳动力市场供需在重新平衡。",
        1, "abs", 40)
    add("civpart", "劳动参与率", "growth", g("CIVPART"), "%", 1, "月", "FRED", "CIVPART",
        "16 岁以上人口中在劳动力市场（就业或积极找工作）的比例。",
        "参与率下降会压低失业率，使就业数据「看起来更好」。",
        1, "abs", 5)
    add("gdp_yoy", "实际 GDP 同比", "growth", yoy(g("GDPC1")), "%", 2, "季", "FRED", "GDPC1",
        "经通胀调整的实际 GDP 同比增速。",
        "连续两个季度负增长是「技术性衰退」的传统定义。",
        1, "abs", 30)
    add("pce_real_yoy", "实际消费支出同比", "growth", yoy(g("PCEC96")), "%", 2, "月", "FRED",
        "PCEC96", "经通胀调整的个人消费支出同比，消费占美国 GDP 约 68%。",
        "消费失速通常先于 GDP 走弱。",
        1, "abs", 30)
    add("rsafs_yoy", "零售销售同比", "growth", yoy(g("RSAFS")), "%", 2, "月", "FRED", "RSAFS",
        "零售与食品服务销售额同比（名义值）。",
        "名义增速需扣掉 CPI 才是真实消费；单月波动大，看 3 个月趋势。",
        1, "abs", 15)
    add("indpro_yoy", "工业生产同比", "growth", yoy(g("INDPRO")), "%", 2, "月", "FRED", "INDPRO",
        "工业产出指数同比，覆盖制造、采矿与公用事业。",
        "制造业是周期最敏感的部门，同比转负常领先于衰退。",
        1, "abs", 15)
    add("capex_orders", "核心资本品订单同比", "growth", yoy(g("NEWORDER")), "%", 2, "月", "FRED",
        "NEWORDER",
        "非国防资本品（不含飞机）新订单同比，即核心资本品订单，衡量企业投资意愿。",
        "领先设备投资与 GDP 约 1–2 个季度；同比转负通常意味着企业在收缩开支。",
        1, "abs", 30)
    add("housing_starts", "新屋开工", "growth", g("HOUST"), "千套", 0, "月", "FRED", "HOUST",
        "美国新屋开工年化数量，单位为千套。",
        "住房是最利率敏感的部门，开工持续下滑往往领先于整体经济走弱。",
        1, "abs", 18)
    add("cfnai", "芝加哥联储全国活动指数", "growth", g("CFNAI"), "", 2, "月", "FRED", "CFNAI",
        "85 个经济指标加权合成的月度活动指数，均值为 0。",
        "< -0.7 表示经济显著低于趋势增速，历史上与衰退高度重合。",
        1, "abs", 25)
    add("recession_prob", "衰退概率模型", "growth", g("RECPROUSM156N"), "%", 1, "月", "FRED",
        "RECPROUSM156N",
        "基于收益率曲线与多项领先指标的平滑衰退概率（Chauvet-Piger 模型）。",
        "> 50% 表示模型认为未来 12 个月陷入衰退的概率过半；对拐点敏感但会滞后。",
        -1, "abs", 30)
    add("sahm", "Sahm 规则衰退指标", "growth", g("SAHMREALTIME"), "%", 2, "月", "FRED",
        "SAHMREALTIME", "失业率 3 个月均值相对过去 12 个月最低值的上升幅度。",
        "≥ 0.5pp 触发衰退信号，历史上从未误报（实时版本）。",
        -1, "abs", 25)
    add("umcsent", "密歇根消费者信心", "growth", g("UMCSENT"), "", 1, "月", "FRED", "UMCSENT",
        "密歇根大学月度消费者信心调查指数。",
        "与零售销售、通胀预期一起看；长期均值约 85，近年在 50–80 区间波动。",
        1, "abs", 20)

    add("gdp_qoq", "实际 GDP 环比年化增速", "growth", g("A191RL1Q225SBEA"), "%", 1, "季", "FRED",
        "A191RL1Q225SBEA", "实际 GDP 的季度环比年化增速，新闻里常说的美国经济增速。",
        "2% 左右是长期趋势；连续两个季度为负常被称为技术性衰退。", 1, "abs", 30)
    add("gdpnow", "GDPNow 当季增速估计", "growth", g("GDPNOW"), "%", 1, "季", "FRED", "GDPNOW",
        "亚特兰大联储对当季实际 GDP 增速的实时估计。",
        "随每项数据公布而更新，越接近季末越可靠。", 1, "abs", 0)
    add("u6rate", "U-6 广义失业率", "growth", g("U6RATE"), "%", 1, "月", "FRED", "U6RATE",
        "失业者加上放弃找工作和想做全职却只能兼职的人。",
        "比普通失业率更早反映就业市场变冷。", -1, "abs", 5)
    add("savings_rate", "个人储蓄率", "growth", g("PSAVERT"), "%", 1, "月", "FRED", "PSAVERT",
        "可支配收入中没有花掉的比例。", "偏低说明消费在透支，骤升说明家庭转向谨慎。", 0, "abs", 28)
    add("durable_yoy", "耐用品订单同比", "growth", yoy(g("DGORDER")), "%", 1, "月", "FRED", "DGORDER",
        "使用三年以上的商品的新订单同比。", "飞机订单让单月数字大幅跳动，要看几个月的方向。", 1, "abs", 26)
    add("capacity_util", "产能利用率", "growth", g("TCU"), "%", 1, "月", "FRED", "TCU",
        "美国工业实际产出占可持续产能的比例。", "80% 以上容易推高物价，持续下滑说明需求不足。", 1, "abs", 16)
    add("empire_mfg", "纽约联储制造业指数", "growth", g("GACDISA066MSFRBNY"), "", 1, "月", "FRED",
        "GACDISA066MSFRBNY", "纽约州制造商调查，回答改善减去回答恶化的比例。",
        "高于 0 为扩张；每月最早公布的工厂数据之一。", 1, "abs", 0)
    add("philly_mfg", "费城联储制造业指数", "growth", g("GACDFSA066MSFRBPHI"), "", 1, "月", "FRED",
        "GACDFSA066MSFRBPHI", "费城联储辖区制造商调查，1968 年至今。",
        "高于 0 为扩张；低于 -20 多出现在衰退期。", 1, "abs", 0)
    add("building_permits", "营建许可", "growth", g("PERMIT"), "千套", 0, "月", "FRED", "PERMIT",
        "获批新建住宅的年化套数。", "先有许可才有开工，比新屋开工更早。", 1, "abs", 18)
    add("new_home_sales", "新屋销售", "growth", g("HSN1F"), "千套", 0, "月", "FRED", "HSN1F",
        "新建独栋住宅的年化签约量。", "签约时就计入，对房贷利率的反应很快。", 1, "abs", 25)
    add("home_price_yoy", "美国房价同比", "growth", yoy(g("HPIPONM226S")), "%", 1, "月", "FRED",
        "HPIPONM226S", "FHFA 房价指数同比，比较同一套房子的前后成交价。",
        "房价影响家庭财富和消费，变化慢但趋势长。", 1, "abs", 56)
    add("corp_profits_yoy", "企业税后利润同比", "growth", yoy(g("CP")), "%", 1, "季", "FRED", "CP",
        "全美企业税后利润同比。", "利润决定股价的长期方向，转负常与衰退同时出现。", 1, "abs", 60)

    # ---------------- liquidity
    walcl = g("WALCL")
    tga = g("WTREGEN")
    rrp = g("RRPONTSYD")
    add("walcl", "美联储总资产", "liquidity",
        [[d, v / 1000] for d, v in walcl], "十亿美元", 0, "周", "FRED", "WALCL",
        "美联储资产负债表总规模，单位为十亿美元。",
        "扩张（QE）提供流动性，收缩（QT）抽走流动性；周度数据，周四发布。",
        1, "pct", 2)
    add("wresbal", "银行准备金余额", "liquidity",
        [[d, v / 1000] for d, v in g("WRESBAL")], "十亿美元", 0, "周", "FRED", "WRESBAL",
        "存款机构在美联储的准备金余额。",
        "准备金接近「充足」下限时，回购利率波动会明显放大。",
        1, "pct", 2)
    add("rrp", "隔夜逆回购（ON RRP）", "liquidity", rrp, "十亿美元", 0, "日", "FRED",
        "RRPONTSYD", "货币基金存放在美联储的隔夜资金规模。",
        "余额耗尽意味着过剩流动性被吸收完毕，之后准备金开始承压。",
        1, "pct", 0)
    add("tga", "财政部一般账户（TGA）", "liquidity",
        [[d, v / 1000] for d, v in tga], "十亿美元", 0, "周", "FRED", "WTREGEN",
        "美国财政部在美联储的现金账户余额。",
        "TGA 上升抽走银行体系流动性，下降则释放流动性。",
        -1, "pct", 2)
    if walcl and tga and rrp:
        base = weekly(walcl)
        net = []
        for d, v in base:
            a = asof(tga, d)
            b = asof(rrp, d)
            if a and b:
                net.append([d, v / 1000 - a[1] / 1000 - b[1]])
        add("netliq", "美联储净流动性", "liquidity", net, "十亿美元", 0, "周", "FRED",
            "WALCL−WTREGEN−RRPONTSYD",
            "美联储总资产减去财政部现金账户与隔夜逆回购后的余额，市场常用的流动性代理。",
            "与风险资产同向性较强；13 周变化率比绝对水平更有指示意义。",
            1, "pct", 2)
        add("netliq_chg", "净流动性 13 周变化", "liquidity",
            [[d, v - (asof(net, add_days(d, -91)) or [0, v])[1]] for d, v in net],
            "十亿美元", 0, "周", "FRED", "WALCL−WTREGEN−RRPONTSYD",
            "净流动性相对 13 周前的变化量。",
            "持续为正说明流动性在注入，为风险资产提供顺风；持续为负则相反。",
            1, "abs", 2)
    add("m2_yoy", "M2 货币供应同比", "liquidity", yoy(g("M2SL")), "%", 2, "月", "FRED", "M2SL",
        "广义货币 M2 的同比增速。",
        "长期高于名义 GDP 增速通常伴随资产价格上涨；负增长极为罕见。",
        1, "abs", 30)
    add("nfci", "芝加哥联储金融条件指数", "liquidity", g("NFCI"), "", 2, "周", "FRED", "NFCI",
        "105 个金融指标合成的金融条件指数，0 为历史均值，正值为收紧。",
        "> 0 说明金融条件比平均更紧；快速上行往往伴随风险资产下跌。",
        -1, "abs", 5)
    add("stlfsi", "圣路易斯联储金融压力指数", "liquidity", g("STLFSI4"), "", 2, "周", "FRED",
        "STLFSI4", "18 个金融压力指标的主成分，0 为正常水平。",
        "> 1 表示压力显著，> 3 通常只在危机期间出现。",
        -1, "abs", 5)
    add("dxy", "美元广义贸易加权指数", "liquidity", g("DTWEXBGS"), "", 2, "日", "FRED",
        "DTWEXBGS", "美元对主要贸易伙伴货币的广义贸易加权汇率指数。",
        "美元走强收紧全球金融条件，对新兴市场与大宗商品形成压力。",
        -1, "pct", 0)

    # ---------------- credit
    add("hy_oas", "美国高收益债 OAS", "credit", g("BAMLH0A0HYM2"), "%", 2, "日", "FRED",
        "BAMLH0A0HYM2", "高收益企业债相对国债的期权调整利差。",
        "< 350bp 风险偏好强，> 600bp 信用压力显著，> 800bp 通常伴随衰退定价。",
        -1, "abs", 0)
    add("ig_oas", "投资级企业债 OAS", "credit", g("BAMLC0A0CM"), "%", 2, "日", "FRED",
        "BAMLC0A0CM", "投资级企业债相对国债的期权调整利差。",
        "比高收益更稳定，> 150bp 说明信用市场开始紧张。",
        -1, "abs", 0)
    add("bbb_oas", "BBB 级企业债 OAS", "credit", g("BAMLC0A4CBBB"), "%", 2, "日", "FRED",
        "BAMLC0A4CBBB", "BBB 评级（投资级最低档）企业债的期权调整利差。",
        "BBB 是「堕落天使」的主要来源，其利差走阔往往先于高收益市场。",
        -1, "abs", 0)
    add("hy_ig", "高收益 − 投资级 利差", "credit",
        diff_series(g("BAMLH0A0HYM2"), g("BAMLC0A0CM")), "%", 2, "日", "FRED",
        "BAMLH0A0HYM2−BAMLC0A0CM", "高收益与投资级信用利差之差，衡量信用风险分层程度。",
        "走阔说明市场开始区分强弱主体，风险定价从「总量」转向「结构」。",
        -1, "abs", 0)
    add("cc_delinq", "信用卡违约率", "credit", g("DRCCLACBS"), "%", 2, "季", "FRED", "DRCCLACBS",
        "商业银行信用卡贷款逾期 30 天以上的比率。",
        "消费信贷质量最直接的高频读数，超过 3% 通常意味着家庭现金流吃紧。",
        -1, "abs", 90)
    add("lending_standards", "银行收紧贷款的比例", "credit", g("DRTSCILM"), "%", 1, "季", "FRED", "DRTSCILM",
        "对大中型企业收紧贷款标准的银行占比，减去放松的占比。",
        "高于 20% 说明借钱变难，此后投资和招聘往往放缓。", -1, "abs", 0)
    add("brent", "布伦特原油价格", "credit", g("DCOILBRENTEU"), "美元", 2, "日", "FRED", "DCOILBRENTEU",
        "国际原油基准价。", "与 WTI 的价差反映美国与海外的供需差别。", 0, "pct", 1)
    add("debt_gdp", "联邦政府债务/GDP", "credit", g("GFDEGDQ188S"), "%", 1, "季", "FRED", "GFDEGDQ188S",
        "联邦政府总债务占 GDP 的比例。", "上升意味着更多发债和利息支出，长端利率承压。", 0, "abs", 60)
    _sh = src.book("shiller.xls", xls.shiller) or {"cape": [], "pe": []}
    add("cape", "席勒市盈率（CAPE）", "credit", _sh["cape"], "倍", 1, "月", "Robert Shiller", "CAPE",
        "标普500 价格除以过去 10 年经通胀调整的平均盈利。",
        "长期均值约 17；高于 30 属于历史高位，说明未来十年回报可能偏低，不提示短期涨跌。",
        -1, "abs", 0, SHILLER_URL)
    add("spx_pe", "标普500 市盈率", "credit", _sh["pe"], "倍", 1, "月", "Robert Shiller", "PE",
        "标普500 价格除以过去 12 个月盈利。",
        "高于 25 偏贵；衰退时盈利骤降会让它虚高，2009 年曾超过 100。",
        -1, "abs", 90, SHILLER_URL)
    add("buffett", "巴菲特指标（市值/GDP）", "credit",
        ratio_series(g("NCBEILQ027S"), g("GDP"), 0.1), "%", 0, "季", "FRED", "NCBEILQ027S/GDP",
        "非金融企业市值（美联储 Z.1 资金流量表）与名义 GDP 的比值，即巴菲特指标的代理口径。",
        "长期中位数约 70–80%，> 150% 属于历史高估区；它衡量估值极端，不是择时信号。",
        -1, "abs", 90)
    add("oil", "WTI 原油价格", "credit", g("DCOILWTICO"), "美元", 2, "日", "FRED",
        "DCOILWTICO", "西德克萨斯中质原油现货价格。",
        "油价既影响通胀预期也反映全球需求；急涨常触发通胀担忧。",
        0, "pct", 3)
    add("gold", "黄金价格", "credit", src.yahoo("GC=F"), "美元", 1, "日", "Yahoo Finance",
        "GC=F", "COMEX 黄金期货连续合约价格。",
        "实际利率下行、美元走弱、避险需求上升时通常上涨。",
        0, "pct", 0, YF_URL.format(sym="GC%3DF"))
    add("copper_gold", "铜 / 金 比率", "credit",
        normalize_ratio(ratio_series(src.yahoo("HG=F"), src.yahoo("GC=F"))), "指数", 1, "日",
        "Yahoo Finance", "HG=F/GC=F",
        "铜价与金价的比值，起点归一为 100，常被视为全球增长预期的代理。",
        "上行说明增长预期改善、风险偏好上升；下行说明避险情绪占优。",
        1, "pct", 0, YF_URL.format(sym="HG%3DF"))
    add("btc", "比特币价格", "credit", src.yahoo("BTC-USD"), "美元", 0, "日", "Yahoo Finance",
        "BTC-USD", "比特币对美元价格，7×24 小时交易。",
        "高贝塔风险资产，流动性宽松时领涨、收紧时领跌，是风险偏好的极端读数。",
        1, "pct", 0, YF_URL.format(sym="BTC-USD"))

    return out


# ------------------------------------------------------------------ composite
COMPOSITE_WEIGHTS = {"trend": 25, "vol": 20, "sentiment": 20, "macro": 20, "liquidity": 15}

COMPOSITE_SPEC = {
    "trend": [("spx_ma200_dev", 1), ("spx_mom_12m", 1), ("ndx_spx", 1), ("breadth_200", 1)],
    "vol": [("vix", -1), ("vix_term", -1), ("vvix", -1), ("rv20", -1)],
    "sentiment": [("cot_es_z", 1), ("hyg_tlt", 1), ("xly_xlp", 1), ("rsp_spy", 1)],
    "macro": [("hy_oas", -1), ("nfci", -1), ("t10y2y", 1), ("unrate", -1), ("sahm", -1)],
    "liquidity": [("netliq_chg", 1), ("walcl", 1), ("m2_yoy", 1), ("fedfunds", -1),
                  ("stlfsi", -1)],
}


def composite(indicators):
    """Percentile-based bull/bear score, 0-100, plus monthly history."""
    by_id = {i["id"]: i for i in indicators}
    pct = {}
    for sid, _ in [(s, d) for v in COMPOSITE_SPEC.values() for s, d in v]:
        ind = by_id.get(sid)
        if not ind:
            continue
        pct[sid] = rolling_stat(ind["series"], 10, "pct", min_n=40)

    if not pct:
        return None

    # date grid: month-end history, plus every week for five years and every day for two
    spx = by_id.get("spx")
    if spx:
        pts = spx["series"]
        cut = add_days(pts[-1][0], -730)
        old, wk = [p for p in pts if p[0] < cut], add_days(pts[-1][0], -1860)
        keep = {p[0] for p in monthly(old)} | {p[0] for p in weekly(old, last=True) if p[0] >= wk}
        grid = [p for p in old if p[0] in keep] + [p for p in pts if p[0] >= cut]
    else:
        grid = []
    hist = []
    for d, _ in grid:
        vals = {}
        for sub, comps in COMPOSITE_SPEC.items():
            xs = []
            for sid, direction in comps:
                p = pct.get(sid)
                if not p:
                    continue
                q = asof(p, d)
                if q:
                    xs.append(q[1] if direction > 0 else 100 - q[1])
            if xs:
                vals[sub] = sum(xs) / len(xs)
        if len(vals) < 4:
            continue
        total = sum(vals[k] * COMPOSITE_WEIGHTS[k] for k in vals) / sum(
            COMPOSITE_WEIGHTS[k] for k in vals)
        hist.append([d, total])

    if not hist:
        return None

    last = hist[-1][0]
    subs = {}
    for sub, comps in COMPOSITE_SPEC.items():
        xs, detail = [], []
        for sid, direction in comps:
            p = pct.get(sid)
            if not p:
                continue
            q = asof(p, last)
            if not q:
                continue
            v = q[1] if direction > 0 else 100 - q[1]
            xs.append(v)
            detail.append({"id": sid, "name": by_id[sid]["name"], "score": round(v, 1),
                           "dir": direction})
        if xs:
            subs[sub] = {"score": round(sum(xs) / len(xs), 1), "weight": COMPOSITE_WEIGHTS[sub],
                         "parts": detail}

    def at(days_back):
        if not hist:
            return None
        target = add_days(hist[-1][0], -days_back)
        hit = None
        for d, v in hist:
            if d <= target:
                hit = [d, round(v, 1)]
            else:
                break
        return hit

    history = {
        "prev": [hist[-2][0], round(hist[-2][1], 1)] if len(hist) > 1 else None,
        "w1": at(7), "m1": at(30), "y1": at(365),
    }

    return {"score": round(hist[-1][1], 1), "series": hist, "subs": subs,
            "weights": COMPOSITE_WEIGHTS, "as_of": last, "history": history}
