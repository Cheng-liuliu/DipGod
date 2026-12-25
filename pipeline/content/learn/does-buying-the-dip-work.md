order: 1
topic: Investing basics
title: Does buying the dip work? What a century of data shows
seo: Does Buying the Dip Work? A Century of Data
desc: We checked every 10% and 20% fall in the S&P 500 since 1928 to see what happened to people who bought. When buying the dip paid off, and when it hurt.
date: 2026-12-25
updated: 2026-12-25
features: screener research mine
related: stock-market-correction what-is-the-vix do-chart-patterns-work
holds: off10_12m > any_12m
holds: off10_up < any_up
holds: vix30_12m > any_12m
ref: aqr | AQR Capital Management | Hold the Dip | AQR Alternative Thinking | https://www.aqr.com/Insights/Research/Alternative-Thinking/Hold-the-Dip
ref: debondt | W. De Bondt and R. Thaler (1985) | Does the Stock Market Overreact? | Journal of Finance 40(3) | https://econpapers.repec.org/RePEc:bla:jfinan:v:40:y:1985:i:3:p:793-805
ref: jegad | N. Jegadeesh and S. Titman (1993) | Returns to Buying Winners and Selling Losers | Journal of Finance 48(1) | https://econpapers.repec.org/RePEc:bla:jfinan:v:48:y:1993:i:1:p:65-91
ref: vanguard | Vanguard Research | Cost averaging: Invest now or temporarily hold your cash? | Vanguard | https://corporate.vanguard.com/content/dam/corp/research/pdf/cost_averaging_invest_now_or_temporarily_hold_your_cash.pdf
ref: sec | US Securities and Exchange Commission | Dollar Cost Averaging | Investor.gov | https://www.investor.gov/introduction-investing/investing-basics/glossary/dollar-cost-averaging
ref: fed | G. Richardson and others | Stock Market Crash of 1929 | Federal Reserve History | https://www.federalreservehistory.org/essays/stock-market-crash-of-1929
---
Buying the dip means buying after a price has fallen, in the hope that it comes back. For the US market as a whole it has worked more often than not. It has also failed badly at times, and waiting for a dip has a cost of its own. Here is what the record says.

## What happened after past dips

We took every trading day of the S&P 500 since the end of 1927 and marked the first close 10% and 20% below the last peak. Then we looked at where the index stood later.

{{events_dip}}

The middle result a year after a first 10% fall was a gain of {{off10_12m}}, compared with {{any_12m}} from any ordinary day. So buyers of the dip did a little better in the typical case. But look at the last column. The market was higher a year later {{off10_up}} of the time after a 10% fall, and {{any_up}} of the time from any day. You earned slightly more when it worked, and it worked slightly less often.

The strongest results came after real fear. When the [VIX](learn:what-is-the-vix) closed above 30, the S&P 500 was typically {{vix30_12m}} higher a year later. That is based on only {{vix30_n}} cases, and several of them fall in the same few crises, so treat it as a tendency and not a rule.

## Why a dip can keep dipping

A 10% fall is the start of every crash, as well as of every short scare. On the day itself they look the same. Since 1928 the S&P 500 has had {{falls}} completed falls of 10% or more. In {{falls20}} of them the fall went on to reach at least 20%.

The worst example is the one everyone knows. After the 1929 peak the Dow lost 89% of its value and did not return to its old high until November 1954.[^fed] Someone who bought the first 10% dip sat through nearly all of it.

{{drawdown}}

You can lay today's fall over every earlier one in [Research](feature:research), or read how [corrections and bear markets](learn:stock-market-correction) differ.

## The cost of waiting

Many people keep cash on the side for the next dip. The trouble is that the market usually rises while they wait, and the dip they get may still be above the price they passed on.

AQR, an investment firm, tested dip-buying rules against simply staying invested and concluded that they did not win over the long run. One reason they give is that buying after a fall means betting against momentum.[^aqr] Vanguard asked a related question: is it better to invest a sum at once or to spread it out? Investing at once came out ahead 68% of the time after one year.[^vanguard]

So if the choice is between investing now and holding cash until a crash, history leans towards now. Buying dips makes more sense as a way to use new money, or to decide *which* day in a month you invest, than as a reason to stay out.

## Single stocks are different

An index always recovers if its economy does, because weak companies are replaced by stronger ones. A single company has no such safety net.

The research on single stocks points in two directions, depending on how long you wait:

- **Over years**, extreme losers have tended to catch up. A famous 1985 study found that the biggest losers of the past three to five years went on to beat the biggest winners.[^debondt]
- **Over months**, the opposite holds. Stocks that did well in the past 3 to 12 months tended to keep doing better, and recent losers kept lagging.[^jegad]

That is why a price chart alone is not enough for a stock. Ask why it fell. A market-wide scare hits good companies along with bad ones. A broken business, too much debt or a fraud is another matter.

## How to buy a dip more carefully

- **Decide in advance.** Write down what you want to own and at what price while the market is calm.
- **Split your money.** Buying in several steps means you do not need to guess the low. The SEC describes the same idea as [dollar-cost averaging](https://www.investor.gov/introduction-investing/investing-basics/glossary/dollar-cost-averaging): equal amounts at regular intervals, whatever the price does.[^sec]
- **Wait for the fall to slow.** Prices that stop making new lows tell you more than prices that are merely lower than last week.
- **Check the wider market.** The [market score](feature:overview) shows whether you are buying in a calm market or a panic.
- **Keep money you need soon out of it.** Half of all falls of 10% or more took longer than {{fall_days}} trading days to reach their low.

DipGod does the watching for you. It [scans {{stocks}} stocks and ETFs](feature:screener) every trading day and marks good times to buy and sell on the chart, with every past signal left in place. You can see how that looks on [Apple](stock:AAPL) or [NVIDIA](stock:NVDA), and get an [email](feature:mine) when a stock you follow gets a new one.

## The short answer

Buying dips in a broad index has paid off in most cases, as long as you could wait. It has not beaten staying invested. In single stocks it depends on why the price fell. Whichever you do, decide how much you can stand to see it fall further before you buy.
