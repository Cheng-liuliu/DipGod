/* Read-only brokerage data through SnapTrade. Connections are always opened with
   connectionType "read", and nothing here can place an order. Holdings are
   fetched on request and never stored. */
import { HttpError, hmac, seal, unseal } from "./util.js";

const BASE = "https://api.snaptrade.com";

/* keys sorted at every level, no whitespace: the form SnapTrade signs */
export function canonical(v) {
  if (Array.isArray(v)) return "[" + v.map(canonical).join(",") + "]";
  if (v && typeof v === "object") {
    return "{" + Object.keys(v).sort().map((k) => JSON.stringify(k) + ":" + canonical(v[k])).join(",") + "}";
  }
  return JSON.stringify(v);
}

async function call(env, method, path, { user, body } = {}) {
  const query = new URLSearchParams({
    clientId: env.SNAPTRADE_CLIENT_ID, timestamp: String(Math.floor(Date.now() / 1000)), ...user
  }).toString();
  const signature = await hmac(env.SNAPTRADE_CONSUMER_KEY, canonical({ content: body || null, path, query }));
  const r = await fetch(BASE + path + "?" + query, {
    method, headers: { Signature: signature, ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? canonical(body) : undefined, signal: AbortSignal.timeout(20000)
  });
  if (!r.ok) {
    console.error("snaptrade", method, path, r.status);   // never the query: it carries the user secret
    throw new HttpError(r.status === 429 ? 429 : 502, r.status === 429 ? "broker_busy" : "broker_failed");
  }
  return r.json();
}

const creds = async (env, u) => ({ userId: u.id, userSecret: await unseal(env.APP_SECRET, u.broker_key) });

export async function connect(env, u, reconnect) {
  if (!u.broker_key) {
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE broker_key IS NOT NULL").first("n");
    if (n >= Number(env.SNAPTRADE_MAX_USERS || 5)) throw new HttpError(409, "broker_full");
    const made = await call(env, "POST", "/snapTrade/registerUser", { body: { userId: u.id } });
    u.broker_key = await seal(env.APP_SECRET, made.userSecret);
    await env.DB.prepare("UPDATE users SET broker_key = ? WHERE id = ?").bind(u.broker_key, u.id).run();
  }
  const body = { connectionType: "read", immediateRedirect: true, customRedirect: env.API_URL + "/portfolio/return" };
  if (reconnect) body.reconnect = reconnect;
  const out = await call(env, "POST", "/snapTrade/login", { user: await creds(env, u), body });
  if (!/^https:\/\/([a-z0-9-]+\.)*snaptrade\.com\//.test(out.redirectURI || "")) throw new HttpError(502, "broker_failed");
  return { url: out.redirectURI };
}

const num = (v) => (v == null || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));

export async function portfolio(env, u) {
  if (!u.broker_key) return { connections: [], accounts: [] };
  const user = await creds(env, u);
  const [conns, accts] = await Promise.all([
    call(env, "GET", "/authorizations", { user }), call(env, "GET", "/accounts/all", { user })]);
  const invest = (accts.results || []).filter((a) => a.kind === "investment").slice(0, 12);
  const accounts = await Promise.all(invest.map(async (a) => {
    const base = { name: a.display_name || "", number: a.masked_account_number || "", connection: a.connection_id };
    try {
      const p = await call(env, "GET", `/accounts/${encodeURIComponent(a.id)}/positions/all`, { user });
      return { ...base, as_of: (p.data_freshness || {}).as_of || null, positions: (p.results || []).map((x) => {
        const i = x.instrument || {};
        return { t: i.raw_symbol || i.symbol || "", n: i.description || "", kind: i.kind || "", units: num(x.units),
          px: num(x.price), cost: num(x.cost_basis), cur: x.currency || i.currency || null };
      }) };
    } catch (e) {
      return { ...base, failed: true, positions: [] };   // one broken account must not hide the others
    }
  }));
  return {
    connections: conns.map((c) => ({ id: c.id, disabled: !!c.disabled,
      name: (c.brokerage && (c.brokerage.display_name || c.brokerage.name)) || c.name || "" })),
    accounts
  };
}

export const disconnect = async (env, u, id) =>
  call(env, "DELETE", "/connection/" + encodeURIComponent(id), { user: await creds(env, u) });

export const forget = (env, u) => call(env, "DELETE", "/snapTrade/deleteUser", { user: { userId: u.id } });
