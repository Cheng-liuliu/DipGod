"use strict";
const test = require("node:test"), assert = require("node:assert");
const S = require("../stock.js");
const file = (o) => 'window.DIPGOD_PX=window.DIPGOD_PX||{};window.DIPGOD_PX["X"]=' + JSON.stringify(o) + ";";

test("latest signal, change and the past year", () => {
  const n = 300, o = { b: "2026-01-01", d: [...Array(n).keys()], c: Array(n).fill(100), v: [], s: [[10, 290], [200]] };
  o.c[299] = 110;
  const r = S.summary("X", S.parse(file(o)));
  assert.deepEqual(r.sig, { side: "buy", day: "2026-10-18", px: 100, since: 10.000000000000009 });
  assert.equal(r.line.length, 252);
  assert.deepEqual(r.marks, [{ i: 152, side: "sell" }, { i: 242, side: "buy" }]);
  assert.equal(r.day, "2026-10-27");
});
test("a new stock without signals", () => {
  const r = S.summary("X", S.parse(file({ b: "2026-12-24", d: [0], c: [5], v: [1] })));
  assert.equal(r.sig, null);
  assert.equal(r.chg, null);
});
test("anything else is refused", () => assert.throws(() => S.parse("<!DOCTYPE html>")));
