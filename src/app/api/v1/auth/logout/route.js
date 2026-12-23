import { json, crossOriginError } from "@/lib/api.js";
import { SESSION_COOKIE } from "@/lib/auth.js";

export async function POST(request) {
  const csrf = crossOriginError(request);
  if (csrf) return csrf;
  const res = json({ data: { authenticated: false } });
  res.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
  });
  return res;
}
