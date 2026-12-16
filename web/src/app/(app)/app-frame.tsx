"use client";

import { ExternalLink, LogOut } from "lucide-react";
import { usePathname } from "next/navigation";
import { createContext, type ReactNode, Suspense, use, useCallback, useEffect, useMemo, useState } from "react";

import {
  AppShell,
  Breadcrumb,
  Button,
  DropdownMenuItem,
  DropdownMenuSeparator,
  FocusPanel,
  FocusShell,
  ProductMark,
  Sidebar,
  SidebarOrgSwitcher,
  SidebarUser,
  Skeleton,
  toast,
  TopBar,
} from "@/components/brand";
import { type AppSession, FrappeError, getSessionInfo, logout, onServerMessages, setCsrfToken } from "@/lib/frappe";

import { breadcrumbFor, navForRoles } from "./navigation";
import { QueryProvider } from "./query-provider";

/* ── Session ────────────────────────────────────────────────────────────── */

const SessionContext = createContext<AppSession | null>(null);

/**
 * The logged-in user, inside the app pages: user, roles, company, currency,
 * today (the server's date) and the CSRF token for POST calls.
 * null for the moment while Frappe is asked; show <PageSkeleton /> then:
 *   const session = useSession();
 *   if (!session) return <PageSkeleton />;
 */
export function useSession(): AppSession | null {
  return use(SessionContext);
}

/** Grey blocks in the shape of a page, while its data loads. */
export function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="mx-auto w-full max-w-page space-y-5 px-4 pt-6 sm:px-7">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

type State =
  | { kind: "loading" }
  | { kind: "ready"; session: AppSession }
  | { kind: "no-access"; session: AppSession }
  | { kind: "error"; message: string };

function goToLogin() {
  const here = window.location.pathname + window.location.search;
  window.location.replace(here === "/" ? "/login" : `/login?redirect-to=${encodeURIComponent(here)}`);
}

/* ── Frame ──────────────────────────────────────────────────────────────── */

/**
 * Wraps every signed-in page: asks Frappe who is logged in, sends guests to
 * /login, then shows the app shell with the menu the user's roles allow.
 *
 * The page itself always renders, also while the session loads, so its static
 * parts show at once and Next.js can check instant navigation (it needs the
 * layout to render {children}). Pages that need the user wait with
 * useSession() and <PageSkeleton />.
 */
export function AppFrame({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getSessionInfo()
      .then((info) => {
        if (cancelled) return;
        if (!("full_name" in info)) return goToLogin();
        setCsrfToken(info.csrf_token);
        setState({ kind: info.user_type === "System User" ? "ready" : "no-access", session: info });
      })
      .catch((e: unknown) => {
        if (!cancelled) setState({ kind: "error", message: e instanceof FrappeError ? e.message : "Cannot reach the server." });
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  // Messages Frappe sends with a successful answer (warnings, notes) become toasts.
  useEffect(() => {
    onServerMessages((messages) => {
      for (const m of messages) {
        if (!m.message) continue;
        if (m.indicator === "red") toast.error(m.message);
        else if (m.indicator === "orange" || m.indicator === "yellow") toast.warning(m.message);
        else if (m.indicator === "green") toast.success(m.message);
        else toast(m.message);
      }
    });
    return () => onServerMessages(undefined);
  }, []);

  if (state.kind === "error") {
    return (
      <FocusShell brand={<ProductMark name="custom-erp" />}>
        <FocusPanel
          eyebrow="Connection problem"
          title="The server is not answering"
          description={`${state.message} Check that the ERPNext containers are running, then try again.`}
          footer={
            <>
              <span />
              <Button
                onClick={() => {
                  setState({ kind: "loading" });
                  setAttempt((n) => n + 1);
                }}
              >
                Try again
              </Button>
            </>
          }
        />
      </FocusShell>
    );
  }

  if (state.kind === "no-access") {
    return (
      <FocusShell brand={<ProductMark name="custom-erp" />}>
        <FocusPanel
          eyebrow="Account access"
          title="This account can't use the app"
          description={`${state.session.full_name} is a portal account (${state.session.user_type}). Ask your administrator for a staff account.`}
          footer={
            <>
              <span />
              <LogoutButton csrfToken={state.session.csrf_token} />
            </>
          }
        />
      </FocusShell>
    );
  }

  return (
    <QueryProvider>
      <SignedInShell session={state.kind === "ready" ? state.session : null}>{children}</SignedInShell>
    </QueryProvider>
  );
}

/*
 * The sidebar (active link) and the breadcrumb read the URL, so each sits in
 * its own <Suspense>: on a route whose URL is known only at request time
 * (/sales/quotations/[name]) the rest of the frame still prerenders.
 */
function SignedInShell({ session, children }: { session: AppSession | null; children: ReactNode }) {
  const nav = useMemo(() => (session ? navForRoles(session.roles) : []), [session]);
  const doLogout = useLogout(session?.csrf_token);

  return (
    <AppShell
      sidebar={
        <Suspense fallback={<div className="h-full bg-sidebar" />}>
          <Sidebar
            nav={nav}
            header={
              session ? (
                <SidebarOrgSwitcher name={session.company ?? "No company"} subtitle={session.currency ?? undefined} />
              ) : (
                <Skeleton className="mb-2 h-12 bg-white/10" />
              )
            }
            footer={
              session && (
                <SidebarUser name={session.full_name} role={session.user} src={session.user_image}>
                  {session.roles.includes("System Manager") && (
                    <DropdownMenuItem asChild>
                      {/* A plain link: Caddy sends /desk to Frappe, it never reaches Next.js. */}
                      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
                      <a href="/desk">
                        <ExternalLink /> Open ERPNext Desk
                      </a>
                    </DropdownMenuItem>
                  )}
                  {session.roles.includes("System Manager") && <DropdownMenuSeparator />}
                  <DropdownMenuItem tone="danger" onSelect={doLogout}>
                    <LogOut /> Log out
                  </DropdownMenuItem>
                </SidebarUser>
              )
            }
          />

        </Suspense>
      }
      topbar={
        <TopBar
          breadcrumb={
            <Suspense fallback={null}>
              <FrameBreadcrumb />
            </Suspense>
          }
        />
      }
    >
      <SessionContext value={session}>{children}</SessionContext>
    </AppShell>
  );
}

function FrameBreadcrumb() {
  return <Breadcrumb items={breadcrumbFor(usePathname())} />;
}

/* ── Log out ────────────────────────────────────────────────────────────── */

function useLogout(csrfToken: string | undefined) {
  return useCallback(async () => {
    if (!csrfToken) return;
    try {
      await logout(csrfToken);
      // A full page load on purpose: it drops everything the app holds in memory.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/login");
    } catch {
      toast.error("Could not log out. Try again.");
    }
  }, [csrfToken]);
}

function LogoutButton({ csrfToken }: { csrfToken: string }) {
  const doLogout = useLogout(csrfToken);
  return (
    <Button variant="secondary" onClick={doLogout}>
      <LogOut /> Log out
    </Button>
  );
}
