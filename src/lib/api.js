import { NextResponse } from "next/server.js";

export function json(data, init = {}) {
  const { status = 200, headers = {} } = init;
  return NextResponse.json(data, { status, headers });
}

export function apiError(message, status = 400, code = "bad_request") {
  return json({ error: { message, code } }, { status });
}

/** Log unexpected server-side failures without leaking internal details to clients. */
export function serverError(label, err, message = "An internal server error occurred.") {
  console.error(`[api] ${label}:`, err?.message || err);
  return apiError(message, 500, "server_error");
}

/** Minimal body validation helpers (no extra dependency needed). */
export function requireString(value, field, { min = 1, max = 2000 } = {}) {
  if (typeof value !== "string" || value.trim().length < min) {
    return { error: `${field} is required.` };
  }
  if (value.length > max) return { error: `${field} is too long.` };
  return { value: value.trim() };
}

export function optionalBoolean(value, field) {
  if (value === undefined) return { value: undefined };
  if (typeof value !== "boolean") return { error: `${field} must be a boolean.` };
  return { value };
}

/**
 * Lightweight CSRF guard for authenticated mutations: when a browser sends
 * an Origin header it must match the request host. Requests without Origin
 * (server-to-server, curl) still require the signed session cookie.
 */
export function crossOriginError(request) {
  const origin = request.headers.get("origin");
  if (!origin) return null;
  const host = request.headers.get("host");
  try {
    if (new URL(origin).host === host) return null;
  } catch { /* malformed Origin is rejected below */ }
  return apiError("Cross-origin request refused.", 403, "forbidden");
}
