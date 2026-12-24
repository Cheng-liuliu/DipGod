/* Google sign-in: authorization code flow with PKCE, state and nonce. */
import { HttpError, jwtClaims, sha256, token } from "./util.js";

const redirectUri = (env) => env.API_URL + "/auth/google/callback";

export async function start(env) {
  const state = token(), nonce = token(), verifier = token();
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID, redirect_uri: redirectUri(env), response_type: "code",
    scope: "openid email", state, nonce, code_challenge: await sha256(verifier),
    code_challenge_method: "S256", prompt: "select_account"
  });
  return { url: url.toString(), cookie: [state, nonce, verifier].join(".") };
}

export async function finish(env, query, cookie) {
  const [state, nonce, verifier] = (cookie || "").split(".");
  if (!verifier || !query.get("code") || query.get("state") !== state) throw new HttpError(400, "bad_state");
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, code: query.get("code"),
      code_verifier: verifier, grant_type: "authorization_code", redirect_uri: redirectUri(env)
    })
  });
  if (!r.ok) throw new HttpError(502, "google_token");
  // the token comes straight from Google over TLS, so its claims are checked but not its signature
  const c = jwtClaims((await r.json()).id_token);
  const good = ["https://accounts.google.com", "accounts.google.com"].includes(c.iss) &&
    c.aud === env.GOOGLE_CLIENT_ID && c.exp * 1000 > Date.now() && c.nonce === nonce && c.sub;
  if (!good) throw new HttpError(400, "bad_token");
  if (!c.email || c.email_verified !== true) throw new HttpError(403, "email_unverified");
  return { sub: c.sub, email: c.email };
}
