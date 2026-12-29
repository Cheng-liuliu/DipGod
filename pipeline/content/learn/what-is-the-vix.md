order: 3
topic: Indicators
title: What is the VIX, and what is a high or low level?
seo: What Is the VIX? High, Low and Normal Levels
desc: What the VIX tells you, which levels are low, normal and high, what to do at each one, and how the S&P 500 did after every spike above 30 since 2010.
date: 2026-12-25
updated: 2026-12-25
keyword: What is / the VIX?
cover: bands | line 13 12 11 15 21 41 29 21 16 13 12 | band 0 15 cold Calm | band 15 20 muted Normal | band 20 30 warn Nervous | band 30 45 down Fear
features: indicators overview
related: buy-the-dip stock-market-correction crypto-fear-and-greed-index
holds: vix_top_12m > vix_low_12m
ref: method | Cboe Global Indices | Volatility Index Methodology: Cboe Volatility Index | Cboe | https://cdn.cboe.com/resources/indices/Volatility_Index_Methodology_Cboe_Volatility_Index.pdf
ref: math | Cboe Global Indices | Volatility Index Mathematics Methodology | Cboe | https://cdn.cboe.com/resources/indices/Cboe_Volatility_Index_Mathematics_Methodology.pdf
ref: faq | Cboe Global Markets | VIX Index FAQs | Cboe | https://www.cboe.com/tradable-products/vix/faqs/
ref: fred | Federal Reserve Bank of St. Louis | CBOE Volatility Index: VIX (VIXCLS) | FRED | https://fred.stlouisfed.org/series/VIXCLS
---
The VIX shows how much investors expect the US stock market to swing over the next 30 days. When people are scared it shoots up, so it is known as the fear gauge. On {{vix_day}} it closed at **{{vix_now}}**, which is {{vix_word}} territory.

## What is a high, low and normal VIX?

Since 1990 the middle value has been {{vix_mid}}. This is how most investors read it:

| VIX | Mood | What it usually means for you |
| Below 15 | Calm | Prices drift up slowly. Good for holding, not for bargains. |
| 15 to 20 | Normal | Nothing special. Carry on. |
| 20 to 30 | Nervous | Bigger swings both ways. Buy in smaller steps. |
| Above 30 | Fear | Sell-off under way. Painful now, often a good time to buy for the long run. |
| Above 40 | Panic | Rare. Seen in 2008, 2020 and a few other shocks. |

It has closed above 30 on only {{vix_30_share}} of all days. The highest close was {{vix_max}} on {{vix_max_day}}, at the start of the Covid crash. The lowest was {{vix_min}} on {{vix_min_day}}.[^fred]

{{vix_chart}}

## Is a high VIX a buy or a sell signal?

By the time the VIX is above 30, stocks have already dropped. Selling then has usually been a mistake. Here is what the S&P 500 did after each jump above 30 since 2010:

{{spikes}}

Most of them were followed by a gain a year later. The exceptions sit together in late 2021 and early 2022, when interest rates were about to rise fast and the VIX kept coming back above 30 all year.

So a spike is a reason to get your shopping list out, not to put in everything on day one. [How to buy the dip](learn:buy-the-dip) goes through the steps.

## Is a low VIX a warning?

Not really. A calm market can stay calm for years, as it did in 2017. After the lowest readings the S&P 500 still gained {{vix_low_12m}} in the typical year. After the highest it gained {{vix_top_12m}}.

What a low VIX does tell you is that protection is cheap and that few people expect trouble. If you have been taking more risk than you are comfortable with, that is a good moment to cut back.

## What the number means in plain terms

The VIX is a yearly percentage. To turn it into something you can picture, divide it by 16. That gives the size of a normal daily move.

- VIX at 16: the market expects days of about 1% up or down
- VIX at 32: about 2% a day
- VIX at 80: about 5% a day

It says how far prices may move, not in which direction. In practice it nearly always jumps when stocks fall: the two moved in opposite directions on {{vix_opposite}} of days since 1990.

## Where the number comes from

The VIX is calculated from the prices of S&P 500 options.[^method] Options work like insurance. When investors get worried they pay more to protect their shares, and the VIX goes up.[^math]

You cannot buy the VIX itself, only futures, options and funds based on it.[^faq] Those funds lose value over time in calm markets, so they are built for trades of a few days, not for holding.

## How to use the VIX

1. **Check the level.** Under 20, carry on as planned. Over 30, look for bargains.
2. **Check the direction.** Falling back from a peak is a better sign than still climbing. The worst is often over once it drops back below 30 and stays there.
3. **Check it against something else.** One number can mislead. The [market score](feature:overview) puts the VIX together with trend, the economy and other signs of fear in a single number from 0 to 100. It is now at {{score}}.

You can follow the [VIX](indicator:vix) next to {{indicators}} other gauges in [Indicators](feature:indicators), and see which stocks have a new [buy signal](feature:screener) when fear is high.

## Common questions

### What is a good VIX level to buy stocks?

Past closes above 30 were followed by a typical gain of {{vix30_12m}} in the S&P 500 over the next year, and the market was higher {{vix30_up}} of the time. That is better than an average day, at {{any_12m}} and {{any_up}}.

### What does a VIX of 20 mean?

Investors expect normal days of about 1.25% up or down. It is roughly the line between a normal and a nervous market.

### Why does the VIX go up when stocks go down?

Because more people want protection at the same time, and that makes options more expensive.

### Is there a fear gauge for crypto?

Yes. The [Crypto Fear and Greed Index](learn:crypto-fear-and-greed-index) does a similar job for Bitcoin on a scale from 0 to 100.
