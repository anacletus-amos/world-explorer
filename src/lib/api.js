import { NextResponse } from "next/server.js";

export function json(data, init = {}) {
  const { status = 200, headers = {} } = init;
  return NextResponse.json(data, { status, headers });
}

export function apiError(message, status = 400, code = "bad_request") {
  return json({ error: { message, code } }, { status });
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
