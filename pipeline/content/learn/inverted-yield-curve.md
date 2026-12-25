order: 3
topic: Economy
title: Inverted yield curve: what it means for stocks and the economy
seo: Inverted Yield Curve: What It Means for Stocks
desc: An inverted yield curve has come before nearly every US recession since the 1950s. Why it happens, how long the delay is and how stocks did in the meantime.
date: 2026-12-25
updated: 2026-12-25
features: indicators research
related: stock-market-correction what-is-the-vix sector-rotation
ref: ny | Federal Reserve Bank of New York | The Yield Curve as a Leading Indicator: Frequently Asked Questions | New York Fed | https://www.newyorkfed.org/medialibrary/media/research/capital_markets/ycfaq.pdf
ref: sf1 | M. Bauer and T. Mertens (2018) | Economic Forecasts with the Yield Curve | FRBSF Economic Letter 2018-07 | https://www.frbsf.org/research-and-insights/publications/economic-letter/2018/03/economic-forecasts-with-yield-curve/
ref: sf2 | M. Bauer and T. Mertens (2018) | Information in the Yield Curve about Future Recessions | FRBSF Economic Letter 2018-20 | https://www.frbsf.org/research-and-insights/publications/economic-letter/2018/08/information-in-yield-curve-about-future-recessions/
ref: nber | National Bureau of Economic Research | US Business Cycle Expansions and Contractions | NBER | https://www.nber.org/research/data/us-business-cycle-expansions-and-contractions
ref: fred | Federal Reserve Bank of St. Louis | 10-Year Treasury Minus 2-Year Treasury (T10Y2Y) | FRED | https://fred.stlouisfed.org/series/T10Y2Y
---
Normally you earn more for lending money for ten years than for two. When it is the other way round, the yield curve is inverted. That is rare, and it has a strong record of coming before recessions. It is a poor tool for timing the stock market, though, and the most recent case broke the pattern.

## What the yield curve is

The yield curve shows the interest rate on US government debt from a few months to 30 years. Two gaps get most of the attention:

- **10-year minus 2-year.** The one in the news. It stood at {{curve_now}} on {{curve_day}}. See the [full history](indicator:t10y2y).
- **10-year minus 3-month.** The one most economists use. San Francisco Fed researchers compared several versions and found it the most useful for predicting recessions.[^sf2] Here is [its chart](indicator:t10y3m).

When a gap falls below zero, the curve is inverted.

{{curve_chart}}

## Why it inverts

Short-term rates follow the central bank. When the Fed raises rates to fight inflation, the 3-month and 2-year yields go up with it. The 10-year yield depends more on where investors think growth, inflation and rates will be years from now.

If they expect the economy to slow and the Fed to cut, they are happy to lock in today's long-term rate, and that holds it down. So an inversion usually comes from short rates rising fast while long rates barely move. An inverted curve also squeezes banks, which borrow for short periods and lend for long ones, and that can make loans harder to get.[^sf1]

## Its record on recessions

The San Francisco Fed looked at data from 1955 to early 2018. A simple rule, expecting a recession within two years of an inversion, caught all nine recessions with only one false alarm, in the mid-1960s. The delay ranged from 6 to 24 months.[^sf1] The New York Fed comes to a similar view of the period since 1950.[^ny]

Then came the exception. The 10-year yield dropped below the 2-year in July 2022 and stayed there, with few breaks, until September 2024. It was the longest inversion since at least 1976.[^fred] The NBER, which dates US recessions, has not recorded one since the short slump of early 2020.[^nber]

One miss does not cancel nine hits. But it is a reminder that nine recessions are a small sample, and that the authors themselves warn against reading cause and effect into the link.[^sf2]

## What stocks did

This is where many people go wrong. An inversion tells you about the economy one or two years out. The stock market has often kept rising in the meantime.

We sorted every day since 1976 into ten equal groups by the gap between 10-year and 2-year yields and looked at what the S&P 500 did next.

{{curve_buckets}}

After the most inverted days, the middle gain a year later was {{curve_low_12m}}. Selling because the curve inverted would have meant missing that. The weakest groups in the table are ones where the curve was fairly steep.

## Watch the way back up

A curve often returns to normal because the Fed starts cutting short-term rates, and the Fed often cuts because the economy is weakening. Each of the last four recessions began after the line had climbed back above zero, not while it was at its lowest.

A curve that steepens because long-term rates rise is a different story. That can simply mean investors expect more growth or more inflation. So look at which end is moving. The [2-year](indicator:dgs2) and [10-year](indicator:dgs10) yields are both in [Indicators](feature:indicators).

## How to use it

- **Treat it as a weather report for the next year or two**, not a signal for this month.
- **Check it against current data.** [Jobless claims](indicator:icsa), the [Sahm rule](indicator:sahm) and [credit spreads](indicator:hy_oas) show whether a slowdown has started.
- **Do not trade on it alone.** Between the first inversion and the market's peak there have been long and profitable gaps. Our look at [corrections and bear markets](learn:stock-market-correction) shows how different past falls were.
- **Expect sectors to react differently.** Banks earn less when the curve is flat. [Sector rotation](learn:sector-rotation) covers what is known about that.
