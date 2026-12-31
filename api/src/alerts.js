/* One email per user and trading day, only when a watched stock has a new signal.
   The nightly build publishes the signals; the hourly cron picks them up. */
import { escapeHtml, hmac, sha256 } from "./util.js";
import { MAIL } from "./mail-text.js";

const BATCH = 90;           // D1 takes at most 100 bound values, Resend 100 emails per call
const MAX_ROUNDS = 20;
const GREEN = "#00871c", RED = "#d93a00", MUTED = "#6b6d73";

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
  const lang = MAIL[user.lang] ? user.lang : "en";
  // the choice from the settings, else the habit of the language, as on the site
  const red = user.up_color ? user.up_color === "red" : /^(ja|zh)/.test(lang), BUY = red ? RED : GREEN, SELL = red ? GREEN : RED;
  const usd = (v) => (v == null ? "" : new Intl.NumberFormat(lang, { style: "currency", currency: "USD", currencyDisplay: "narrowSymbol" }).format(v));
  const pct = (v) => (v == null ? "" : new Intl.NumberFormat(lang, { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: "exceptZero" }).format(v / 100));
  const day = new Intl.DateTimeFormat(lang, { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(sig.as_of + "T00:00:00Z"));
  const link = (t) => `${env.SITE_URL}/app.html#/mine?s=${encodeURIComponent(t)}`;
  const groups = [[m.buy, buy, BUY, "B"], [m.sell, sell, SELL, "S"]].filter((g) => g[1].length);
  const names = [...new Set([...buy, ...sell].map((x) => x.t))];
  const subject = m.subject.replace("{names}", names.slice(0, 4).join(", ") + (names.length > 4 ? " +" + (names.length - 4) : ""));
  const nameOf = (x) => (x.n && x.n !== x.t ? x.n : "");
  const text = [m.intro.replace("{date}", day), "",
    ...groups.flatMap(([h, xs]) => [h, ...xs.map((x) => "  " + [x.t, nameOf(x), usd(x.px), pct(x.chg)].filter(Boolean).join("  ")), ""]),
    env.SITE_URL + "/app.html#/mine", "", m.disc, `${m.unsub}: ${unsub}`].join("\n");
  /* mail apps ignore stylesheets and flex, so: tables and inline styles */
  const row = (x) => {
    const a = (inner) => `<a href="${escapeHtml(link(x.t))}" style="color:#16171a;text-decoration:none">${inner}</a>`;
    const icon = x.i
      ? `<img src="${env.SITE_URL}/assets/logos/${encodeURIComponent(x.t)}.webp" alt="" width="36" height="36" style="display:block;width:36px;height:36px;border:0;border-radius:6px">`
      : `<span style="display:block;width:36px;height:36px;border-radius:6px;background:#f0f0f1;color:#6b6d73;font-weight:600;line-height:36px;text-align:center">${escapeHtml(x.t.charAt(0))}</span>`;
    const name = nameOf(x), chg = x.chg > 0 ? BUY : x.chg < 0 ? SELL : MUTED;
    return `<tr><td width="36" style="padding:12px 12px 12px 0;border-top:1px solid #ececee">${a(icon)}</td>` +
      `<td style="padding:12px 12px 12px 0;border-top:1px solid #ececee">${a(`<b style="font-weight:600">${escapeHtml(x.t)}</b>${name ? `<br><span style="font-size:13px;color:${MUTED}">${escapeHtml(name)}</span>` : ""}`)}</td>` +
      `<td align="right" style="padding:12px 0;border-top:1px solid #ececee;white-space:nowrap"><b style="font-weight:600">${escapeHtml(usd(x.px))}</b><br><span style="font-size:13px;color:${chg}">${escapeHtml(pct(x.chg))}</span></td></tr>`;
  };
  const table = '<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;font:inherit"';
  const html = `<div lang="${lang}" style="max-width:520px;margin:0 auto;font:15px/1.45 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#16171a">` +
    `${table}><tr><td width="28" style="padding:4px 10px 4px 0"><img src="${env.SITE_URL}/assets/touch-icon.png" alt="" width="28" height="28" style="display:block;border:0;border-radius:5px"></td>` +
    `<td style="font-size:17px;font-weight:700">DipGod</td><td align="right" style="color:${MUTED}">${escapeHtml(day)}</td></tr></table>` +
    groups.map(([h, xs, c, k]) => `${table}><tr><td colspan="3" style="padding:28px 0 12px;font-size:17px;font-weight:600">` +
      `<span style="display:inline-block;width:22px;height:22px;margin-right:8px;border-radius:50%;background:${c};color:#fff;font-size:12px;font-weight:700;line-height:22px;text-align:center">${k}</span>${escapeHtml(h)}</td></tr>` +
      xs.map(row).join("") + "</table>").join("") +
    `<p style="margin:28px 0 0"><a href="${env.SITE_URL}/app.html#/mine" style="display:block;padding:13px 20px;border-radius:6px;background:#1f5bff;color:#fff;font-weight:600;text-align:center;text-decoration:none">${escapeHtml(m.open)}</a></p>` +
    `<p style="margin:24px 0 0;font-size:12px;line-height:1.6;color:${MUTED}">${escapeHtml(m.disc)}<br>${escapeHtml(m.why)} <a href="${escapeHtml(unsub)}" style="color:${MUTED}">${escapeHtml(m.unsub)}</a></p></div>`;
  return { from: env.MAIL_FROM, to: [user.email], reply_to: env.MAIL_REPLY_TO, subject, text, html,
    headers: { "List-Unsubscribe": `<${unsub}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } };
}

export async function sendAlerts(env) {
  if (!env.RESEND_API_KEY) return { skipped: "no key" };
  const sig = await todaysSignals(env);
  let sent = 0, checked = 0;
  for (let round = 0; round < MAX_ROUNDS; round++) {
    const { results: users } = await env.DB.prepare(
      "SELECT id, email, lang, up_color FROM users WHERE alerts = 1 AND (last_alert IS NULL OR last_alert < ?) ORDER BY id LIMIT ?")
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
