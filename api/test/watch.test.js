import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { beforeEach, test } from "node:test";
import worker from "../src/index.js";
import { b64url } from "../src/util.js";
import { UPDATE_CRONS } from "../src/trigger.js";
import { checkSite, holidays, session } from "../src/watch.js";

const API = "https://api.dipgod.com", REPO = "Cheng-liuliu/DipGod";
const NOON = Date.parse("2026-12-24T04:05:00Z");        // the session of the 23rd is due in the morning of the 24th
let env, mails, site, mailStatus, starts, startStatus;

function d1() {
  const db = new DatabaseSync(":memory:"), dir = new URL("../migrations/", import.meta.url);
  readdirSync(dir).sort().forEach((f) => db.exec(readFileSync(new URL(f, dir), "utf8")));
  const prep = (q, args = []) => {
    const a = /\?\d/.test(q) ? [Object.fromEntries(args.map((v, i) => ["?" + (i + 1), v]))] : args;
    return { bind: (...xs) => prep(q, xs), all: async () => ({ results: db.prepare(q).all(...a) }), run: async () => db.prepare(q).run(...a) };
  };
  return { prepare: (q) => prep(q) };
}
const pair = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
const jwk = { ...await crypto.subtle.exportKey("jwk", pair.publicKey), kid: "k1" };

beforeEach(() => {
  env = { DB: d1(), SITE_URL: "https://dipgod.com", API_URL: API, GITHUB_REPO: REPO, RESEND_API_KEY: "rk", ALERT_EMAIL: "me@example.com", MAIL_FROM: "x", RETRY_MS: 0 };
  mails = []; mailStatus = 200; starts = []; startStatus = 204;
  site = { as_of: "2026-12-23", px_as_of: "2026-12-23", macro_as_of: "2026-12-22" };
  globalThis.fetch = async (url, init) => {
    if (url.endsWith("/site_stats.json")) return site ? Response.json(site) : new Response("", { status: 503 });
    if (url.endsWith("/jwks")) return Response.json({ keys: [jwk] });
    if (url.endsWith("/signals_today.json")) return new Response("", { status: 500 });
    if (url.startsWith("https://api.github.com/")) { starts.push({ url, init }); return new Response(null, { status: startStatus }); }
    if (url === "https://api.resend.com/emails") { if (mailStatus === 200) mails.push(JSON.parse(init.body)); return new Response("{}", { status: mailStatus }); }
    throw new Error("unexpected fetch " + url);
  };
});

test("exchange holidays", () => {
  assert.deepEqual([...holidays(2026)].sort(), ["2026-01-01", "2026-01-19", "2026-02-16", "2026-04-03", "2026-05-25", "2026-06-19", "2026-07-03", "2026-09-07", "2026-11-26", "2026-12-25"]);
  assert.deepEqual([...holidays(2027)].sort(), ["2027-01-01", "2027-01-18", "2027-02-15", "2027-03-26", "2027-05-31", "2027-06-18", "2027-07-05", "2027-09-06", "2027-11-25", "2027-12-24"]);
  assert.equal(holidays(2028).size, 9, "a New Year's Day on Saturday is not moved");
  assert.equal(session(Date.parse("2026-12-27")), "2026-12-24");
  assert.equal(session(Date.parse("2026-12-28"), 1), "2026-12-24");
});

test("old data is mailed once, then once when it is back", async () => {
  await checkSite(env, NOON);
  assert.equal(mails.length, 0);
  site.as_of = site.px_as_of = "2026-12-22";
  await checkSite(env, NOON - 36e5);
  assert.equal(mails.length, 0, "not due before noon in Beijing");
  for (let h = 0; h < 30; h++) await checkSite(env, NOON + h * 36e5);
  assert.equal(mails.length, 1);
  assert.deepEqual(mails[0].to, ["me@example.com"]);
  assert.match(mails[0].text, /应有 2026-12-23 .*2026-12-22/);
  site.as_of = site.px_as_of = "2026-12-24"; site.macro_as_of = "2026-12-23";
  await checkSite(env, NOON + 30 * 36e5);
  await checkSite(env, NOON + 31 * 36e5);
  assert.equal(mails.length, 2);
  assert.match(mails[1].subject, /已恢复/);
  await checkSite(env, Date.parse("2026-12-28T22:00:00Z"));
  assert.equal(mails.length, 2, "nothing is due over the holiday weekend");
});

