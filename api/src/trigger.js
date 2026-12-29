/* Starts the daily update on time. GitHub's own schedule often begins hours late, so it is only
   the backup: it skips a run when the site already has data from this slot (pipeline/backup_needed.py). */
export const UPDATE_CRONS = ["17 22 * * *", "47 2 * * *"];      // same as in wrangler.jsonc and daily-update.yml

/* { started }, { error } or, without a token, { skipped } */
export async function startUpdate(env) {
  if (!env.GITHUB_DISPATCH_TOKEN) return { skipped: "no token" };
  for (let i = 0; ; i++) {
    let why, again = true;
    try {
      const r = await fetch(`https://api.github.com/repos/${env.GITHUB_REPO}/actions/workflows/daily-update.yml/dispatches`, {
        method: "POST", signal: AbortSignal.timeout(20000),
        headers: { Authorization: "Bearer " + env.GITHUB_DISPATCH_TOKEN, Accept: "application/vnd.github+json",
          "Content-Type": "application/json", "User-Agent": "dipgod-api" },
        body: JSON.stringify({ ref: "main" })
      });
      if (r.ok) return { started: true };
      why = "HTTP " + r.status;
      again = r.status >= 500 || r.status === 429;      // a bad token stays bad
    } catch (e) { why = String(e.message || e); }
    if (!again || i === 2) return { error: why };
    await new Promise((ok) => setTimeout(ok, env.RETRY_MS ?? 10000));
  }
}
