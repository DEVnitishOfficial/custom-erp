// Low-level helper for calling Frappe from the browser.
//
// Every call goes to the same address as the page ("/api/method/..."). The proxy sends
// it on to Frappe, so the browser includes Frappe's session cookie (sid) automatically.
// Requests that change data (POST) also need the session's CSRF token: the app frame
// stores it once with setCsrfToken(), and frappePost() sends it.
//
// Screens normally don't call this file directly: they use the document helpers in
// frappe-docs.ts and the React hooks in queries.ts.

/* ── Errors ─────────────────────────────────────────────────────────────── */

/**
 * An error answered by Frappe.
 * - `messages`: what Frappe told the user (frappe.throw / msgprint), as plain text.
 *   Show them to the user; `message` is the first one.
 * - `type`: Frappe's exception class, e.g. "ValidationError", "MandatoryError",
 *   "PermissionError", "DuplicateEntryError", "TimestampMismatchError", "DoesNotExistError".
 * - `status`: the HTTP status (417 validation, 403 permission, 404 not found, 409 conflict...).
 */
export class FrappeError extends Error {
  constructor(
    message: string,
    public status: number,
    public type?: string,
    public messages: string[] = [message],
  ) {
    super(message);
    this.name = "FrappeError";
  }
}

/** The text of an error for the user, from any thrown value. */
export function errorMessages(error: unknown): string[] {
  if (error instanceof FrappeError) return error.messages;
  if (error instanceof Error && error.name !== "AbortError") return ["Cannot reach the server. Try again."];
  return [];
}

/** Frappe messages contain HTML (<b>, <br>, links). Keep the text only. */
function toText(html: string): string {
  if (typeof DOMParser === "undefined") return html.replace(/<[^>]*>/g, "");
  return (new DOMParser().parseFromString(html, "text/html").body.textContent ?? "").trim();
}

type ServerMessage = { message: string; title?: string; indicator?: string; alert?: boolean };

/** `_server_messages` is a JSON list of JSON strings, each a message object (or plain text). */
function parseServerMessages(raw: unknown): ServerMessage[] {
  if (typeof raw !== "string") return [];
  try {
    return (JSON.parse(raw) as string[]).map((item) => {
      try {
        const parsed = JSON.parse(item) as ServerMessage | string;
        const m = typeof parsed === "string" ? { message: parsed } : parsed;
        return { ...m, message: toText(String(m.message ?? "")) };
      } catch {
        return { message: toText(item) };
      }
    });
  } catch {
    return [];
  }
}

/* ── Session-wide settings ──────────────────────────────────────────────── */

let csrfToken: string | undefined;

/** Called by the app frame once the session is known. */
export function setCsrfToken(token: string | undefined) {
  csrfToken = token;
}

type MessageListener = (messages: ServerMessage[]) => void;
let messageListener: MessageListener | undefined;

/**
 * Messages Frappe sends with a successful answer (msgprint without an error,
 * e.g. a credit limit warning). The app frame shows them as toasts.
 */
export function onServerMessages(listener: MessageListener | undefined) {
  messageListener = listener;
}

/* ── Calls ──────────────────────────────────────────────────────────────── */

async function call<T>(method: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`/api/method/${method}`, {
    ...init,
    credentials: "same-origin",
    headers: { Accept: "application/json", ...init.headers },
  });

  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  const serverMessages = parseServerMessages(body._server_messages);

  if (!res.ok) {
    const texts = serverMessages.map((m) => m.message).filter(Boolean);
    if (!texts.length && typeof body._error_message === "string") texts.push(toText(body._error_message));
    if (!texts.length && typeof body.message === "string") texts.push(toText(body.message));
    if (!texts.length) texts.push(fallbackMessage(res.status));
    throw new FrappeError(texts[0], res.status, typeof body.exc_type === "string" ? body.exc_type : undefined, texts);
  }

  if (serverMessages.length) messageListener?.(serverMessages);
  return body.message as T;
}

function fallbackMessage(status: number): string {
  if (status === 403) return "You don't have permission to do this.";
  if (status === 404) return "Not found.";
  if (status === 409) return "Someone changed this record. Reload it and try again.";
  if (status >= 500) return "The server had a problem. Try again.";
  return "Something went wrong. Try again.";
}

/** Turns values into query-string text; objects and arrays become JSON, as Frappe expects. */
function toParams(params: Record<string, unknown>): URLSearchParams {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    query.set(key, typeof value === "object" ? JSON.stringify(value) : String(value));
  }
  return query;
}

/**
 * Call a whitelisted method with GET (reading data).
 * Pass `signal` to cancel a request that is no longer needed.
 */
export function frappeGet<T>(
  method: string,
  params?: Record<string, unknown>,
  options: { signal?: AbortSignal } = {},
): Promise<T> {
  const query = params ? `?${toParams(params)}` : "";
  return call<T>(`${method}${query}`, { signal: options.signal });
}

/** Call a whitelisted method with POST (changing data). Sends the session's CSRF token. */
export function frappePost<T>(method: string, data: object = {}, token: string | undefined = csrfToken): Promise<T> {
  return call<T>(method, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { "X-Frappe-CSRF-Token": token } : {}),
    },
    body: JSON.stringify(data),
  });
}

/* ── Session ────────────────────────────────────────────────────────────── */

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
export function logout(token: string | undefined = csrfToken): Promise<void> {
  return frappePost<void>("logout", {}, token);
}
