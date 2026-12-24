/* One email per user and trading day, only when a watched stock has a new signal.
   The nightly build publishes the signals; the hourly cron picks them up. */
import { escapeHtml, hmac, sha256 } from "./util.js";
import { MAIL } from "./mail-text.js";

const BATCH = 90;           // D1 takes at most 100 bound values, Resend 100 emails per call
const MAX_ROUNDS = 20;

export async function todaysSignals(env) {
  const r = await fetch(env.SITE_URL + "/data/signals_today.json", { signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error("signals_today " + r.status);
  const s = await r.json();
  if (!/^\d{4}-\d\d-\d\d$/.test(s.as_of || "") || !s.buy || !s.sell) throw new Error("signals_today malformed");
  return s;
}

export async function unsubscribeUrl(env, id) {
  return `${env.API_URL}/unsubscribe?u=${id}&s=${await sha256(await hmac(env.APP_SECRET, "unsub:" + id))}`;
}

export function compose(env, user, tickers, sig, unsub) {
  const m = MAIL[user.lang] || MAIL.en;
  const pick = (side) => tickers.filter((t) => Object.hasOwn(sig[side], t)).map((t) => ({ t, ...sig[side][t] }));
  const buy = pick("buy"), sell = pick("sell");
  if (!buy.length && !sell.length) return null;
  const pct = (v) => (v == null ? "" : (v > 0 ? "+" : "") + v.toFixed(2) + "%");
  const link = (t) => `${env.SITE_URL}/app.html#/mine?s=${encodeURIComponent(t)}`;
  const groups = [[m.buy, buy, "#15803d"], [m.sell, sell, "#d1381c"]].filter((g) => g[1].length);
  const names = [...new Set([...buy, ...sell].map((x) => x.t))];
  const subject = m.subject.replace("{names}", names.slice(0, 4).join(", ") + (names.length > 4 ? " +" + (names.length - 4) : ""));
  const text = [m.intro.replace("{date}", sig.as_of), "",
    ...groups.flatMap(([h, xs]) => [h, ...xs.map((x) => `  ${x.t}  ${x.n}  ${x.px ?? ""}  ${pct(x.chg)}`), ""]),
    env.SITE_URL + "/app.html#/mine", "", m.disc, `${m.unsub}: ${unsub}`].join("\n");
  const html = `<div style="font:15px/1.6 -apple-system,Segoe UI,sans-serif;color:#16171a;max-width:560px">
<p>${escapeHtml(m.intro.replace("{date}", sig.as_of))}</p>` + groups.map(([h, xs, c]) =>
    `<p style="margin:20px 0 6px;font-weight:600;color:${c}">${escapeHtml(h)}</p><table style="width:100%;border-collapse:collapse">` +
    xs.map((x) => `<tr style="border-top:1px solid #e5e5e5"><td style="padding:8px 0"><a href="${escapeHtml(link(x.t))}" style="color:#16171a"><b>${escapeHtml(x.t)}</b></a> ${escapeHtml(x.n || "")}</td><td style="padding:8px 0;text-align:right;white-space:nowrap">${x.px ?? ""} ${pct(x.chg)}</td></tr>`).join("") + "</table>").join("") +
    `<p style="margin:24px 0 0"><a href="${env.SITE_URL}/app.html#/mine" style="color:#16171a">${escapeHtml(m.open)}</a></p>
<p style="margin:24px 0 0;font-size:12px;color:#777">${escapeHtml(m.disc)}<br>${escapeHtml(m.why)} <a href="${escapeHtml(unsub)}" style="color:#777">${escapeHtml(m.unsub)}</a></p></div>`;
  return { from: env.MAIL_FROM, to: [user.email], reply_to: env.MAIL_REPLY_TO, subject, text, html,
    headers: { "List-Unsubscribe": `<${unsub}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } };
}

export async function sendAlerts(env) {
  if (!env.RESEND_API_KEY) return { skipped: "no key" };
  const sig = await todaysSignals(env);
  let sent = 0, checked = 0;
  for (let round = 0; round < MAX_ROUNDS; round++) {
    const { results: users } = await env.DB.prepare(
      "SELECT id, email, lang FROM users WHERE alerts = 1 AND (last_alert IS NULL OR last_alert < ?) ORDER BY id LIMIT ?")
      .bind(sig.as_of, BATCH).all();
    if (!users.length) break;
    const marks = users.map(() => "?").join(",");
    const { results: rows } = await env.DB.prepare(
      `SELECT user_id, ticker FROM watchlist WHERE user_id IN (${marks}) ORDER BY ticker`).bind(...users.map((u) => u.id)).all();
    const mails = [], who = [];
    for (const u of users) {
      const m = compose(env, u, rows.filter((r) => r.user_id === u.id).map((r) => r.ticker), sig, await unsubscribeUrl(env, u.id));
      if (m) { mails.push(m); who.push(u.id); }
    }
    if (mails.length) {
      const r = await fetch("https://api.resend.com/emails/batch", {
        method: "POST", signal: AbortSignal.timeout(30000),
        headers: { Authorization: "Bearer " + env.RESEND_API_KEY, "Content-Type": "application/json",
          // a rerun after a crash repeats the same batch: Resend then sends nothing twice
          "Idempotency-Key": sig.as_of + "/" + await sha256(who.join()) },
        body: JSON.stringify(mails)
      });
      // users stay unmarked, so the next hourly run tries again
      if (!r.ok) {
        const why = (await r.text()).slice(0, 200);
        // same batch, but prices changed since: the first attempt did go out
        if (r.status !== 409 || !why.includes("invalid_idempotent_request")) throw new Error("resend " + r.status + " " + why);
      }
      sent += mails.length;
    }
    await env.DB.prepare(`UPDATE users SET last_alert = ? WHERE id IN (${marks})`).bind(sig.as_of, ...users.map((u) => u.id)).run();
    checked += users.length;
  }
  return { as_of: sig.as_of, checked, sent };
}
