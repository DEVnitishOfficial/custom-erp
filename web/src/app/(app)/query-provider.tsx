"use client";

import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";

import { FrappeError, getSessionInfo } from "@/lib/frappe";

/*
 * One TanStack Query cache for the signed-in app.
 *
 * - Data counts as fresh for 30 seconds; after that, coming back to a page
 *   or to the browser tab reloads it quietly in the background.
 * - Answers that won't change by retrying (permission, validation, not found)
 *   are not retried; network and server errors are retried once.
 * - A 403 can mean the session ran out (Frappe then treats the user as Guest).
 *   We ask once who is logged in, and send a Guest to /login.
 */

function isPermanent(error: unknown): boolean {
  return error instanceof FrappeError && error.status >= 400 && error.status < 500;
}

let checkingSession = false;
function checkSessionOn403(error: unknown) {
  if (!(error instanceof FrappeError) || error.status !== 403 || checkingSession) return;
  checkingSession = true;
  getSessionInfo()
    .then((info) => {
      if (info.user === "Guest") {
        const here = window.location.pathname + window.location.search;
        window.location.replace(`/login?redirect-to=${encodeURIComponent(here)}`);
      }
    })
    .catch(() => {})
    .finally(() => {
      checkingSession = false;
    });
}

function makeClient() {
  return new QueryClient({
    queryCache: new QueryCache({ onError: checkSessionOn403 }),
    mutationCache: new MutationCache({ onError: checkSessionOn403 }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: (failures, error) => !isPermanent(error) && failures < 1,
      },
      mutations: { retry: false },
    },
  });
}

export function QueryProvider({ children }: { children: ReactNode }) {
  // One client per browser tab, created once.
  const [client] = useState(makeClient);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
