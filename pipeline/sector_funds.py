"""The funds that stand for each sector, industry and theme on the sectors page."""

SECTORS = {
    "Information Technology": "XLK", "Energy": "XLE", "Financials": "XLF", "Health Care": "XLV",
    "Industrials": "XLI", "Materials": "XLB", "Real Estate": "XLRE", "Utilities": "XLU",
    "Consumer Staples": "XLP", "Consumer Discretionary": "XLY", "Communication Services": "XLC",
}
INDUSTRIES = {
    "Semiconductors": "SMH", "Software": "IGV", "Cybersecurity": "CIBR", "Cloud computing": "SKYY", "Internet": "FDN",
    "AI and robotics": "BOTZ", "Quantum computing": "QTUM", "Data centers": "DTCR", "Blockchain": "BLOK", "Video games": "HERO",
    "Biotech": "XBI", "Pharmaceuticals": "PPH", "Medical devices": "IHI", "Health insurers and hospitals": "IHF", "Genomics": "ARKG",
    "Banks": "KBE", "Regional banks": "KRE", "Insurance": "KIE", "Brokers and exchanges": "IAI",
    "Aerospace and defense": "ITA", "Space": "UFO", "Airlines": "JETS", "Transportation": "IYT", "Infrastructure": "PAVE", "Power grid": "GRID",
    "Homebuilders": "XHB", "Retail": "XRT", "Travel and leisure": "PEJ", "Food and beverage": "PBJ", "Agriculture": "MOO",
    "Oil and gas producers": "XOP", "Oil services": "OIH", "Refiners": "CRAK", "Pipelines": "AMLP", "Natural gas": "FCG",
    "Uranium and nuclear": "NLR", "Solar": "TAN", "Clean energy": "ICLN", "Lithium and batteries": "LIT",
    "Gold miners": "GDX", "Silver miners": "SIL", "Copper miners": "COPX", "Metals and mining": "XME", "Steel": "SLX",
    "Water": "PHO", "Timber": "WOOD", "Residential real estate": "REZ", "Telecom": "IYZ", "China internet": "KWEB",
}
ALL_ETFS = [*SECTORS.values(), *INDUSTRIES.values()]
