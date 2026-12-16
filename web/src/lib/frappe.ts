// Small helper for calling Frappe from the browser.
//
// Every call goes to the same address as the page ("/api/method/..."). The proxy sends
// it on to Frappe, so the browser includes Frappe's session cookie (sid) automatically.
// Requests that change data (POST) also need the CSRF token from getSessionInfo().

export class FrappeError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "FrappeError";
  }
}

async function call<T>(method: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`/api/method/${method}`, {
    ...init,
    credentials: "same-origin",
    headers: { Accept: "application/json", ...init.headers },
  });

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = typeof body.message === "string" ? body.message : res.statusText;
    throw new FrappeError(message, res.status);
  }
  return body.message as T;
}

/**
 * Call a whitelisted method with GET (reading data).
 * Pass `signal` to cancel a request that is no longer needed (e.g. a search
 * the user has already typed past).
 */
export function frappeGet<T>(
  method: string,
  params?: Record<string, string>,
  options: { signal?: AbortSignal } = {},
): Promise<T> {
  const query = params ? `?${new URLSearchParams(params)}` : "";
  return call<T>(`${method}${query}`, { signal: options.signal });
}

/** Call a whitelisted method with POST (changing data). Logged-in users need the CSRF token. */
export function frappePost<T>(method: string, data: object = {}, csrfToken?: string): Promise<T> {
  return call<T>(method, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(csrfToken ? { "X-Frappe-CSRF-Token": csrfToken } : {}),
    },
    body: JSON.stringify(data),
  });
}

/** A logged-in user, as custom_erp_backend.api.session.get_session_info returns it. */
export type AppSession = {
  user: string;
  full_name: string;
  user_image: string | null;
  /** "System User" may use the app; "Website User" (portal customers, suppliers) may not. */
  user_type: string;
  /** ERPNext roles. They decide which menu items show; Frappe checks the real permissions. */
  roles: string[];
  /** Default company and its currency. null on a site without companies. */
  company: string | null;
  currency: string | null;
  companies: string[];
  /** Today on the server, "YYYY-MM-DD". Use it for default dates, never the browser clock. */
  today: string;
  setup_complete: boolean;
  csrf_token: string;
};

export type SessionInfo = { user: "Guest" } | AppSession;

/** Who is logged in (from our backend app, custom_erp_backend). */
export function getSessionInfo(): Promise<SessionInfo> {
  return frappeGet<SessionInfo>("custom_erp_backend.api.session.get_session_info");
}

/** Log in. On success Frappe sets the sid cookie. */
export function login(usr: string, pwd: string): Promise<string> {
  return frappePost<string>("login", { usr, pwd });
}

/** Log out. Needs the CSRF token of the current session. */
export function logout(csrfToken: string): Promise<void> {
  return frappePost<void>("logout", {}, csrfToken);
}
