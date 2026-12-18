"""The mainstream US ETF universe, shared by the validator and the fetcher.

Why a curated list instead of "everything Nasdaq calls an ETF"?

  api.nasdaq.com/api/screener/etf returns 5,532 rows, but it is a list of all
  *exchange-traded products* (ETPs), not investment-company ETFs. It has only
  seven columns (symbol, name, price, changes) - no assets, no volume, no type
  - and ignores the `limit` parameter. It mixes in ETNs (notes, not funds),
  single-stock 2x/3x daily products, inverse/buffered/defined-outcome notes,
  CLO wrappers and thousands of tiny launches. The official ICI count is
  3,637 US ETFs at year-end 2023 and about 4,200 at year-end 2024; FactSet /
  Pensions & Investions put 2024 at "nearly 4,000 US-listed products".

Carrying 5,532 rows onto the page is both misleading and heavy (487 KB of
ticker names, 8,423 rows after dedup). So we keep a short list covering the
major asset classes, then *verify* each member against Nasdaq's own summary
endpoint (net assets + 50-day average volume). See validate_etf_source.py.

Categories are used for the "sector" column on the screener.
"""
from __future__ import annotations

# Order matters: the first category a ticker appears in wins.
CATEGORIES = [
    ("US Broad Market", """
        SPY IVV VOO VTI ITOT SCHB QQQ QQQM DIA IWM IWB RSP
        VTV VUG VV VB VO VXUS VT
    """),
    ("Dividend & Factor", """
        SCHD VYM DVY VIG DGRO NOBL JEPI JEPQ QUAL MTUM VLUE USMV SPLV
    """),
    ("Bond & Credit", """
        TLT IEF SHY AGG BND LQD HYG JNK TIP BIL SGOV VCSH VCIT VCLT
        BNDX EMB MUB SHV
    """),
    ("Sector & Industry", """
        XLK XLF XLV XLI XLE XLB XLRE XLU XLP XLY XLC
        VGT VHT VFH VIS VCR VDC VPU VAW VOX IGV IYT XME XOP KBE PFF VNQ
    """),
    ("Thematic", """
        SMH SOXX IBB XBI KRE XHB ITB XRT GDX GDXJ ARKK ARKW SKYY ICLN TAN JETS
    """),
    ("International", """
        EEM EFA VEA VWO FXI EWJ EWG EWU INDA EWZ ACWI IEFA IEMG MCHI KWEB VGK EZU
    """),
    ("Commodity", """
        GLD SLV IAU SGOL USO UNG DBC PDBC DBA
    """),
    ("Leveraged & Volatility", """
        TQQQ SQQQ SOXL SOXS UPRO SPXU TNA TZA UVXY VXX
    """),
]

# Nasdaq /api/quote/{sym}/summary reports MarketCap = fund net assets for ETFs,
# plus a 50-day average daily volume. A member stays in the mainstream list if
# it clears either bar. These are deliberately loose: the curated list already
# excludes the long tail, the numbers exist to catch delistings and mistakes.
MIN_NET_ASSETS = 300_000_000      # $300m
MIN_AVG_VOLUME = 50_000           # 50k shares/day


def members() -> dict[str, str]:
    """ticker -> category, de-duplicated, in a stable order."""
    out: dict[str, str] = {}
    for cat, block in CATEGORIES:
        for t in block.split():
            out.setdefault(t.upper(), cat)
    return out


CATEGORY_ZH = {
    "US Broad Market": "美国宽基",
    "Dividend & Factor": "红利与因子",
    "Bond & Credit": "债券与信用",
    "Sector & Industry": "行业板块",
    "Thematic": "主题",
    "International": "海外市场",
    "Commodity": "商品",
    "Leveraged & Volatility": "杠杆与波动率",
}
