import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { beforeEach, test } from "node:test";
import { compose } from "../src/alerts.js";
import worker from "../src/index.js";
import { MAIL } from "../src/mail-text.js";
import { canonical } from "../src/snaptrade.js";
import { b64url, hmac, seal, unseal } from "../src/util.js";

const SITE = "https://dipgod.com", API = "https://api.dipgod.com";
let env, calls, reply;

/* the part of D1 the worker uses, on Node's own SQLite */
function d1() {
  const db = new DatabaseSync(":memory:");
  const dir = new URL("../migrations/", import.meta.url);
  db.exec("PRAGMA foreign_keys = ON;" + readdirSync(dir).sort().map((f) => readFileSync(new URL(f, dir), "utf8")).join("\n"));
  const prep = (q, args = []) => {
    // Node binds ?1 style by name
    const named = /\?\d/.test(q), a = named ? [Object.fromEntries(args.map((v, i) => ["?" + (i + 1), v]))] : args;
    assert.ok(args.length <= 100, "D1 allows at most 100 bound values");
    return {
      bind: (...xs) => prep(q, xs),
      first: async (col) => { const r = db.prepare(q).get(...a); return r ? (col ? r[col] : { ...r }) : null; },
      all: async () => ({ results: db.prepare(q).all(...a) }),
      run: async () => db.prepare(q).run(...a)
    };
  };
  return { raw: db, prepare: (q) => prep(q), batch: (xs) => Promise.all(xs.map((x) => x.run())) };
}

const SIG = { as_of: "2026-12-23", buy: { AAPL: { n: "Apple <Inc>", px: 200.5, chg: 1.2, k: ["strong"], i: 1 } }, sell: { TSLA: { n: "Tesla", px: 300, chg: -2, k: ["weak"], i: 0 } } };

beforeEach(() => {
  env = { DB: d1(), SITE_URL: SITE, API_URL: API, GOOGLE_CLIENT_ID: "cid", GOOGLE_CLIENT_SECRET: "gs", APP_SECRET: "app",
    RESEND_API_KEY: "rk", MAIL_FROM: "DipGod <alerts@dipgod.com>", MAIL_REPLY_TO: "contact@dipgod.com",
    SNAPTRADE_CLIENT_ID: "sc", SNAPTRADE_CONSUMER_KEY: "sk", SNAPTRADE_MAX_USERS: "1", BROKER: "on" };
  calls = [];
  reply = { "/data/signals_today.json": () => Response.json(SIG) };
  globalThis.fetch = async (url, init = {}) => {
    const u = new URL(url);
    calls.push({ u, init });
    const f = reply[u.pathname];
    if (!f) throw new Error("unexpected fetch " + url);
    return f(u, init);
  };
});

const req = (method, path, { cookie, body, origin = SITE } = {}) => worker.fetch(new Request(API + path, {
  method, headers: { ...(cookie ? { Cookie: cookie } : {}), ...(origin ? { Origin: origin } : {}), ...(body ? { "Content-Type": "application/json" } : {}) },
  body: body ? JSON.stringify(body) : undefined }), env);
const cookieOf = (res, name) => res.headers.getSetCookie().find((c) => c.startsWith("__Host-" + name + "=")).split(";")[0];

async function signIn(sub = "g1", email = "a@example.com", tweak = {}) {
  const go = await req("GET", "/auth/google");
  const url = new URL(go.headers.get("Location"));
  const claims = { iss: "https://accounts.google.com", aud: "cid", sub, email, email_verified: true,
    exp: Date.now() / 1000 + 600, nonce: url.searchParams.get("nonce"), ...tweak };
  reply["/token"] = () => Response.json({ id_token: "h." + b64url(new TextEncoder().encode(JSON.stringify(claims))) + ".s" });
  return req("GET", "/auth/google/callback?code=c&state=" + (tweak.state || url.searchParams.get("state")), { cookie: cookieOf(go, "dg_oauth") });
}
const session = async (...a) => cookieOf(await signIn(...a), "dg_session");
const json = async (r) => (await r).json();

