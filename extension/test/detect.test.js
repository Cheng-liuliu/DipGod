/* node --test extension/test */
"use strict";
const test = require("node:test"), assert = require("node:assert");
const D = require("../detect.js");

const N = { A: "Agilent Technologies Inc", AAPL: "Apple Inc", ALL: "Allstate Corp", AMD: "Advanced Micro Devices Inc", "BRK-B": "Berkshire Hathaway Inc",
  F: "Ford Motor Company", GOOG: "Alphabet Inc. Class C Capital", IT: "Gartner Inc", KO: "Coca-Cola Company", MU: "Micron Technology Inc", NOW: "ServiceNow Inc",
  NVDA: "NVIDIA Corporation", ON: "ON Semiconductor Corporation", OPEN: "Opendoor Technologies Inc", RSI: "Rush Street Interactive", SBS: "Sabesp",
  SHOP: "Shopify Inc", SMA: "SmartStop", T: "AT&T Inc", TSLA: "Tesla Inc", UP: "Wheels Up", V: "Visa Inc", AMP: "Ameriprise Financial Inc", CRM: "Salesforce Inc" };
const got = (s) => D.find(s, N).map((h) => h.t).join(" ");
const cases = [
  // marked with $ or an exchange
  ["Loading up on $AAPL and $tsla today", "AAPL TSLA"],
  ["$NOW is cheap, $ON too. $A?", "NOW ON A"],
  ["$BRK.B, $BRK-B and BRK/B", "BRK-B BRK-B BRK-B"],
  ["Apple Inc. (NASDAQ: AAPL) and Ford (NYSE:F)", "AAPL F"],
  ["nyse: it was a quiet day", ""],
  ["$AAPL.", "AAPL"], ["$AAPL's margin", "AAPL"], ["($MU)", "MU"], ["$AAPL/$MU", "AAPL MU"],
  // not ours: other markets, crypto, amounts, names
  ["$SHOP.TO $AMP.X $ZZZZ", ""], ["A$AP Rocky paid US$A lot, $5 or $20B", ""], ["$AAPL_F", ""],
  // company name before the bracket
  ["Visa (V) and AT&T (T) rose; ServiceNow (NOW) fell", "V T NOW"],
  ["Plan (A) or option (IT)", ""],
  // capitals alone
  ["NVDA and AMD beat, GOOG missed", "NVDA AMD GOOG"], ["NVDA CEO said AI demand is up", "NVDA"], ["NVDA's quarter, #TSLA", "NVDA TSLA"],
  ["NVDA-led rally", ""], ["nvda aapl", ""],
  ["IT is NOW OPEN for ALL, UP ON the RSI and SMA", ""],
  ["THIS IS HUGE NEWS FOR NVDA HOLDERS TODAY", ""], ["NVDA AMD TSLA GOOG", "NVDA AMD TSLA GOOG"],
  ["@NVDA me@NVDA.com x.NVDA NVDA.com NVDA123", ""], ["SBS-TV", ""],
  ["Sell KO, buy MU", ""]
];
cases.forEach(([s, want]) => test(s, () => assert.equal(got(s), want)));

test("offsets cover the $", () => assert.deepEqual(D.find("buy $AAPL now", N), [{ t: "AAPL", start: 4, end: 9 }]));
test("a row of a table that also names the company", () => {
  assert.ok(D.named("F Ford Motor 12.10 +1%", N.F));
  assert.ok(!D.named("ALL Positions Orders", N.ALL));
});
test("object keys are not tickers", () => assert.equal(D.resolve("constructor", N), null));
test("links", () => {
  const u = (s) => D.fromUrl(s, N);
  assert.equal(u("https://finance.yahoo.com/quote/BRK-B/news/"), "BRK-B");
  assert.equal(u("https://www.google.com/finance/quote/AAPL:NASDAQ"), "AAPL");
  assert.equal(u("https://stocktwits.com/symbol/F"), "F");
  assert.equal(u("https://finviz.com/quote.ashx?t=F&p=d"), "F");
  assert.equal(u("https://digital.fidelity.com/prgw/digital/research/quote/dashboard/summary?symbol=NOW"), "NOW");
  assert.equal(u("https://www.webull.com/quote/nasdaq-aapl"), "AAPL");
  assert.equal(u("https://www.moomoo.com/stock/AAPL-US"), "AAPL");
  assert.equal(u("https://www.moomoo.com/stock/00700-HK"), null);
  assert.equal(u("https://www.bloomberg.com/quote/V:US"), "V");
  assert.equal(u("https://www.morningstar.com/stocks/xnas/on/quote"), "ON");
  assert.equal(u("https://finance.yahoo.com/quote/SHOP.TO"), null);
  assert.equal(u("https://notstocktwits.com/symbol/F"), null);
});
