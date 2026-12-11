"use client";

// Development check page: shows whether the browser has a Frappe session,
// going Next.js → proxy → Frappe. It will be replaced by the real dashboard.

import Link from "next/link";
import { useEffect, useState } from "react";
import { FrappeError, getSessionInfo, logout, type SessionInfo } from "@/lib/frappe";

export default function Home() {
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getSessionInfo()
      .then(setSession)
      .catch((e: unknown) => setError(e instanceof FrappeError ? e.message : "Cannot reach Frappe"));
  }, []);

  async function handleLogout() {
    if (session && "csrf_token" in session) {
      await logout(session.csrf_token);
      setSession({ user: "Guest" });
    }
  }

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-md rounded-card border border-line bg-surface p-8 shadow-sm">
        <h1 className="text-xl font-semibold text-ink-strong">custom-erp</h1>
        <p className="mt-1 text-sm text-subtle">Development check: Next.js → proxy → Frappe</p>

        <div className="mt-6 rounded-input bg-surface-alt p-4 text-sm">
          {error && <p className="text-brand-dark">{error}</p>}
          {!error && !session && <p className="text-muted">Checking session…</p>}
          {session?.user === "Guest" && <p className="text-muted">Not logged in.</p>}
          {session && "full_name" in session && (
            <p className="text-ink">
              Logged in as <strong>{session.full_name}</strong>{" "}
              <span className="text-subtle">({session.user})</span>
            </p>
          )}
        </div>

        <div className="mt-6 flex gap-3">
          {session?.user === "Guest" && (
            <Link
              href="/login"
              className="rounded-pill bg-brand px-5 py-2 text-sm font-medium text-white hover:bg-brand-dark"
            >
              Log in
            </Link>
          )}
          {session && "csrf_token" in session && (
            <>
              {/* A plain link, not <Link>: /desk is served by Frappe, not Next.js. */}
              <a
                href="/desk"
                className="rounded-pill bg-brand px-5 py-2 text-sm font-medium text-white hover:bg-brand-dark"
              >
                Open Desk
              </a>
              <button
                onClick={handleLogout}
                className="rounded-pill border border-line px-5 py-2 text-sm font-medium text-muted hover:bg-surface-alt"
              >
                Log out
              </button>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
