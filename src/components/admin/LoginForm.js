"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";

export default function LoginForm({ nextPath = "" }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(payload?.error?.message || "Sign-in failed. Please try again.");
        return;
      }
      const safeNext = /^\/admin(?:\/|\?|$)/.test(nextPath) && !nextPath.startsWith("//") ? nextPath : "/admin";
      router.push(safeNext);
      router.refresh();
    } catch {
      setError("Could not reach the sign-in service. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="container">
      <div className="auth-card">
        <p className="eyebrow">Administration</p>
        <h1 style={{ fontSize: "2rem" }}>Administrator sign-in</h1>
        <p style={{ color: "var(--muted)" }}>
          Content management is restricted to the site administrator. There is no public registration.
        </p>
        {error ? <div className="alert alert--error" role="alert">{error}</div> : null}
        <form className="form-stack" onSubmit={onSubmit}>
          <div>
            <label className="form-label" htmlFor="admin-email">Administrator email</label>
            <input
              id="admin-email"
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              placeholder="admin@example.com"
            />
          </div>
          <div>
            <label className="form-label" htmlFor="admin-password">Administrator password</label>
            <input
              id="admin-password"
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>
          <button className="btn btn--accent" type="submit" disabled={busy}>
            <Lock size={17} aria-hidden="true" /> {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <p style={{ color: "var(--muted)", fontSize: "0.88rem", marginTop: "1.2rem", marginBottom: 0 }}>
          Deployment note: set <code>ADMIN_PASSWORD_HASH</code> (see <code>npm run hash-password</code>) and a
          strong <code>SESSION_SECRET</code> in the server environment.
        </p>
      </div>
    </section>
  );
}
