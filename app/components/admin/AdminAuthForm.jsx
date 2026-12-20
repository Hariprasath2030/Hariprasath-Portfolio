"use client";

import { useState } from "react";
import { ArrowRight, LockKeyhole, ShieldCheck } from "lucide-react";
import Link from "next/link";

export default function AdminAuthForm({ configured }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");

    const form = new FormData(event.currentTarget);
    const payload = {
      action: "login",
      email: form.get("email"),
      password: form.get("password"),
    };

    try {
      const response = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? "Could not complete the request.");
      }

      window.location.assign("/admin");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="admin-auth-page">
      <Link className="admin-back-link" href="/">
        <ArrowRight size={15} aria-hidden="true" /> Back to portfolio
      </Link>
      <section className="admin-auth-card">
        <div className="admin-auth-icon"><LockKeyhole size={21} aria-hidden="true" /></div>
        <p className="admin-eyebrow">OWNER ACCESS</p>
        <h1>Welcome back</h1>
        <p className="admin-auth-description">
          The dashboard is restricted to the owner email configured for this portfolio.
        </p>

        {!configured ? (
          <div className="admin-setup-message" role="status">
            Admin access is not configured yet. Set the owner email, password, and session
            secret in the project environment before signing in.
          </div>
        ) : (
          <form className="admin-auth-form" onSubmit={handleSubmit}>
            <label htmlFor="admin-email">Owner email</label>
            <input id="admin-email" name="email" type="email" autoComplete="email" required />
            <label htmlFor="admin-password">Password</label>
            <input
              id="admin-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
            {error ? <p className="admin-error" role="alert">{error}</p> : null}
            <button className="button button-primary admin-submit" type="submit" disabled={busy}>
              {busy ? "Please wait…" : "Sign in"}
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </form>
        )}
        <p className="admin-auth-footnote">
          <ShieldCheck size={14} aria-hidden="true" />
          Only the configured owner can access the dashboard.
        </p>
      </section>
    </main>
  );
}
