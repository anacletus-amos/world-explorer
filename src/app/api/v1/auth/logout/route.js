import { json } from "@/lib/api.js";
import { SESSION_COOKIE } from "@/lib/auth.js";

export async function POST() {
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
