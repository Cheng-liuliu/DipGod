order: 9
topic: Crypto
title: The Crypto Fear and Greed Index: how to read it
seo: Crypto Fear and Greed Index: How to Read It
desc: The Crypto Fear and Greed Index turns the mood in crypto into a number from 0 to 100. What goes into it, what the levels mean and what it cannot tell you.
date: 2026-12-25
updated: 2026-12-25
features: crypto indicators
related: what-is-the-vix does-buying-the-dip-work do-chart-patterns-work
ref: alt | Alternative.me | Crypto Fear & Greed Index | Alternative.me | https://alternative.me/crypto/fear-and-greed-index/
ref: cmc | CoinMarketCap | CMC Crypto Fear and Greed Index | CoinMarketCap | https://coinmarketcap.com/charts/fear-and-greed-index/
ref: cftc | US Commodity Futures Trading Commission | Understand the Risks of Virtual Currency Trading | CFTC | https://www.cftc.gov/LearnAndProtect/AdvisoriesAndArticles/understand_risks_of_virtual_currency.html
ref: bw | M. Baker and J. Wurgler (2007) | Investor Sentiment in the Stock Market | Journal of Economic Perspectives 21(2) | https://ideas.repec.org/a/aea/jecper/v21y2007i2p129-152.html
ref: sec | US Securities and Exchange Commission | Crypto Assets | Investor.gov | https://www.investor.gov/additional-resources/spotlight/crypto-assets
---
The Crypto Fear and Greed Index is a number from 0 to 100 that sums up the mood in the crypto market. 0 is extreme fear and 100 is extreme greed. On {{fear_day}} it stood at {{fear_now}}, which counts as {{fear_word}}.

## What the levels mean

- **0 to 24:** extreme fear
- **25 to 44:** fear
- **45 to 54:** neutral
- **55 to 74:** greed
- **75 to 100:** extreme greed

The idea behind it is simple. Alternative.me, which publishes the original, puts it this way: extreme fear can mean that investors are too worried, and a market that has become too greedy may be due for a correction.[^alt]

{{fear_chart}}

## What goes into it

The original index has been published since February 2018. It is about Bitcoin and combines these parts:[^alt]

- **Volatility, 25%.** Current swings and losses compared with the past 30 and 90 days.
- **Momentum and volume, 25%.** Is Bitcoin rising on unusually heavy trading?
- **Social media, 15%.** How many posts there are and how fast people react.
- **Bitcoin's share of the market, 10%.** A rising share is read as fear, because money moves out of riskier coins.
- **Search trends, 10%.** What people look up about Bitcoin.
- **Surveys, 15%.** Currently paused.

CoinMarketCap has its own index with the same name and scale but a different recipe. It uses the price moves of the largest coins and the volatility that options traders expect, among other things.[^cmc] The two can differ on the same day, so stick to one when you compare over time.

## Fear is more common

Since 2018 the index has spent {{fear_both}} of days in fear or extreme fear. Extreme greed was the rarest state, with {{greed_ext}} of days.

{{share}}

So a reading of 30 is not special. The low numbers deserve attention when they are very low, or when they last.

## Does extreme fear mean buy?

Sometimes it did. In March 2020 and at the end of 2022 the index was deep in fear near the low of the price. But it can stay there. {{fear_ext}} of all days since 2018 were in extreme fear, and in both 2018 and 2022 Bitcoin went on falling for months after the first such reading.

The problem is built in. Half of the index comes from volatility and momentum, which are themselves based on the price. When Bitcoin drops, the index drops. It tells you that the price has fallen and that people are upset about it. It does not know whether the fall is over.

The same goes for greed. In a strong rise the index can sit above 75 for weeks while the price keeps going up. Selling on the first day of extreme greed has often been too early.

This does not make sentiment useless. Research on the stock market shows that waves of sentiment can be measured and do affect prices.[^bw] It works better for telling you how risky a moment is than for picking the day.

## How to use it

- **As a check on yourself.** If you want to buy and the index says 85, ask whether you are following the crowd. If you want to sell and it says 10, ask the same.
- **For the pace of your buying.** Some people buy a fixed amount every month and a bit more when fear is extreme. That way nothing depends on one day.
- **With something that is not based on price.** The [supply of stablecoins](indicator:stable_supply), [Bitcoin leaving exchanges](indicator:btc_ex_netflow) and [funding rates](indicator:btc_funding) add information the index does not have.
- **Next to the stock market.** Bitcoin often falls when stocks do. The [VIX](learn:what-is-the-vix) shows the mood there.

## Know the risks

Crypto moves more than almost anything else you can buy. The US futures regulator points out that many of the markets where it trades are not supervised, that prices can be manipulated and that hacking is a real danger.[^cftc] The SEC notes that crypto assets differ a lot from each other, and so do their risks.[^sec] No index changes that. Only put in what you could afford to lose.

[Crypto](feature:crypto) shows the index next to the Bitcoin price, with its full history and the on-chain figures mentioned above.
