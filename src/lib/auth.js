import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers.js";

/**
 * Administrator authentication.
 *
 * One administrator account is stored in the `users` table (name, email,
 * bcrypt password hash, role) — seeded from ADMIN_NAME / ADMIN_EMAIL /
 * ADMIN_PASSWORD_HASH environment variables by `scripts/create-admin.mjs`
 * or lazily on first env-based login. The env-hash path remains as a
 * bootstrap fallback so a fresh deployment can always sign in. Passwords
 * are never stored in plaintext and never in source code. There is no
 * public registration.
 */
export const SESSION_COOKIE = "we_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

function secret() {
  const s = process.env.SESSION_SECRET;
  if (s && s !== "replace-with-a-long-random-secret") return s;
  if (process.env.NODE_ENV === "production") return null;
  return "dev-only-insecure-secret-change-me";
}

function sign(payloadB64) {
  const key = secret();
  if (!key) return null;
  return crypto.createHmac("sha256", key).update(payloadB64).digest("base64url");
}

export function createSessionToken(identity = {}) {
  const payload = {
    role: identity.role || "admin",
    name: identity.name || process.env.ADMIN_NAME || "Administrator",
    email: identity.email || process.env.ADMIN_EMAIL || null,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = sign(payloadB64);
  if (!signature) return null;
  return `${payloadB64}.${signature}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== "string") return null;
  const [payloadB64, signature] = token.split(".");
  if (!payloadB64 || !signature) return null;
  const expected = sign(payloadB64);
  if (!expected) return null;
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"));
    if (payload.role !== "admin") return null;
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

/**
 * Verify an administrator login.
 * - With an email: looks up the users table and compares bcrypt hashes.
 * - Without: bootstrap path comparing against ADMIN_PASSWORD_HASH.
 * Returns { ok, configured, identity } where identity is { name, email, role }.
 */
export async function verifyAdminLogin(password, email = "") {
  if (!password || typeof password !== "string") return { ok: false, configured: true, identity: null };
  if (email) {
    // A database failure is an operational error, not a missing admin account:
    // let it propagate so the route handler can log it and return 500.
    const { getUserByEmail } = await import("./db/queries.js");
    const user = await getUserByEmail(email);
    if (!user) return { ok: false, configured: true, identity: null };
    if (!user.isActive) return { ok: false, configured: true, identity: null };
    const ok = await bcrypt.compare(password, user.passwordHash);
    return {
      ok,
      configured: true,
      identity: ok ? { name: user.name, email: user.email, role: user.role } : null,
    };
  }
  const { ok, configured } = await verifyAdminPassword(password);
  if (!ok) return { ok, configured, identity: null };
  return {
    ok,
    configured,
    identity: {
      name: process.env.ADMIN_NAME || "Administrator",
      email: process.env.ADMIN_EMAIL || null,
      role: "admin",
    },
  };
}

/**
 * The bootstrap bcrypt hash may be supplied raw (real process env) or
 * base64-encoded (ADMIN_PASSWORD_HASH_B64). Base64 is the safe form for
 * .env files: Next.js env loading expands $… sequences, which corrupts
 * raw bcrypt hashes ($2b$12$…) in env files.
 */
export function envPasswordHash() {
  const b64 = process.env.ADMIN_PASSWORD_HASH_B64;
  if (b64) {
    try {
      const decoded = Buffer.from(b64, "base64").toString("utf8");
      if (decoded.startsWith("$2")) return decoded;
    } catch { /* fall through to raw value */ }
  }
  return process.env.ADMIN_PASSWORD_HASH || "";
}

export async function verifyAdminPassword(password) {
  const hash = envPasswordHash();
  if (!hash) return { ok: false, configured: false };
  if (!password || typeof password !== "string") return { ok: false, configured: true };
  const ok = await bcrypt.compare(password, hash);
  return { ok, configured: true };
}

/** Persist the env-configured administrator into the users table (idempotent). */
export async function ensureBootstrapAdmin() {
  const email = process.env.ADMIN_EMAIL;
  const hash = envPasswordHash();
  if (!email || !hash) return null;
  try {
    const { upsertUserByEmail } = await import("./db/queries.js");
    return await upsertUserByEmail({
      name: process.env.ADMIN_NAME || "Administrator",
      email,
      passwordHash: hash,
      role: "admin",
    });
  } catch {
    return null;
  }
}

export async function getSession() {
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE)?.value);
}

export async function isAdmin() {
  return (await getSession()) !== null;
}

/**
 * Role permissions are enforced on the server for every admin mutation.
 * The interface may hide unavailable actions, but this check is the boundary.
 */
export const ROLE_PERMISSIONS = {
  admin: ["content", "media", "countries", "tourism", "settings", "users"],
  editor: ["content", "media"],
};

export function permissionsFor(role) {
  return ROLE_PERMISSIONS[role] || [];
}

/** Identify the administrator in audit logs without logging credentials. */
export function actorFrom(session) {
  if (!session) return null;
  return session.email || session.name || null;
}

/**
 * Verify an administrator session (and optionally one permission).
 * Returns { session } on success or { error, status } for a consistent
 * JSON error response in route handlers.
 */
export async function requireAdmin(permission = null) {
  const session = await getSession();
  if (!session) return { error: "Administrator authentication required.", status: 401 };
  if (permission && !permissionsFor(session.role).includes(permission)) {
    return { error: `Your role (${session.role}) does not allow this action.`, status: 403 };
  }
  return { session };
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_TTL_SECONDS,
  };
}