test("sign-in creates one user, keeps only a hash of the session", async () => {
  const res = await signIn();
  assert.equal(res.status, 302);
  assert.equal(res.headers.get("Location"), SITE + "/app.html#/account");
  const set = res.headers.getSetCookie().find((c) => c.includes("dg_session"));
  assert.match(set, /HttpOnly/); assert.match(set, /Secure/); assert.match(set, /SameSite=Lax/);
  const cookie = cookieOf(res, "dg_session");
  assert.equal((await json(req("GET", "/me", { cookie }))).user.email, "a@example.com");
  assert.ok(!JSON.stringify(env.DB.raw.prepare("SELECT * FROM sessions").all()).includes(cookie.split("=")[1]));
  const fresh = async () => (await json(req("GET", "/me", { cookie }))).user.fresh;
  assert.equal(await fresh(), true);
  env.DB.raw.exec("UPDATE users SET created_at = created_at - 3600");
  assert.equal(await fresh(), false);
  await signIn("g1", "new@example.com");
  assert.deepEqual(env.DB.raw.prepare("SELECT email FROM users").all().map((x) => x.email), ["new@example.com"]);
});

test("sign-in rejects a wrong state, nonce, audience, expiry or unverified email", async () => {
  for (const t of [{ state: "x" }, { nonce: "x" }, { aud: "other" }, { exp: 1 }, { iss: "https://evil.test" }, { email_verified: false }]) {
    const r = await signIn("g1", "a@example.com", t);
    assert.ok(r.status >= 400, JSON.stringify(t));
    assert.ok(!r.headers.getSetCookie().some((c) => c.includes("dg_session")));
  }
  assert.equal((await req("GET", "/auth/google/callback?code=c&state=s")).status, 400);
});

test("signed-out and cross-site requests are refused", async () => {
  assert.equal((await json(req("GET", "/me"))).user, null);
  assert.equal((await req("POST", "/watchlist", { body: { add: ["AAPL"] } })).status, 401);
  assert.equal((await req("GET", "/portfolio")).status, 401);
  const cookie = await session();
  for (const origin of [null, "https://evil.test", "http://dipgod.com"]) {
    const r = await req("POST", "/watchlist", { cookie, origin, body: { add: ["AAPL"] } });
    assert.equal(r.status, 403);
    assert.equal(r.headers.get("Access-Control-Allow-Origin"), null);
  }
  assert.equal((await req("GET", "/constructor")).status, 404);
});

test("watchlist: per user, validated, capped", async () => {
  const a = await session("g1"), b = await session("g2", "b@example.com");
  assert.deepEqual((await json(req("POST", "/watchlist", { cookie: a, body: { add: ["AAPL", "BRK-B", "AAPL"] } }))).watchlist.sort(), ["AAPL", "BRK-B"]);
  assert.deepEqual((await json(req("POST", "/watchlist", { cookie: a, body: { remove: ["AAPL"] } }))).watchlist, ["BRK-B"]);
  assert.deepEqual((await json(req("GET", "/me", { cookie: b }))).user.watchlist, []);
  for (const add of [["a<b"], "AAPL", [1], ["X".repeat(13)]]) assert.equal((await req("POST", "/watchlist", { cookie: a, body: { add } })).status, 400);
  await req("POST", "/watchlist", { cookie: a, body: { add: Array.from({ length: 200 }, (_, i) => "T" + i) } });
  assert.equal((await json(req("GET", "/me", { cookie: a }))).user.watchlist.length, 200);
});

test("language: unset until chosen, then the same on every device", async () => {
  const a = await session("g1"), b = await session("g2", "b@example.com");
  const lang = async (cookie) => (await json(req("GET", "/me", { cookie }))).user.lang;
  assert.equal(await lang(a), null);
  await req("PUT", "/settings", { cookie: a, body: { lang: "ja" } });
  assert.equal(await lang(a), "ja");
  assert.equal(await lang(await session("g1")), "ja");        // another device
  assert.equal(await lang(b), null);
  await req("PUT", "/settings", { cookie: a, body: { lang: "en" } });
  assert.equal(await lang(a), "en");
  assert.equal((await req("PUT", "/settings", { cookie: a, body: { lang: "xx" } })).status, 400);
  assert.equal((await req("PUT", "/settings", { cookie: a, origin: "https://evil.test", body: { lang: "de" } })).status, 403);
  assert.equal(await lang(a), "en");
});