test("part of the stocks, FRED alone, and an unreachable site are each noticed", async () => {
  site.px_as_of = "2026-12-22";
  await checkSite(env, NOON);
  assert.match(mails[0].subject, /股票/);
  site.px_as_of = "2026-12-23"; site.macro_as_of = "2026-12-17";
  await checkSite(env, NOON);
  assert.deepEqual(mails.slice(1).map((m) => m.subject).sort(), ["DipGod FRED 宏观数据没有更新", "DipGod 已恢复：股票数据没有更新"].sort());
  site = null;
  await checkSite(env, NOON);
  assert.match(mails[3].subject, /打不开/);
  assert.equal(mails.length, 4);
});

test("a mail that could not be sent goes out an hour later, and mails to users failing does not stop it", async () => {
  site.as_of = "2020-01-02";
  mailStatus = 500;
  await assert.rejects(checkSite(env));
  mailStatus = 200;
  await assert.rejects(worker.scheduled({}, env), /signals_today/);
  assert.equal(mails.filter((m) => /股票/.test(m.subject)).length, 1);
});

async function report(result, tweak = {}, key = pair.privateKey) {
  const part = (o) => b64url(new TextEncoder().encode(JSON.stringify(o)));
  const signed = part({ alg: "RS256", kid: "k1" }) + "." + part({ iss: "https://token.actions.githubusercontent.com", aud: API, exp: Date.now() / 1000 + 300,
    repository: REPO, workflow_ref: REPO + "/.github/workflows/daily-update.yml@refs/heads/main", ...tweak });
  const sig = b64url(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(signed)));
  return worker.fetch(new Request(API + "/ops/update", { method: "POST", headers: { Authorization: `Bearer ${signed}.${sig}`, "Content-Type": "application/json" }, body: JSON.stringify(result) }), env);
}

test("a failed update is mailed at once with its step, repeated failures are not, recovery is", async () => {
  const bad = { ok: false, step: "执行每日更新", run: "123" };
  assert.equal((await report({ ok: true, step: "", run: "122" })).status, 200);
  assert.equal(mails.length, 0);
  assert.equal((await report(bad)).status, 200);
  await report({ ...bad, run: "124" });
  assert.equal(mails.length, 1);
  assert.match(mails[0].text, /执行每日更新[^]*actions\/runs\/123/);
  await report({ ok: true, step: "", run: "125" });
  await report(bad);
  assert.equal(mails.length, 3);
  assert.match(mails[1].subject, /已恢复/);
});

test("only this repository's update workflow on main can report", async () => {
  const other = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
  const bad = { ok: false, step: "x", run: "1" };
  for (const t of [{ repository: "a/b" }, { aud: "x" }, { iss: "x" }, { exp: 1 }, { workflow_ref: REPO + "/.github/workflows/daily-update.yml@refs/heads/dev" }]) assert.equal((await report(bad, t)).status, 401);
  assert.equal((await report(bad, {}, other.privateKey)).status, 401);
  assert.equal((await worker.fetch(new Request(API + "/ops/update", { method: "POST" }), env)).status, 401);
  assert.equal(mails.length, 0);
});

test("the update starts at its two times only, and a refused token is mailed once", async () => {
  const at = (cron) => worker.scheduled({ cron }, env);
  await at("17 22 * * *");
  assert.equal(starts.length, 0, "nothing without a token");
  env.GITHUB_DISPATCH_TOKEN = "t";
  await at("17 22 * * *");
  await at("47 2 * * *");
  assert.equal(starts.length, 2);
  assert.ok(starts[0].url.endsWith(REPO + "/actions/workflows/daily-update.yml/dispatches"));
  assert.deepEqual(JSON.parse(starts[0].init.body), { ref: "main" });
  await at("23 * * * *").catch(() => {});
  assert.equal(starts.length, 2);
  mails = [];
  startStatus = 401;
  await at("17 22 * * *");
  await at("47 2 * * *");
  assert.equal(starts.length, 4, "a refused token is not tried again");
  assert.equal(mails.length, 1);
  assert.match(mails[0].text, /401/);
  startStatus = 503;
  await at("17 22 * * *");
  assert.equal(starts.length, 7, "GitHub trouble is tried three times");
  startStatus = 204;
  await at("47 2 * * *");
  assert.match(mails[1].subject, /已恢复/);
});

test("the start times are the same everywhere", () => {
  const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
  for (const c of UPDATE_CRONS) {
    assert.ok(read("../wrangler.jsonc").includes(`"${c}"`));
    assert.ok(read("../../.github/workflows/daily-update.yml").includes(`- cron: '${c}'`));
  }
});
