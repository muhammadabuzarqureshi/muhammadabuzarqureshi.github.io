// The demo login server from IFF-Sentinel (demo/demo_server.py), rebuilt to run inside the page.
// Same routes, same answers and the same 10 holes, but each hole can be closed on its own.
// Never use this code in a real product.
import { sha256, hmac, utf8 } from "./sha256.js";

export const SITE = "http://127.0.0.1:8085";
const CLIENT_ID = "demo_client_id";
const USER = ["demouser", "password123"];
const READ_KEY = "demo_ro_7Xk2mQ9vLp4Rz8Tn3Wc6Yb1Hd5Gf0Js";
const RATE_LIMIT = 8; // requests in 2 seconds

// Each hole: the check that finds it, a name, and the line of code that opens or closes it.
export const HOLES = [
  { id: "oauth_redirect_uri_manipulation", name: "Any return address is accepted after login", open: "code is sent to whatever redirect_uri the request names", fix: "if redirect_uri != SITE + \"/oauth/callback\": return 400" },
  { id: "oauth_state_replay", name: "A login callback works twice", open: "the state value is not remembered", fix: "if state in used_states: return 400" },
  { id: "oauth_token_leakage_referrer", name: "The callback address can leak to other sites", open: "Referrer-Policy: unsafe-url", fix: "Referrer-Policy: no-referrer" },
  { id: "oauth_pkce_stripping", name: "A stolen code works without its PKCE secret", open: "code_verifier is not checked", fix: "if b64(sha256(verifier)) != challenge: return 400" },
  { id: "oauth_refresh_token_reuse", name: "A refresh token works again and again", open: "the old refresh token stays valid", fix: "refresh_tokens.discard(token)" },
  { id: "oauth_id_token_validation", name: "ID tokens are trusted without their signature", open: "the signature is not checked", fix: "if not compare_digest(signature, sign(signed)): return 401" },
  { id: "api_key_scope_escalation", name: "A read-only key can write", open: "nobody checks what the key may do", fix: "return 403 insufficient_scope" },
  { id: "api_key_rate_limiting", name: "No limit on how fast a key can be used", open: "every request is answered", fix: "more than 8 requests in 2 seconds: return 429" },
  { id: "session_csrf_missing", name: "Another website can change the user's email", open: "the Origin header is not checked", fix: "if Origin != SITE: return 403" },
  { id: "session_logout_invalidation", name: "Logging out does not end the session", open: "only the browser forgets the session", fix: "sessions.discard(session)" },
];

const b64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = (text) => { const s = atob(text.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((text.length + 3) % 4)); return Uint8Array.from(s, (c) => c.charCodeAt(0)); };
const token = (n = 24) => b64(crypto.getRandomValues(new Uint8Array(n)));
const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const parseQs = (text) => { const out = {}; for (const [k, v] of new URLSearchParams(text)) if (v !== "" && !(k in out)) out[k] = v; return out; };

export class DemoServer {
  constructor(fixed = new Set(), now = () => performance.now()) {
    this.fixed = fixed;
    this.now = now;
    this.signingKey = crypto.getRandomValues(new Uint8Array(32));
    this.codes = new Map();
    this.usedStates = new Set();
    this.refreshTokens = new Set();
    this.sessions = new Set();
    this.reads = [];
  }

  is(hole) { return this.fixed.has(hole); }

  reply(status, body = {}, headers = {}) {
    const text = JSON.stringify(body);
    return { status, headers: Object.entries({ "Content-Type": "application/json", "Content-Length": String(utf8(text).length), ...headers }), body: text };
  }

  // req: { method, url, headers: [[name, value]], body }
  handle(req) {
    const url = new URL(req.url);
    if (url.origin !== SITE) return { error: `${url.origin} is not the demo server` };
    const header = (name) => req.headers.find(([k]) => k.toLowerCase() === name.toLowerCase())?.[1];
    const ctx = { header, body: req.body ?? "", query: parseQs(url.search) };
    const routes = req.method === "GET"
      ? { "/health": () => this.reply(200, { status: "ok" }), "/login": () => this.reply(200, { page: "login" }), "/oauth/authorize": () => this.authorize(ctx), "/oauth/callback": () => this.callback(ctx), "/oauth/validate-id-token": () => this.validateIdToken(ctx), "/api/read": () => this.readData(ctx), "/api/protected": () => this.protectedPage(ctx) }
      : req.method === "POST"
        ? { "/oauth/token": () => this.token(parseQs(ctx.body)), "/api/write": () => this.writeData(ctx), "/login": () => this.login(ctx), "/logout": () => this.logout(ctx), "/api/change-email": () => this.changeEmail(ctx) }
        : {};
    return (routes[url.pathname] ?? (() => this.reply(404, { error: "not_found" })))();
  }

  // --- OAuth ---
  authorize({ query }) {
    const target = query.redirect_uri ?? "";
    if (this.is("oauth_redirect_uri_manipulation") && target !== `${SITE}/oauth/callback`) return this.reply(400, { error: "invalid_redirect_uri" });
    const code = token();
    this.codes.set(code, query.code_challenge ?? "");
    return this.reply(302, {}, { Location: `${target}?${new URLSearchParams({ code, state: query.state ?? "" })}` });
  }

  callback({ query }) {
    const policy = { "Referrer-Policy": this.is("oauth_token_leakage_referrer") ? "no-referrer" : "unsafe-url" };
    if (this.is("oauth_state_replay")) {
      const state = query.state ?? "";
      const used = this.usedStates.has(state);
      this.usedStates.add(state);
      if (used) return this.reply(400, { error: "state_already_used" });
    }
    return this.reply(200, { status: "ok" }, policy);
  }