test("holdings: per user, validated, capped, gone with the account", async () => {
  const a = await session("g1"), b = await session("g2", "b@example.com");
  const post = (body, cookie = a) => req("POST", "/holdings", { cookie, body });
  const nvda = { t: "NVDA", units: 2.5, cost: 100 }, spy = { t: "SPY", units: 1, cost: null };
  assert.deepEqual((await json(post({ set: [nvda, spy] }))).holdings, [nvda, spy]);
  assert.deepEqual((await json(post({ set: [{ t: "NVDA", units: 4 }], remove: ["SPY"] }))).holdings, [{ t: "NVDA", units: 4, cost: null }]);
  assert.deepEqual((await json(req("GET", "/me", { cookie: b }))).user.holdings, []);
  for (const p of [null, {}, { t: "a<b", units: 1 }, { units: 1 }, { t: "A", units: 0 }, { t: "A", units: -1 }, { t: "A", units: "1" }, { t: "A", units: 1e13 }, { t: "A", units: 1, cost: 0 }, { t: "A", units: 1, cost: "x" }])
    assert.equal((await post({ set: [p] })).status, 400, JSON.stringify(p));
  assert.equal((await post({ set: "x" })).status, 400);
  await post({ set: Array.from({ length: 200 }, (_, i) => ({ t: "T" + i, units: 1 })) });
  const full = (await json(post({ set: [{ t: "NVDA", units: 9 }, { t: "NEW", units: 1 }] }))).holdings;
  assert.equal(full.length, 200);
  assert.equal(full.find((p) => p.t === "NVDA").units, 9);
  assert.ok(!full.some((p) => p.t === "NEW"));
  assert.equal((await req("DELETE", "/me", { cookie: a })).status, 200);
  assert.equal(env.DB.raw.prepare("SELECT COUNT(*) n FROM holdings").get().n, 0);
});

test("logout and expiry end the session", async () => {
  const a = await session(), b = await session();
  await req("POST", "/auth/logout", { cookie: a });
  assert.equal((await json(req("GET", "/me", { cookie: a }))).user, null);
  assert.ok((await json(req("GET", "/me", { cookie: b }))).user);
  env.DB.raw.exec("UPDATE sessions SET expires_at = 1");
  assert.equal((await json(req("GET", "/me", { cookie: b }))).user, null);
});

test("alerts: next close only, one email a day, matching stocks only, retried after failure", async () => {
  const a = await session("g1", "a@example.com"), b = await session("g2", "b@example.com");
  await req("POST", "/watchlist", { cookie: a, body: { add: ["AAPL", "TSLA", "MSFT"] } });
  await req("POST", "/watchlist", { cookie: b, body: { add: ["MSFT"] } });
  for (const c of [a, b]) await req("PUT", "/settings", { cookie: c, body: { alerts: true, lang: "de" } });
  const mails = [];
  let status = 200;
  reply["/emails/batch"] = (u, init) => { if (status === 200) mails.push(init); return new Response("{}", { status }); };
  await worker.scheduled({}, env);
  assert.equal(mails.length, 0, "signals already on the page are not mailed");
  reply["/data/signals_today.json"] = () => Response.json({ ...SIG, as_of: "2026-12-24" });
  status = 429;
  await assert.rejects(worker.scheduled({}, env));
  status = 200;
  await worker.scheduled({}, env);
  await worker.scheduled({}, env);
  assert.equal(mails.length, 1);
  const [m, ...rest] = JSON.parse(mails[0].body);
  assert.equal(rest.length, 0);
  assert.deepEqual(m.to, ["a@example.com"]);
  assert.match(m.subject, /^Neue Signale: AAPL, TSLA$/);
  assert.ok(m.html.includes("Apple &#60;Inc&#62;") && !m.html.includes("MSFT"));
  assert.ok(m.html.includes("/logos/AAPL.webp") && !m.html.includes("/logos/TSLA.webp"), "a letter stands in for a missing logo");
  assert.match(m.html, /24\. Dez\./);
  assert.match(m.text, /AAPL {2}Apple <Inc> {2}200,50\s\$ {2}\+1,20\s%/);
  assert.ok(mails[0].headers["Idempotency-Key"].startsWith("2026-12-24/"));

  const link = new URL(m.headers["List-Unsubscribe"].slice(1, -1)), path = link.pathname + link.search;
  await req("GET", path, { origin: null });
  assert.equal((await json(req("GET", "/me", { cookie: a }))).user.alerts, true, "opening the link changes nothing");
  assert.equal((await req("POST", path.replace(/.$/, "!"), { origin: null })).status, 400);
  assert.equal((await req("POST", path, { origin: null })).status, 200);
  assert.equal((await json(req("GET", "/me", { cookie: a }))).user.alerts, false);
});

