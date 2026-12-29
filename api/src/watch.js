/* Mails the owner when the daily update fails or the published data falls behind.
   A failed run reports itself at once (POST /ops/update, from daily-update.yml). The hourly
   cron looks at the dates on the site, which also covers a run that never started and one
   that "succeeded" with old data. Each problem is mailed once, and once more when it is over. */
import { startUpdate } from "./trigger.js";
import { HttpError, escapeHtml, jwtClaims, sha256, unb64 } from "./util.js";

const GITHUB = "https://token.actions.githubusercontent.com";
const DEADLINE = 28;          // hours after 00:00 UTC of a session: 04:00 UTC the next day, noon in Beijing
const MACRO_LAG = 3;          // sessions FRED's daily series may trail the newest one; one or two is normal
const NAMES = { trigger: "每日更新没能准点启动", update: "每日更新失败", site: "网站数据打不开", stocks: "股票数据没有更新", macro: "FRED 宏观数据没有更新" };

/* ---- trading days */
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
const DAY = 864e5;

function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = b >> 2, e = b % 4, g = Math.floor((8 * b + 13) / 25);
  const h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return Date.UTC(y, Math.floor(n / 31) - 1, n % 31 + 1);
}

/* the exchange's full-day holidays; unscheduled closures are not known in advance */
export function holidays(y) {
  const nth = (m, wd, n) => { const first = Date.UTC(y, m, 1); return first + ((wd - new Date(first).getUTCDay() + 7) % 7 + 7 * (n - 1)) * DAY; };
  const near = (m, d) => { const t = Date.UTC(y, m, d), wd = new Date(t).getUTCDay(); return t + (wd === 6 ? -DAY : wd === 0 ? DAY : 0); };
  const newYear = Date.UTC(y, 0, 1), wd = new Date(newYear).getUTCDay();
  const lastMay = Date.UTC(y, 4, 31);
  return new Set([
    ...(wd === 6 ? [] : [newYear + (wd === 0 ? DAY : 0)]),      // on a Saturday it is not moved to Friday
    nth(0, 1, 3), nth(1, 1, 3), easter(y) - 2 * DAY, lastMay - (new Date(lastMay).getUTCDay() + 6) % 7 * DAY,
    near(5, 19), near(6, 4), nth(8, 1, 1), nth(10, 4, 4), near(11, 25)].map(iso));
}

/* the last session on or before a day, then `back` sessions earlier */
export function session(ms, back = 0) {
  for (let t = Math.floor(ms / DAY) * DAY; ; t -= DAY) {
    const wd = new Date(t).getUTCDay();
    if (wd === 0 || wd === 6 || holidays(new Date(t).getUTCFullYear()).has(iso(t))) continue;
    if (!back--) return iso(t);
  }
}

/* ---- state and mail */
const set = (env, key, state, note = "") => env.DB.prepare(
  `INSERT INTO watch (key, state, note, changed_at) VALUES (?1, ?2, ?3, ?4)
   ON CONFLICT (key) DO UPDATE SET note = ?3, changed_at = CASE WHEN state = ?2 THEN changed_at ELSE ?4 END, state = ?2`)
  .bind(key, state, note, Date.now()).run();

/* rows whose mail has not gone out yet, so a failed send is tried again by the next hourly run */
async function tell(env) {
  const { results: rows } = await env.DB.prepare("SELECT * FROM watch WHERE state <> told ORDER BY key").all();
  for (const r of rows) {
    const over = !r.state, title = (over ? "已恢复：" : "") + NAMES[r.key];
    const text = (over ? `「${NAMES[r.key]}」这个问题已经恢复。\n${r.note}` : r.note).trim();
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST", signal: AbortSignal.timeout(30000),
      headers: { Authorization: "Bearer " + env.RESEND_API_KEY, "Content-Type": "application/json",
        "Idempotency-Key": "watch/" + await sha256([r.key, r.state, r.changed_at].join("|")) },
      body: JSON.stringify({ from: env.MAIL_FROM, to: [env.ALERT_EMAIL], subject: "DipGod " + title, text,
        html: `<div style="font:15px/1.6 -apple-system,sans-serif">${escapeHtml(text).replace(/\n/g, "<br>").replace(/https:\/\/[\w./#?=-]+/g, '<a href="$&">$&</a>')}</div>` })
    });
    // 409: this very mail went out before, only its details differ now
    if (!res.ok && res.status !== 409) throw new Error("resend " + res.status + " " + (await res.text()).slice(0, 200));
    await env.DB.prepare("UPDATE watch SET told = ? WHERE key = ?").bind(r.state, r.key).run();
  }
  return rows.map((r) => r.key + (r.state ? "" : " over"));
}