  token(form) {
    if (form.grant_type === "authorization_code") {
      if (!this.codes.has(form.code)) return this.reply(400, { error: "invalid_grant" });
      const challenge = this.codes.get(form.code);
      this.codes.delete(form.code);
      if (this.is("oauth_pkce_stripping") && b64(sha256(utf8(form.code_verifier ?? ""))) !== challenge) return this.reply(400, { error: "invalid_grant" });
      return this.giveTokens();
    }
    if (form.grant_type === "refresh_token") {
      if (!this.refreshTokens.has(form.refresh_token)) return this.reply(400, { error: "invalid_grant" });
      if (this.is("oauth_refresh_token_reuse")) this.refreshTokens.delete(form.refresh_token);
      return this.giveTokens();
    }
    return this.reply(400, { error: "unsupported_grant_type" });
  }

  giveTokens() {
    const refresh = token();
    this.refreshTokens.add(refresh);
    const head = b64(utf8(JSON.stringify({ alg: "HS256", typ: "JWT" })));
    const body = b64(utf8(JSON.stringify({ sub: "demouser", aud: CLIENT_ID, iss: SITE })));
    return this.reply(200, { access_token: token(), refresh_token: refresh, id_token: `${head}.${body}.${this.sign(`${head}.${body}`)}` });
  }

  sign(text) { return b64(hmac(this.signingKey, utf8(text))); }

  validateIdToken({ header }) {
    const tok = (header("Authorization") ?? "").replace(/^Bearer /, "");
    if (tok.split(".").length !== 3) return this.reply(401, { error: "invalid_token" });
    const cut = tok.lastIndexOf("."), signed = tok.slice(0, cut), signature = tok.slice(cut + 1);
    if (this.is("oauth_id_token_validation") && !same(signature, this.sign(signed))) return this.reply(401, { error: "invalid_token" });
    try { return this.reply(200, JSON.parse(new TextDecoder().decode(unb64(signed.split(".")[1])))); } catch { return this.reply(500, { error: "bad_token" }); }
  }

  // --- API key ---
  hasKey({ header }) { return header("Authorization") === `Bearer ${READ_KEY}`; }

  readData(ctx) {
    if (!this.hasKey(ctx)) return this.reply(401, { error: "invalid_api_key" });
    if (this.is("api_key_rate_limiting")) {
      const now = this.now();
      this.reads = this.reads.filter((t) => now - t < 2000);
      this.reads.push(now);
      if (this.reads.length > RATE_LIMIT) return this.reply(429, { error: "rate_limit_exceeded" }, { "Retry-After": "2" });
    }
    return this.reply(200, { data: "read_ok" });
  }

  writeData(ctx) {
    if (!this.hasKey(ctx)) return this.reply(401, { error: "invalid_api_key" });
    if (this.is("api_key_scope_escalation")) return this.reply(403, { error: "insufficient_scope" });
    return this.reply(200, { status: "written" });
  }

  // --- Sessions ---
  session({ header }) {
    for (const part of (header("Cookie") ?? "").split(";")) {
      const [name, ...rest] = part.trim().split("=");
      if (name === "session") return rest.join("=");
    }
    return null;
  }

  login({ body }) {
    let data = {};
    try { data = JSON.parse(body); } catch { /* not JSON */ }
    if (data?.username !== USER[0] || data?.password !== USER[1]) return this.reply(401, { error: "wrong_login" });
    const session = token(32);
    this.sessions.add(session);
    return this.reply(200, { status: "ok" }, { "Set-Cookie": `session=${session}; Path=/; HttpOnly` });
  }

  protectedPage(ctx) {
    if (!this.sessions.has(this.session(ctx))) return this.reply(401, { error: "not_logged_in" });
    return this.reply(200, { user: USER[0] });
  }

  changeEmail(ctx) {
    if (!this.sessions.has(this.session(ctx))) return this.reply(401, { error: "not_logged_in" });
    if (this.is("session_csrf_missing") && ctx.header("Origin") !== SITE) return this.reply(403, { error: "csrf_check_failed" });
    return this.reply(200, { status: "email_changed" });
  }

  logout(ctx) {
    if (this.is("session_logout_invalidation")) this.sessions.delete(this.session(ctx));
    return this.reply(200, { status: "logged_out" }, { "Set-Cookie": "session=; Max-Age=0; Path=/" });
  }
}

// IFF-Sentinel's own target file for the demo server (demo/demo_target.toml).
export const TARGET = `[oauth]
authorize_url = "${SITE}/oauth/authorize"
callback_url = "${SITE}/oauth/callback"
token_url = "${SITE}/oauth/token"
client_id = "demo_client_id"
client_secret = "demo_client_secret"
redirect_uri = "${SITE}/oauth/callback"
unregistered_redirect_uri = "https://attacker.example/callback"
id_token_validation_endpoint = "${SITE}/oauth/validate-id-token"

[api_key]
read_endpoint = "${SITE}/api/read"
write_endpoint = "${SITE}/api/write"
valid_readonly_key = "demo_ro_7Xk2mQ9vLp4Rz8Tn3Wc6Yb1Hd5Gf0Js"
rate_limit_test_endpoint = "${SITE}/api/read"
rate_limit_request_count = 20
error_triggering_request = { endpoint = "${SITE}/api/read", malformed_key = "not-a-real-key" }

[session]
login_url = "${SITE}/login"
protected_endpoint = "${SITE}/api/protected"
csrf_target_endpoint = "${SITE}/api/change-email"
logout_url = "${SITE}/logout"
test_credentials = { username = "demouser", password = "password123" }
`;