test("alerts start on for a new account, from the next close, and stay off once turned off", async () => {
  const on = async (cookie) => (await json(req("GET", "/me", { cookie }))).user.alerts;
  const a = await session("g1");
  assert.equal(await on(a), true);
  await req("POST", "/watchlist", { cookie: a, body: { add: ["AAPL"] } });
  let mails = 0;
  reply["/emails/batch"] = () => { mails++; return new Response("{}"); };
  await worker.scheduled({}, env);
  assert.equal(mails, 0, "signals already on the page are not mailed");
  await session("g1");
  reply["/data/signals_today.json"] = () => Response.json({ ...SIG, as_of: "2026-12-24" });
  await worker.scheduled({}, env);
  assert.equal(mails, 1);
  await req("PUT", "/settings", { cookie: a, body: { alerts: false } });
  assert.equal(await on(await session("g1")), false, "signing in again does not turn them back on");
  reply["/data/signals_today.json"] = () => { throw new Error("down"); };
  assert.equal(await on(await session("g2", "b@example.com")), true, "sign-in works without the signal file");
});

test("settings saved at the same moment do not undo each other", async () => {
  const cookie = await session();
  await req("PUT", "/settings", { cookie, body: { alerts: false } });
  await Promise.all([{ alerts: true }, { lang: "ja" }, { up: "green" }].map((body) => req("PUT", "/settings", { cookie, body })));
  const { alerts, lang, up } = (await json(req("GET", "/me", { cookie }))).user;
  assert.deepEqual({ alerts, lang, up }, { alerts: true, lang: "ja", up: "green" });
});

