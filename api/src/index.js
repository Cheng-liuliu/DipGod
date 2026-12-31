/* DipGod API: sign-in, watchlist, hand-entered holdings, alert settings, read-only brokerage holdings.
   The site itself stays static; everything that needs an account lives here. */
import * as google from "./google.js";
import * as broker from "./snaptrade.js";
import { sendAlerts, todaysSignals, unsubscribeUrl } from "./alerts.js";
import { MAIL } from "./mail-text.js";
import { UPDATE_CRONS } from "./trigger.js";
import { checkSite, startOnTime, updateResult } from "./watch.js";
import { HttpError, cookies, same, sha256, token } from "./util.js";

const DAY = 86400;
const SESSION_DAYS = 30;
const MAX_TICKERS = 200;
const TICKER = /^[A-Z0-9][A-Z0-9.\-]{0,11}$/;

const now = () => Math.floor(Date.now() / 1000);
const isLocal = (env) => env.API_URL.startsWith("http://");
// the __Host- prefix ties the cookie to this host over HTTPS; browsers refuse it on plain localhost
const cookieName = (env, name) => (isLocal(env) ? name : "__Host-" + name);
const setCookie = (env, name, value, maxAge) =>
  `${cookieName(env, name)}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${isLocal(env) ? "" : "; Secure"}`;

const brokerKeys = (env) => !!(env.SNAPTRADE_CLIENT_ID && env.SNAPTRADE_CONSUMER_KEY);
const features = (env) => ({
  signin: !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.APP_SECRET),
  alerts: !!env.RESEND_API_KEY,
  broker: env.BROKER === "on" && brokerKeys(env)
});

function redirect(url, ...set) {
  const h = new Headers({ Location: url, "Cache-Control": "no-store" });
  set.forEach((c) => h.append("Set-Cookie", c));
  return new Response(null, { status: 302, headers: h });
}

function html(env, title, body, status = 200) {
  return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} | DipGod</title>
