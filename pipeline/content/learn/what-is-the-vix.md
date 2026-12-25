order: 2
topic: Indicators
title: What is the VIX? The market's fear gauge explained
seo: What Is the VIX? The Fear Gauge Explained
desc: The VIX shows how much investors expect the S&P 500 to swing over the next 30 days. What the levels mean, how it is calculated and what followed past spikes.
date: 2026-12-25
updated: 2026-12-25
features: indicators overview
related: does-buying-the-dip-work stock-market-correction crypto-fear-and-greed-index
holds: vix_top_12m > vix_low_12m
ref: method | Cboe Global Indices | Volatility Index Methodology: Cboe Volatility Index | Cboe | https://cdn.cboe.com/resources/indices/Volatility_Index_Methodology_Cboe_Volatility_Index.pdf
ref: math | Cboe Global Indices | Volatility Index Mathematics Methodology | Cboe | https://cdn.cboe.com/resources/indices/Cboe_Volatility_Index_Mathematics_Methodology.pdf
ref: faq | Cboe Global Markets | VIX Index FAQs | Cboe | https://www.cboe.com/tradable-products/vix/faqs/
ref: fred | Federal Reserve Bank of St. Louis | CBOE Volatility Index: VIX (VIXCLS) | FRED | https://fred.stlouisfed.org/series/VIXCLS
ref: bw | M. Baker and J. Wurgler (2007) | Investor Sentiment in the Stock Market | Journal of Economic Perspectives 21(2) | https://ideas.repec.org/a/aea/jecper/v21y2007i2p129-152.html
---
The VIX is a number that shows how much investors expect the US stock market to move over the next 30 days. It rises when people are nervous and falls when they are calm, which is why it is often called the fear gauge. On {{vix_day}} it closed at {{vix_now}}.

## What the number means

Cboe, the exchange that runs the index, designed it to measure the market's expectation of 30-day volatility, taken from the prices of S&P 500 options.[^method] It is quoted as a yearly percentage.

To turn it into something you can picture, divide it by about 3.5, which is the square root of the 12 months in a year. A VIX of 20 means options are priced for a move of roughly 6% up or down in the next month. That covers the usual case, about two months in three, and not the worst one.

Two things it does not tell you. It says nothing about direction, only size. And it is what people expect, not what will happen.

## VIX levels at a glance

The VIX has been published in its current form with prices going back to 1990.

- **Below 15:** calm. Investors expect small moves.
- **15 to 20:** normal. The middle value since 1990 is {{vix_mid}}.
- **20 to 30:** nervous. Something is worrying the market.
- **Above 30:** fear. Only about {{vix_30_share}} of days closed here.
- **Above 50:** panic. This has happened in just a few episodes, including 2008 and March 2020.

{{vix_chart}}

The highest close was {{vix_max}}, on {{vix_max_day}}, in the first weeks of the pandemic. The lowest was {{vix_min}}, on {{vix_min_day}}. The [VIX page](indicator:vix) has today's value, and anyone can download the full daily history from the St. Louis Fed.[^fred]

## How it is calculated

Options are a form of insurance. When investors want protection against a fall, they pay more for it, and option prices rise. The VIX works backwards from those prices.

The calculation uses the prices of a wide range of S&P 500 options, both those that pay when the market falls and those that pay when it rises, for two groups of expiry dates on either side of 30 days. It blends the two into one 30-day figure, takes the square root and multiplies by 100.[^math]

You cannot buy the index itself. Cboe lists futures and options on it, and those can trade at a different level from the VIX you see on the news.[^faq]

## Why it jumps when stocks fall

Markets tend to fall faster than they rise, so a drop makes investors expect bigger moves. Since 1990 the VIX and the S&P 500 have moved in opposite directions on {{vix_opposite}} of trading days.

The other fifth or so matters too. When stocks and the VIX rise together, someone is paying for protection during a rally.

## What followed high and low readings

Is a high VIX a reason to buy? We sorted every day since 1990 into ten equal groups by the level of the VIX, then looked at the S&P 500 afterwards.

{{vix_buckets}}

The best results came from the most frightening days. After the highest tenth of readings, above {{vix_top}}, the middle gain a year later was {{vix_top_12m}}. After the lowest tenth, below {{vix_low}}, it was {{vix_low_12m}}, which is still good. In other words, a low VIX was not a warning.

Those top readings come from a handful of crises, so the days in that group are not independent of each other. And the index often had further to fall first: in 2008 the VIX passed 30 months before the market reached its low. This fits a broader finding in academic work, that swings in sentiment have clear effects on prices.[^bw]

## How to use the VIX

- **As context for a trade.** A 3% drop in a stock means less when the VIX is at 35 than when it is at 13.
- **To size positions.** When the market swings twice as much, half the position gives you the same risk.
- **As a reason to look, not a reason to buy.** A spike says that many prices have fallen quickly. Then the work starts. Our guide to [buying the dip](learn:does-buying-the-dip-work) shows how the first purchase often comes too early.
- **Next to other gauges.** Fear in options is one thing. The [yield curve](learn:inverted-yield-curve), credit and market breadth tell you whether the worry has reached the economy. All of them are in [Indicators](feature:indicators), and the [market score](feature:overview) puts them together.

## Related measures

[VIX9D](indicator:vix9d) looks nine days ahead, and [VVIX](indicator:vvix) measures how much the VIX itself is expected to move. Comparing the VIX with its three-month version shows whether the stress is about right now: [the ratio](indicator:vix_term) usually sits below 1 and rises above it in a panic. For bonds there is the [MOVE index](indicator:move), and crypto has its own [fear and greed index](learn:crypto-fear-and-greed-index).