test("up colour: kept with the account, and used in the emails", async () => {
  const a = await session("g1"), up = async (cookie) => (await json(req("GET", "/me", { cookie }))).user.up;
  assert.equal(await up(a), null);
  await req("PUT", "/settings", { cookie: a, body: { up: "red" } });
  await req("PUT", "/settings", { cookie: a, body: { lang: "de" } });
  assert.equal(await up(await session("g1")), "red");
  assert.equal((await req("PUT", "/settings", { cookie: a, body: { up: "blue" } })).status, 400);
  const badge = (user) => /background:(#\w+);color:#fff;font-size:12px/.exec(compose(env, { email: "a@example.com", ...user }, ["AAPL"], SIG, "u").html)[1];
  const buy = Object.hasOwn(SIG.buy, "AAPL"), GREEN = "#00871c", RED = "#d93a00";
  for (const [user, red] of [[{ lang: "en" }, false], [{ lang: "ja" }, true], [{ lang: "zh-TW" }, true], [{ lang: "ja", up_color: "green" }, false], [{ lang: "en", up_color: "red" }, true]])
    assert.equal(badge(user), red === buy ? RED : GREEN, JSON.stringify(user));
});

test("alerts reach every user when there are more than one batch", async () => {
  const add = env.DB.raw.prepare("INSERT INTO users (id, google_sub, email, alerts, created_at) VALUES (?, ?, ?, 1, 0)");
  const watch = env.DB.raw.prepare("INSERT INTO watchlist VALUES (?, 'AAPL', 0)");
  for (let i = 0; i < 205; i++) { add.run("u" + i, "s" + i, i + "@example.com"); watch.run("u" + i); }
  const to = [];
  reply["/emails/batch"] = (u, init) => { to.push(...JSON.parse(init.body).map((m) => m.to[0])); return Response.json({}); };
  await worker.scheduled({}, env);
  assert.equal(new Set(to).size, 205); assert.equal(to.length, 205);
});

test("broker: signed as documented, read-only, secret encrypted, capped, deletable", async () => {
  assert.equal(canonical({ query: "clientId=YOUR_CLIENT_ID&timestamp=1715123456", path: "/symbols", content: { substring: "AAPL" } }),
    '{"content":{"substring":"AAPL"},"path":"/symbols","query":"clientId=YOUR_CLIENT_ID&timestamp=1715123456"}');
  const a = await session("g1"), b = await session("g2", "b@example.com");
  reply["/snapTrade/registerUser"] = () => Response.json({ userId: "x", userSecret: "top-secret" });
  reply["/snapTrade/login"] = () => Response.json({ redirectURI: "https://app.snaptrade.com/x?token=1" });
  assert.equal((await json(req("POST", "/portfolio/connect", { cookie: a, body: {} }))).url, "https://app.snaptrade.com/x?token=1");
  const login = calls.at(-1);
  assert.equal(JSON.parse(login.init.body).connectionType, "read");
  assert.equal(login.u.searchParams.get("userSecret"), "top-secret");
  assert.equal(login.init.headers.Signature, await hmac("sk", canonical({ content: JSON.parse(login.init.body), path: login.u.pathname, query: login.u.search.slice(1) })));
  assert.ok(!JSON.stringify(env.DB.raw.prepare("SELECT * FROM users").all()).includes("top-secret"));
  assert.equal((await req("POST", "/portfolio/connect", { cookie: b, body: {} })).status, 409);

  reply["/authorizations"] = () => Response.json([{ id: "c1", disabled: false, brokerage: { display_name: "Alpaca" } }]);
  reply["/accounts/all"] = () => Response.json({ results: [{ kind: "investment", id: "a1", connection_id: "c1", masked_account_number: "****1" },
    { kind: "investment", id: "a2", connection_id: "c1" }, { kind: "mortgage", id: "a3" }] });
  reply["/accounts/a1/positions/all"] = () => Response.json({ results: [{ instrument: { kind: "stock", raw_symbol: "AAPL" }, units: "2.5", price: "200", cost_basis: null, currency: "USD" }], data_freshness: { as_of: "x" } });
  reply["/accounts/a2/positions/all"] = () => new Response("", { status: 503 });
  const p = await json(req("GET", "/portfolio", { cookie: a }));
  assert.equal(p.accounts.length, 2);
  assert.deepEqual(p.accounts[0].positions[0], { t: "AAPL", n: "", kind: "stock", units: 2.5, px: 200, cost: null, cur: "USD" });
  assert.equal(p.accounts[1].failed, true);
  assert.deepEqual(await json(req("GET", "/portfolio", { cookie: b })), { connections: [], accounts: [] });

  reply["/snapTrade/deleteUser"] = () => new Response("", { status: 500 });
  assert.equal((await req("DELETE", "/me", { cookie: a })).status, 502);
  assert.ok((await json(req("GET", "/me", { cookie: a }))).user, "account is kept when the broker side fails");
  env.BROKER = "off";
  assert.equal((await json(req("GET", "/me"))).features.broker, false);
  assert.equal((await req("GET", "/portfolio", { cookie: a })).status, 503);
  reply["/snapTrade/deleteUser"] = () => Response.json({});
  assert.equal((await req("DELETE", "/me", { cookie: a })).status, 200);
  assert.equal(env.DB.raw.prepare("SELECT COUNT(*) AS n FROM users").get().n, 1);
});

test("nothing optional is offered until its keys exist", async () => {
  delete env.RESEND_API_KEY; delete env.SNAPTRADE_CLIENT_ID;
  const cookie = await session();
  assert.deepEqual((await json(req("GET", "/me"))).features, { signin: true, alerts: false, broker: false });
  assert.equal((await req("PUT", "/settings", { cookie, body: { alerts: true } })).status, 503);
  assert.equal((await req("GET", "/portfolio", { cookie })).status, 503);
  await worker.scheduled({}, env);
});

test("encryption round-trips and every language has the same copy", async () => {
  assert.equal(await unseal("k", await seal("k", "héllo")), "héllo");
  await assert.rejects(seal("k", "x").then((s) => unseal("other", s)));
  assert.equal(Object.keys(MAIL).length, 8);
  for (const m of Object.values(MAIL)) {
    assert.deepEqual(Object.keys(m), Object.keys(MAIL.en));
    assert.ok(m.subject.includes("{names}") && m.intro.includes("{date}"));
  }
});
