"""Copy of the free tools, one entry per site_shell.TOOLS key.

title and desc are for search results. Text may use {{figures}} from build_tools.values() and
build_content.values(). faq answers are also sent to search engines as FAQPage data.
"""
COPY = {
    "oversold": {
        "title": "Oversold Stocks Today: RSI Below 30",
        "desc": "{{os_n}} US stocks have an RSI below 30 today. See the full list, sort by size or RSI, and check whether any stock is oversold or overbought right now.",
        "name": "Oversold stocks",
        "card": "See every stock with an RSI below 30 today, or check one.",
        "h1": "Oversold stocks today",
        "sub": "{{os_n}} US stocks have an RSI below 30 and {{ob_n}} are above 70. Check any stock, or go through the list.",
        "after": ("What happens after a stock turns oversold", "S&P 500 stocks since {{os_since}}, from the first close with an RSI below 30."),
        "faq": [
            ("What does it mean when a stock is oversold?", "It means the price has dropped fast in a short time. The usual measure is the relative strength index, or RSI, which compares recent up days with recent down days over 14 trading days. Below 30 is called oversold and above 70 overbought."),
            ("Is an oversold stock a buy?", "Not by itself. After turning oversold, S&P 500 stocks were higher three months later {{os_up3}} of the time, against {{any_up3}} from any ordinary day. A company in real trouble can stay oversold for weeks, so look at why it fell and [when buying the dip works](learn:buy-the-dip)."),
            ("How is this different from a DipGod buy signal?", "RSI only sees how fast a price fell. Our [buy and sell signals](feature:screener) also weigh how far the stock is from its past highs and lows and how much it normally moves. Of the {{os_n}} oversold stocks today, {{os_sig}} had a buy signal in the past month."),
            ("How often is the list updated?", "Every trading day after the US market closes. The latest prices here are from {{os_day}}."),
        ],
        "end": "Get an email when a stock you follow gets a signal", "route": "mine",
    },
    "drawdown": {
        "title": "How Far Is the S&P 500 From Its All-Time High?",
        "desc": "{{dd_line}} See every fall of 10% or more since 1928, how long each took to recover, and what came next.",
        "name": "S&P 500 drawdown",
        "card": "How far the index is below its high, and every past fall.",
        "h1": "How far is the S&P 500 from its all-time high?",
        "sub": "{{dd_line}}",
        "often": ("How often it is this far down", "Share of trading days since 1928 that the S&P 500 closed this far below its high."),
        "dip": ("What happened after past falls", "Choose an index and a fall. The count starts at the first close that far below the high."),
        "list": ("Every S&P 500 fall of 10% or more", ""),
        "faq": [
            ("What is a drawdown?", "The distance between the highest price so far and the price now. If an index peaks at 1,000 and then trades at 900, its drawdown is 10%."),
            ("What was the biggest S&P 500 drawdown?", "The index fell 86% between September 1929 and June 1932. Since 1950 the worst was 57%, from October 2007 to March 2009."),
            ("How often does the S&P 500 fall 10%?", "It has happened {{dd_n10}} times since 1928, and {{dd_n20}} of those falls went on to reach 20%. A drop of 10% is called [a correction](learn:stock-market-correction)."),
            ("How much must the market rise to recover?", "More than it fell. After a 10% fall it takes 11% to get back, after 20% it takes 25%, and after 50% it takes 100%. From today's close the S&P 500 needs {{dd_need}}."),
        ],
        "end": "See what past crashes have in common with today", "route": "research",
    },
    "bullbear": {
        "title": "Bull or Bear Market Right Now? Today's Answer",
        "desc": "{{bb_line}} Check the S&P 500, Nasdaq and Dow, and see every bull and bear market since 1956 with its length and size.",
        "name": "Bull or bear market",
        "card": "Today's answer for the S&P 500, Nasdaq and Dow.",
        "h1": "Are we in a bull or bear market?",
        "sub": "{{bb_line}}",
        "mood": ("How strong is the market today?", "The DipGod score puts trend, volatility, sentiment, the economy and liquidity into one number."),
        "list": ("Every bull and bear market since 1956", "S&P 500 closing prices. The average bear market fell {{bear_avg}} and lasted {{bear_len}}. The average bull market gained {{bull_avg}} and lasted {{bull_len}}."),
        "faq": [
            ("What counts as a bear market?", "A close 20% or more below the highest close. The bear market is then counted from that high to the lowest close. A fall of 10% to 20% is called [a correction](learn:stock-market-correction)."),
            ("When does a bull market start?", "At the lowest close of the bear market before it, once the index has climbed 20% from there. That is why nobody can name the start on the day itself."),
            ("What would make this a bear market?", "{{bb_flip}}"),
            ("How long does a bear market last?", "Since 1956 the shortest S&P 500 bear market took {{bear_min}} from high to low and the longest {{bear_max}}. The average is {{bear_len}}."),
        ],
        "end": "Follow the whole market in one place", "route": "overview",
    },
}