<style>body{font:16px/1.6 -apple-system,"Segoe UI",sans-serif;max-width:34rem;margin:15vh auto;padding:0 20px;color:#16171a}button{font:inherit;padding:8px 16px;border:1px solid #1f5bff;border-radius:3px;background:#1f5bff;color:#fff;cursor:pointer}a{color:inherit}</style>
<h1 style="font-size:22px">${title}</h1>${body}<p><a href="${env.SITE_URL}/">DipGod</a></p>`, {
    status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'" } });
}

async function body(req) {
  if (!(req.headers.get("Content-Type") || "").startsWith("application/json")) throw new HttpError(415, "json_only");
  const raw = await req.text();
  if (raw.length > 20000) throw new HttpError(413, "too_large");
  try {
    const v = JSON.parse(raw);
    if (v && typeof v === "object") return v;
  } catch (e) { /* falls through */ }
  throw new HttpError(400, "bad_json");
}

async function currentUser(req, env) {
  const t = cookies(req)[cookieName(env, "dg_session")];
  if (!t) return null;
  return env.DB.prepare("SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?")
    .bind(await sha256(t), now()).first();
}

async function watchlist(env, id) {
  const { results } = await env.DB.prepare("SELECT ticker FROM watchlist WHERE user_id = ? ORDER BY added_at DESC, ticker").bind(id).all();
  return results.map((r) => r.ticker);
}

async function holdings(env, id) {
  const { results } = await env.DB.prepare("SELECT ticker t, units, cost FROM holdings WHERE user_id = ? ORDER BY added_at DESC, ticker").bind(id).all();
  return results;
}

async function me(env, u) {
  const out = { features: features(env), user: null };
  if (u) out.user = { id: u.id, email: u.email, lang: u.lang_set ? u.lang : null, up: u.up_color, alerts: !!u.alerts, fresh: u.created_at > now() - 600, broker: !!u.broker_key, watchlist: await watchlist(env, u.id), holdings: await holdings(env, u.id) };
  return out;
}

const tickers = (v) => {
  if (v == null) return [];
  if (!Array.isArray(v) || v.length > MAX_TICKERS || !v.every((t) => typeof t === "string" && TICKER.test(t))) throw new HttpError(400, "bad_ticker");
  return [...new Set(v)];
};

const amount = (n) => typeof n === "number" && n > 0 && n <= 1e12;
const positions = (v) => {
  if (v == null) return [];
  if (!Array.isArray(v) || !v.every((p) => p && amount(p.units) && (p.cost == null || amount(p.cost)))) throw new HttpError(400, "bad_position");
  tickers(v.map((p) => p.t));
  return v;
};

/* ------------------------------------------------------------------ routes */
const open = {
  "GET /me": async ({ env, user }) => me(env, user),

  "GET /auth/google": async ({ env }) => {
    if (!features(env).signin) throw new HttpError(503, "not_configured");
    const s = await google.start(env);
    return redirect(s.url, setCookie(env, "dg_oauth", s.cookie, 600));
  },

  "GET /auth/google/callback": async ({ req, env, url }) => {
    const clear = setCookie(env, "dg_oauth", "", 0);
    const back = env.SITE_URL + "/app.html#/account";
    if (url.searchParams.get("error")) return redirect(back, clear);          // the person pressed Cancel
    let who;
    try {
      who = await google.finish(env, url.searchParams, cookies(req)[cookieName(env, "dg_oauth")]);
    } catch (e) {
      if (!(e instanceof HttpError)) throw e;
      const page = html(env, "Sign-in did not finish", `<p>Please <a href="${env.API_URL}/auth/google">try again</a>.</p>`, e.status);
      page.headers.append("Set-Cookie", clear);
      return page;
    }
    // email alerts start on for a new account; an existing one keeps what the person chose
    const id = crypto.randomUUID();
    const u = await env.DB.prepare(
      `INSERT INTO users (id, google_sub, email, alerts, created_at) VALUES (?, ?, ?, 1, ?)
       ON CONFLICT (google_sub) DO UPDATE SET email = excluded.email RETURNING id`)
      .bind(id, who.sub, who.email, now()).first();
    if (u.id === id) await env.DB.prepare("UPDATE users SET last_alert = ? WHERE id = ?").bind(await latestClose(env), id).run();
    const t = token();
    await env.DB.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)")
      .bind(await sha256(t), u.id, now() + SESSION_DAYS * DAY).run();
    return redirect(back, clear, setCookie(env, "dg_session", t, SESSION_DAYS * DAY));
  },

  "GET /portfolio/return": async ({ env }) => redirect(env.SITE_URL + "/app.html#/mine"),

  /* mail scanners open links, so GET only asks; the POST is what unsubscribes */
  "GET /unsubscribe": async ({ env, url }) => {
    const u = url.searchParams.get("u") || "", s = url.searchParams.get("s") || "";
    if (!(await validUnsub(env, u, s))) return html(env, "This link is not valid", "<p>Turn alerts off on the Account page instead.</p>", 400);
    return html(env, "Stop email alerts?", `<form method="post" action="/unsubscribe?u=${u}&amp;s=${s}"><button>Unsubscribe</button></form>`);
  },
  "POST /unsubscribe": async ({ env, url }) => {
    const u = url.searchParams.get("u") || "";
    if (!(await validUnsub(env, u, url.searchParams.get("s") || ""))) return html(env, "This link is not valid", "", 400);
    await env.DB.prepare("UPDATE users SET alerts = 0 WHERE id = ?").bind(u).run();
    return html(env, "Email alerts are off", "<p>You can turn them on again on the Account page.</p>");
  }
};

/* alerts start from the next close: today's signals are already on the page */
async function latestClose(env) {
  try { return (await todaysSignals(env)).as_of; } catch (e) { console.error(String(e)); return null; }
}

async function validUnsub(env, u, s) {
  if (!/^[0-9a-f-]{36}$/.test(u)) return false;
  return same(new URL(await unsubscribeUrl(env, u)).searchParams.get("s"), s);
}

const signedIn = {
  "POST /auth/logout": async ({ req, env }) => {
    await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256(cookies(req)[cookieName(env, "dg_session")])).run();
    return Response.json({ ok: true }, { headers: { "Set-Cookie": setCookie(env, "dg_session", "", 0) } });
  },

  "POST /watchlist": async ({ req, env, user }) => {
    const b = await body(req), add = tickers(b.add), remove = tickers(b.remove);
    const run = [
      ...remove.map((t) => env.DB.prepare("DELETE FROM watchlist WHERE user_id = ? AND ticker = ?").bind(user.id, t)),
      // the count sits inside the insert, so parallel requests cannot pass the limit
      ...add.map((t) => env.DB.prepare(
        `INSERT INTO watchlist (user_id, ticker, added_at) SELECT ?1, ?2, ?3
         WHERE (SELECT COUNT(*) FROM watchlist WHERE user_id = ?1) < ${MAX_TICKERS} ON CONFLICT DO NOTHING`).bind(user.id, t, now()))];
    if (run.length) await env.DB.batch(run);
    return { watchlist: await watchlist(env, user.id) };
  },

  "POST /holdings": async ({ req, env, user }) => {
    const b = await body(req), set = positions(b.set), remove = tickers(b.remove);
    const run = [
      ...remove.map((t) => env.DB.prepare("DELETE FROM holdings WHERE user_id = ? AND ticker = ?").bind(user.id, t)),
      ...set.map((p) => env.DB.prepare(
        `INSERT INTO holdings (user_id, ticker, units, cost, added_at) SELECT ?1, ?2, ?3, ?4, ?5
         WHERE (SELECT COUNT(*) FROM holdings WHERE user_id = ?1) < ${MAX_TICKERS}
            OR EXISTS (SELECT 1 FROM holdings WHERE user_id = ?1 AND ticker = ?2)
         ON CONFLICT DO UPDATE SET units = excluded.units, cost = excluded.cost`).bind(user.id, p.t, p.units, p.cost ?? null, now()))];
    if (run.length) await env.DB.batch(run);
    return { holdings: await holdings(env, user.id) };
  },

  "PUT /settings": async ({ req, env, user }) => {
    const b = await body(req);
    // only what was sent is written: the site saves several settings at the same moment
    const set = {};
    if (b.lang !== undefined) {
      if (!Object.hasOwn(MAIL, b.lang)) throw new HttpError(400, "bad_lang");
      set.lang = b.lang;
      set.lang_set = 1;
    }
    if (b.up !== undefined) {
      if (b.up !== "green" && b.up !== "red") throw new HttpError(400, "bad_up");
      set.up_color = b.up;
    }
    if (b.alerts !== undefined) {
      if (typeof b.alerts !== "boolean") throw new HttpError(400, "bad_alerts");
      if (b.alerts && !features(env).alerts) throw new HttpError(503, "not_configured");
      if (b.alerts && !user.alerts) set.last_alert = await latestClose(env) || user.last_alert;
      set.alerts = b.alerts ? 1 : 0;
    }
    const cols = Object.keys(set);
    if (cols.length) await env.DB.prepare(`UPDATE users SET ${cols.map((c) => c + " = ?").join(", ")} WHERE id = ?`).bind(...cols.map((c) => set[c]), user.id).run();
    Object.assign(user, set);
    return { alerts: !!user.alerts, lang: user.lang_set ? user.lang : null, up: user.up_color };
  },

  "GET /portfolio": async ({ env, user }) => { needBroker(env); return broker.portfolio(env, user); },

  "POST /portfolio/connect": async ({ req, env, user }) => {
    needBroker(env);
    const id = (await body(req)).reconnect;
    if (id !== undefined && !UUID.test(id)) throw new HttpError(400, "bad_id");
    return broker.connect(env, user, id);
  },

  "POST /portfolio/disconnect": async ({ req, env, user }) => {
    needBroker(env);
    const id = (await body(req)).id;
    if (!UUID.test(id || "") || !user.broker_key) throw new HttpError(400, "bad_id");
    await broker.disconnect(env, user, id);
    return { ok: true };
  },

  "DELETE /me": async ({ env, user }) => {
    // brokerage data goes first: if that fails, the account stays and the person can retry
    // (works with the feature switched off too, so nobody is stuck with an account)
    if (user.broker_key) { if (!brokerKeys(env)) throw new HttpError(503, "not_configured"); await broker.forget(env, user); }
    await env.DB.batch(["DELETE FROM sessions WHERE user_id = ?", "DELETE FROM watchlist WHERE user_id = ?", "DELETE FROM holdings WHERE user_id = ?", "DELETE FROM users WHERE id = ?"]
      .map((q) => env.DB.prepare(q).bind(user.id)));
    return Response.json({ ok: true }, { headers: { "Set-Cookie": setCookie(env, "dg_session", "", 0) } });
  }
};
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const needBroker = (env) => { if (!features(env).broker) throw new HttpError(503, "not_configured"); };

async function handle(req, env) {
  const url = new URL(req.url), key = req.method + " " + url.pathname;
  const fromSite = req.headers.get("Origin") === env.SITE_URL;
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: fromSite ? {
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400" } : {} });
  }
  if (key === "POST /ops/update") return updateResult(req, env, body);      // signed by GitHub, no cookie involved
  const route = Object.hasOwn(open, key) ? open[key] : Object.hasOwn(signedIn, key) ? signedIn[key] : null;
  if (!route) throw new HttpError(404, "not_found");
  // cookies ride along on any request, so changes must come from our own pages
  if (req.method !== "GET" && key !== "POST /unsubscribe" && !fromSite) throw new HttpError(403, "bad_origin");
  const user = key === "GET /me" || route === signedIn[key] ? await currentUser(req, env) : null;
  if (route === signedIn[key] && !user) throw new HttpError(401, "signed_out");
  return route({ req, env, url, user });
}

export default {
  async fetch(req, env) {
    let res;
    try {
      const out = await handle(req, env);
      res = out instanceof Response ? out : Response.json(out);
    } catch (e) {
      if (!(e instanceof HttpError)) console.error(e && e.stack || e);
      res = Response.json({ error: e instanceof HttpError ? e.code : "server_error" }, { status: e instanceof HttpError ? e.status : 500 });
    }
    res.headers.set("Vary", "Origin");
    res.headers.set("X-Content-Type-Options", "nosniff");
    if (!res.headers.has("Cache-Control")) res.headers.set("Cache-Control", "no-store");
    if (req.headers.get("Origin") === env.SITE_URL) {
      res.headers.set("Access-Control-Allow-Origin", env.SITE_URL);
      res.headers.set("Access-Control-Allow-Credentials", "true");
    }
    return res;
  },

  async scheduled(event, env) {
    if (UPDATE_CRONS.includes(event.cron)) { console.log(JSON.stringify(await startOnTime(env))); return; }
    await env.DB.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(now()).run();
    // one failing must not keep the other from running
    const done = await Promise.allSettled([sendAlerts(env), checkSite(env)]);
    console.log(JSON.stringify(done.map((d) => d.value ?? String(d.reason))));
    const bad = done.find((d) => d.status === "rejected");
    if (bad) throw bad.reason;
  }
};
