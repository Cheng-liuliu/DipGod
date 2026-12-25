order: 7
topic: Charts
title: Do chart patterns work? We tested thousands of them
seo: Do Chart Patterns Work? We Tested Thousands
desc: Double bottoms, bull flags, head and shoulders: we checked how often each chart pattern hit its target, compared it with random days and read the research.
date: 2026-12-25
updated: 2026-12-25
features: patterns screener
related: does-buying-the-dip-work sector-rotation insider-buying-form-4
ref: lo | A. Lo, H. Mamaysky and J. Wang (2000) | Foundations of Technical Analysis | NBER Working Paper 7613 | https://www.nber.org/papers/w7613
ref: osler | C. L. Osler (1998) | Identifying Noise Traders: The Head-and-Shoulders Pattern in U.S. Equities | Federal Reserve Bank of New York Staff Report 42 | https://www.newyorkfed.org/research/staff_reports/sr42.html
ref: park | C.-H. Park and S. H. Irwin (2007) | What Do We Know About the Profitability of Technical Analysis? | Journal of Economic Surveys 21(4) | https://ideas.repec.org/a/bla/jecsur/v21y2007i4p786-826.html
ref: stw | R. Sullivan, A. Timmermann and H. White (1999) | Data-Snooping, Technical Trading Rule Performance, and the Bootstrap | Journal of Finance 54(5) | https://ideas.repec.org/a/bla/jfinan/v54y1999i5p1647-1691.html
---
Chart patterns are shapes that traders look for in a price chart, such as a double bottom or a bull flag. The idea is that the same shapes come before the same moves. We tested {{pat_cases}} of them. They reached their targets about as often as you would expect from chance. They are still useful, but for a different reason than most books give.

## The eight classic patterns

{{shapes}}

Each has a line that the price has to break. In a double bottom it is the high between the two lows. In a head and shoulders it is the neckline under the two dips. The pattern counts only once the price closes beyond that line. This moment is called the breakout.

From there, traders use a simple rule. Measure the height of the pattern and add it to the breakout price. That is the target. If the price instead falls back by half that height, we call the pattern failed.

## What we found

We let a computer find the patterns, so that nobody could pick only the pretty ones, and followed each for up to 60 trading days after the breakout. Then we did the same from random days in the same stocks, with the same distances to target and failure. A pattern has an edge only if it beats those random days.

{{odds}}

None of the eight did so clearly. Some, like the bull flag and the head and shoulders, came out a little ahead of random days, but by less than we could tell apart from luck. Two things explain the low numbers in the table. The target is twice as far away as the failure line, so failing first is more likely from the start. And many patterns reach neither within 60 days.

## What the research says

Our result is one test, on one set of rules, on one group of stocks. Others have looked too:

- **There may be some information in them.** Three economists had a computer find patterns in US stocks from 1962 to 1996. Several patterns did change the odds of what came next, and the authors thought they might have some practical value.[^lo] That is not the same as a profit after costs.
- **Trading one of them did not pay.** A New York Fed study of the head and shoulders in US stocks found that trading it was not profitable, although it did push prices for up to two weeks.[^osler]
- **The overall picture is mixed.** A review of 95 modern studies on technical trading found 56 with positive results, 20 negative and 19 mixed. The reviewers warned that many had flaws, such as testing many rules and reporting the best ones.[^park]

That last problem has a name, data snooping. If you try enough rules on the same history, some will look brilliant by accident. One well-known paper tested thousands of rules on 100 years of the Dow just to measure how large this effect is.[^stw]

## Why use them at all?

Because a pattern gives you a plan. It answers three questions before you put money in:

- **Where do I get in?** At the breakout, not somewhere in the middle.
- **Where am I wrong?** At the failure price. You know your loss before you start.
- **Where do I take profit?** Near the target, or at least you have a reason to think about it there.

Suppose the breakout is at 100, the target at 110 and the failure price at 95. You risk 5 to make 10. With those distances you break even if the target comes first about one time in three, before costs. The table shows most patterns do not get far beyond that, so the discipline is worth more than the shape.

## How to trade them more sensibly

- **Take only breakouts at the close.** Prices often poke through a line during the day and fall back.
- **Do not chase.** If the price is already halfway to the target, the risk is no longer worth the reward.
- **Go with the wider market.** A bullish breakout has a harder time when everything is falling. Check the [market score](feature:overview) and the [sector](feature:sectors) first.
- **Look for a second reason.** A breakout that comes with a [buy signal](feature:screener) or [insiders buying](learn:insider-buying-form-4) is a better idea than a shape on its own.
- **Keep every position small** enough that several failures in a row do not matter, because they will happen.

[Chart patterns](feature:patterns) lists every new breakout across the market with its target and failure price. Older ones stay there for 60 trading days, winners and losers alike, so you can judge for yourself.