const ready = (env) => !!(env.ALERT_EMAIL && env.RESEND_API_KEY);

/* ---- starting the update; a failure is mailed, because the token can expire */
export async function startOnTime(env) {
  const r = await startUpdate(env);
  if (r.skipped || !ready(env)) return r;
  await set(env, "trigger", r.error ? "failed" : "", r.error ? `GitHub 没有接受启动请求（${r.error}）。401 或 403 通常是令牌过期或权限不对，要换新的 GITHUB_DISPATCH_TOKEN。\nGitHub 自带的定时仍会更新，只是可能晚几个小时。` : "");
  return { ...r, mailed: await tell(env) };
}

/* ---- hourly: what the site says about itself */
async function stats(env) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(env.SITE_URL + "/data/site_stats.json", { signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw new Error("HTTP " + r.status);
      const s = await r.json();
      if (!/^\d{4}-\d\d-\d\d$/.test(s.as_of || "")) throw new Error("内容不完整");
      return s;
    } catch (e) {
      if (i === 2) return { error: String(e.message || e) };
      await new Promise((ok) => setTimeout(ok, env.RETRY_MS ?? 10000));
    }
  }
}

export async function checkSite(env, at = Date.now()) {
  if (!ready(env)) return { skipped: "no address or key" };
  const s = await stats(env);
  if (s.error) await set(env, "site", "down", `连续 3 次打不开 ${env.SITE_URL}/data/site_stats.json（${s.error}）。`);
  else {
    await set(env, "site", "");
    const due = session(at - DEADLINE * 36e5), runs = `运行记录：https://github.com/${env.GITHUB_REPO}/actions/workflows/daily-update.yml`;
    // as_of is the newest date anywhere, px_as_of the one nearly all stocks have reached
    const have = s.px_as_of && s.px_as_of < s.as_of ? s.px_as_of : s.as_of;
    await set(env, "stocks", have < due ? "old" : "", `应有 ${due} 的收盘数据，网站上是 ${have}。\n${runs}`);
    if (s.macro_as_of) {
      await set(env, "macro", s.macro_as_of < session(Date.parse(due), MACRO_LAG) ? "old" : "", `股票数据应到 ${due}，FRED 每日指标大多还停在 ${s.macro_as_of}。\n${runs}`);
    }
  }
  return { mailed: await tell(env) };
}

/* ---- the update workflow reporting its own result */
/* GitHub signs a short-lived token for each job, so no shared password is needed */
async function fromWorkflow(req, env) {
  const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer /, ""), parts = jwt.split(".");
  try {
    const { kid, alg } = JSON.parse(new TextDecoder().decode(unb64(parts[0]))), c = jwtClaims(jwt);
    if (parts.length !== 3 || alg !== "RS256" || c.iss !== GITHUB || c.aud !== env.API_URL || !(c.exp > Date.now() / 1000)) return false;
    if (c.repository !== env.GITHUB_REPO || c.workflow_ref !== env.GITHUB_REPO + "/.github/workflows/daily-update.yml@refs/heads/main") return false;
    const { keys } = await (await fetch(GITHUB + "/.well-known/jwks", { signal: AbortSignal.timeout(15000) })).json();
    const k = await crypto.subtle.importKey("jwk", keys.find((x) => x.kid === kid), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    return await crypto.subtle.verify("RSASSA-PKCS1-v1_5", k, unb64(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]));
  } catch (e) { return false; }
}

export async function updateResult(req, env, read) {
  if (!await fromWorkflow(req, env)) throw new HttpError(401, "bad_token");
  if (!ready(env)) throw new HttpError(503, "not_configured");
  const { ok, step, run } = await read(req);
  if (typeof ok !== "boolean" || !/^\d{1,20}$/.test(run || "")) throw new HttpError(400, "bad_result");
  const link = `运行记录：https://github.com/${env.GITHUB_REPO}/actions/runs/${run}`, where = String(step || "未知步骤").slice(0, 200);
  await set(env, "update", ok ? "" : where, ok ? link : `出错的步骤：${where}\n网站保留上一版数据，没有发布这次的内容。\n${link}`);
  return { mailed: await tell(env) };
}
