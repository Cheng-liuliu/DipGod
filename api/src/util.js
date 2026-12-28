const enc = new TextEncoder();
const dec = new TextDecoder();

export class HttpError extends Error {
  constructor(status, code) { super(code); this.status = status; this.code = code; }
}

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
export const b64url = (buf) => b64(buf).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

export const token = () => b64url(crypto.getRandomValues(new Uint8Array(32)));
export const sha256 = async (s) => b64url(await crypto.subtle.digest("SHA-256", enc.encode(s)));

export async function hmac(key, msg) {
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
}

/* compares hashes, so timing says nothing about the expected value */
export async function same(a, b) { return (await sha256(String(a))) === (await sha256(String(b))); }

async function aesKey(secret) {
  const raw = await crypto.subtle.digest("SHA-256", enc.encode("broker:" + secret));
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
}
export async function seal(secret, text) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const out = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aesKey(secret), enc.encode(text));
  return b64url(iv) + "." + b64url(out);
}
export async function unseal(secret, sealed) {
  const [iv, data] = sealed.split(".").map(unb64);
  return dec.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv }, await aesKey(secret), data));
}

export const jwtClaims = (jwt) => JSON.parse(dec.decode(unb64(jwt.split(".")[1])));

export function cookies(req) {
  const out = {};
  (req.headers.get("Cookie") || "").split(";").forEach((p) => {
    const i = p.indexOf("=");
    if (i > 0) out[p.slice(0, i).trim()] = p.slice(i + 1).trim();
  });
  return out;
}

export const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
