"use client";

// Login page. Posts the user name and password to Frappe (/api/method/login).
// Frappe answers with the sid session cookie, which the browser then sends with every
// request to this address.

import { useState, type FormEvent } from "react";
import { FrappeError, login } from "@/lib/frappe";

// Where to go after login. Frappe Desk sends logged-out users to /login?redirect-to=/desk.
// Only same-site paths are allowed.
function redirectTarget(): string {
  const target = new URLSearchParams(window.location.search).get("redirect-to");
  return target && target.startsWith("/") && !target.startsWith("//") ? target : "/";
}

export default function LoginPage() {
  const [usr, setUsr] = useState("");
  const [pwd, setPwd] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(usr, pwd);
      // A full page load, because the target may be a Frappe page such as /desk.
      window.location.assign(redirectTarget());
    } catch (err) {
      setError(err instanceof FrappeError ? err.message : "Cannot reach Frappe");
      setBusy(false);
    }
  }

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-card border border-line bg-surface p-8 shadow-sm"
      >
        <h1 className="text-xl font-semibold text-ink-strong">Log in</h1>
        <p className="mt-1 text-sm text-subtle">Use your ERPNext account.</p>

        <label className="mt-6 block text-sm font-medium text-muted" htmlFor="usr">
          Email or user name
        </label>
        <input
          id="usr"
          autoComplete="username"
          required
          value={usr}
          onChange={(e) => setUsr(e.target.value)}
          className="mt-1 w-full rounded-input border border-line px-3 py-2 text-sm outline-none focus:border-brand"
        />

        <label className="mt-4 block text-sm font-medium text-muted" htmlFor="pwd">
          Password
        </label>
        <input
          id="pwd"
          type="password"
          autoComplete="current-password"
          required
          value={pwd}
          onChange={(e) => setPwd(e.target.value)}
          className="mt-1 w-full rounded-input border border-line px-3 py-2 text-sm outline-none focus:border-brand"
        />

        {error && <p className="mt-4 text-sm text-brand-dark">{error}</p>}

        <button
          type="submit"
          disabled={busy}
          className="mt-6 w-full rounded-pill bg-brand px-5 py-2 text-sm font-medium text-white hover:bg-brand-dark disabled:opacity-60"
        >
          {busy ? "Logging in…" : "Log in"}
        </button>
      </form>
    </main>
  );
}
