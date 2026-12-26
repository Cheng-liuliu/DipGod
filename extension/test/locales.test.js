"use strict";
const test = require("node:test"), assert = require("node:assert"), fs = require("node:fs"), path = require("node:path");
const ROOT = path.join(__dirname, ".."), read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const langs = fs.readdirSync(path.join(ROOT, "_locales")), all = Object.fromEntries(langs.map((l) => [l, JSON.parse(read(`_locales/${l}/messages.json`))]));
const slots = (m) => (m.message.match(/\{\d\}/g) || []).sort().join();

test("every language has every text with the same blanks", () => {
  assert.equal(langs.length, 8);
  langs.forEach((l) => {
    assert.deepEqual(Object.keys(all[l]), Object.keys(all.en), l);
    Object.keys(all.en).forEach((k) => { assert.ok(all[l][k].message, l + " " + k); assert.equal(slots(all[l][k]), slots(all.en[k]), l + " " + k); });
  });
});
test("the stores' limits for name and description", () => langs.forEach((l) => {
  assert.ok(all[l].name.message.length <= 75, l);
  assert.ok(all[l].about.message.length <= 132, l);
}));
test("texts named in the pages and the code exist, and all are used", () => {
  const files = fs.readdirSync(ROOT).filter((f) => /\.(js|html|json)$/.test(f)).map(read).join("\n");
  for (const m of files.matchAll(/data-(?:t|label)="(\w+)"|\b(?:T|t|C\.t|getMessage)\("(\w+)"/g)) assert.ok(all.en[m[1] || m[2]], m[0]);
  Object.keys(all.en).forEach((k) => assert.ok(files.includes(`"${k}"`) || files.includes(`__MSG_${k}__`), k + " is not used"));
});
test("the English in the pages is the English of the texts", () => {
  for (const f of ["welcome.html", "options.html", "panel.html"]) for (const m of read(f).matchAll(/data-t="(\w+)"[^>]*>([^<]+)</g)) {
    assert.equal(m[2].trim(), all.en[m[1]].message, f);
  }
});
