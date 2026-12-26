import { verifyAdminLogin, createSessionToken, ensureBootstrapAdmin, sessionCookieOptions, SESSION_COOKIE } from "@/lib/auth.js";
import { json, apiError, crossOriginError, serverError } from "@/lib/api.js";

/** Very small in-memory brute-force guard for the admin login. */
const attempts = new Map();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 8;
const MAX_TRACKED_IPS = 5000;

function tooMany(ip) {
  const now = Date.now();
  if (attempts.size > MAX_TRACKED_IPS) {
    for (const [key, entry] of attempts) {
      if (now - entry.start > WINDOW_MS) attempts.delete(key);
    }
    if (attempts.size > MAX_TRACKED_IPS) attempts.clear();
  }
  const entry = attempts.get(ip);
  if (!entry || now - entry.start > WINDOW_MS) {
    attempts.set(ip, { start: now, count: 1 });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_ATTEMPTS;
}

export async function POST(request) {
  const csrf = crossOriginError(request);
  if (csrf) return csrf;
  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > 8192) return apiError("Request body is too large.", 413, "payload_too_large");
  let body;
  try {
    body = await request.json();
  } catch {
    return apiError("Invalid JSON body.", 400, "invalid_body");
  }
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (tooMany(ip)) {
    return apiError("Too many sign-in attempts. Please wait and try again.", 429, "rate_limited");
  }
  const password = typeof body?.password === "string" ? body.password : "";
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  try {
    const { ok, configured, identity } = await verifyAdminLogin(password, email);
    if (!configured) {
      return apiError("Administrator account is not configured on this deployment (no admin user and no ADMIN_PASSWORD_HASH).", 503, "not_configured");
    }
    if (!ok) {
      return apiError("Incorrect administrator email or password.", 401, "unauthorized");
    }
    // Bootstrap path: persist the env-configured admin into the users table.
    if (!email) await ensureBootstrapAdmin();
    const token = createSessionToken(identity || {});
    if (!token) {
      return apiError("SESSION_SECRET is not configured; cannot start a secure session in production.", 503, "not_configured");
    }
    const res = json({ data: { authenticated: true, admin: identity } });
    res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
    return res;
  } catch (err) {
    return serverError("auth.login", err, "Sign-in is temporarily unavailable. Please try again.");
  }
}
