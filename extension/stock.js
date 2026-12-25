/* Turns DipGod's price file of one stock into what the card shows. */
(function (root) {
  "use strict";
  const YEAR = 252;

  /* the file is a script for the website: window.DIPGOD_PX["AAPL"]={...}; and is read here as data only */
  function parse(text) {
    const at = text.lastIndexOf('"]=');
    if (at < 0) throw new Error("not a price file");
    return JSON.parse(text.slice(at + 3).trim().replace(/;$/, ""));
  }

  function summary(t, o) {
    const n = o.c.length, base = Date.parse(o.b + "T00:00:00Z");
    const day = (i) => new Date(base + o.d[i] * 86400000).toISOString().slice(0, 10);
    const marks = ["buy", "sell"].flatMap((side, k) => ((o.s || [])[k] || []).map((i) => ({ i: i, side: side }))).sort((a, b) => a.i - b.i);
    const last = marks[marks.length - 1], from = Math.max(0, n - YEAR), px = o.c[n - 1];
    return {
      t: t, px: px, day: day(n - 1), from: day(from),
      chg: n > 1 ? (px / o.c[n - 2] - 1) * 100 : null,
      sig: last ? { side: last.side, day: day(last.i), px: o.c[last.i], since: last.i < n - 1 ? (px / o.c[last.i] - 1) * 100 : null } : null,
      line: o.c.slice(from),
      marks: marks.filter((m) => m.i >= from).map((m) => ({ i: m.i - from, side: m.side }))
    };
  }

  const api = { parse: parse, summary: summary };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.DipGodStock = api;
})(globalThis);
