# 05 – Frontend: Next.js in `web/`

## Stack

| | |
| --- | --- |
| Framework | Next.js 16.5.1, App Router, TypeScript |
| UI | React 19.3, Tailwind CSS 4 |
| Package manager | npm |
| Runs in | the `web` container (`node:24.24.0-bookworm-slim`), dev server on port 3000, reached through the proxy at **http://localhost:8080** |

## Folder structure

```
web/
├── src/
│   ├── app/
│   │   ├── layout.tsx       page frame, Inter font
│   │   ├── globals.css      Lumen design tokens for Tailwind
│   │   ├── page.tsx         "/": development check page (session status)
│   │   └── login/page.tsx   "/login": login form
│   └── lib/
│       └── frappe.ts        helper for calling Frappe
├── public/                  static files
├── next.config.ts
├── eslint.config.mjs
├── tsconfig.json
└── package.json
```

## Lumen design tokens

The colours, font and corners from the Lumen design are defined once in `src/app/globals.css` (Tailwind's `@theme`), and used as Tailwind classes:

| Token | Value | Example class |
| --- | --- | --- |
| Font | Inter | `font-sans` |
| Text | `#1C1420` (ink), `#241129` (ink-strong) | `text-ink`, `text-ink-strong` |
| Secondary text | `#4A404F` (muted), `#6B6070` (subtle) | `text-muted`, `text-subtle` |
| Borders | `#DDD7E0` (line), `#ECE8EE` (line-soft) | `border-line` |
| Lilac accents | `#B39BB8`, `#C9B8CE`, `#DCCFE0` | `bg-lilac-400`, `bg-lilac-300`, `bg-lilac-200` |
| Primary (rose) | `#BE3455`; darker `#9F1239`, `#7A1030`; light `#FB7F9B`, `#FECDD6` | `bg-brand`, `bg-brand-dark`, `bg-brand-darker`, `bg-brand-light`, `bg-brand-soft` |
| Surfaces | `#FFFFFF`, `#F9F8FA` | `bg-surface`, `bg-surface-alt` |
| Corners | 8 px inputs/buttons, 12 px cards, 99 px pills | `rounded-input`, `rounded-card`, `rounded-pill` |

Use these classes instead of raw colour values, so a design change is one edit in `globals.css`.

## Calling Frappe

Always use the helpers in `src/lib/frappe.ts`, and always **relative URLs** (`/api/method/...`), never `http://localhost:8000`. The proxy sends `/api/...` to Frappe, and the relative URL keeps the request on the same address, so the browser sends the session cookie.

| Helper | Use |
| --- | --- |
| `frappeGet(method, params)` | Read data: `GET /api/method/<method>?...` |
| `frappePost(method, data, csrfToken)` | Change data: `POST /api/method/<method>` with the CSRF header |
| `login(usr, pwd)` | `POST /api/method/login` |
| `logout(csrfToken)` | `POST /api/method/logout` |
| `getSessionInfo()` | Who is logged in, plus the CSRF token (our backend API) |

Errors from Frappe are thrown as `FrappeError`, with Frappe's own message (for example "Invalid Login. Try again.") and the HTTP status.

## How login, the session and CSRF work

```
 Browser (Next.js page)                 proxy :8080            Frappe
 ──────────────────────                 ───────────            ──────
 1. POST /api/method/login  {usr, pwd}  ───────────────────►  checks the password
                                        ◄───────────────────  Set-Cookie: sid=... (HttpOnly)
 2. GET  /api/method/custom_erp_backend.api.session.get_session_info
         (cookie sent automatically)    ───────────────────►  finds the session
                                        ◄───────────────────  {user, full_name, csrf_token}
 3. POST /api/method/logout
         header X-Frappe-CSRF-Token     ───────────────────►  token matches → logged out
```

1. **Login.** The login page sends the user name and password. Frappe answers with the `sid` cookie. The cookie is **HttpOnly**: JavaScript cannot read it, the browser just sends it.
2. **Session check.** Pages call `getSessionInfo()`. A logged-in user gets their name and the session's **CSRF token**.
3. **Changing data.** Every POST, PUT or DELETE from a logged-in user must carry the token in `X-Frappe-CSRF-Token`. Without it, Frappe answers 400 "Invalid Request". This protects users against other websites sending requests in their name.

After login, the login page returns to the page in `?redirect-to=` (same-site paths only). Desk uses this: opening `/desk` while logged out goes to `/login?redirect-to=/desk`, our login page, and back to Desk.

## Commands

Run them inside the dev container, in `/workspace/web`:

```bash
npm install          # after package.json changes
npm run lint         # ESLint
npx tsc --noEmit     # type check
npm run build        # production build check
```

The dev server (`npm run dev`) starts by itself in the `web` container. To see its output, run `docker logs -f custom-erp_devcontainer-web-1` outside the container.

## Next.js 16.5 notes

- `next.config.ts` has `cacheComponents: true` and `partialPrefetching: true` (the create-next-app 16.5 defaults).
- Next.js 16.5 writes an `AGENTS.md` file (instructions for AI coding tools) on every `next dev`. We turned that off with `agentRules: false` and `experimental.agentUpgrade: false`.
- The bundled Next.js docs are in `node_modules/next/dist/docs/`. Check them when an API behaves differently from older Next.js versions.

## What comes next

How the real screens are built (hand-built, generated from ERPNext's form definitions, or a mix) is still **open**. See [06 – Decisions](06-decisions.md#open-how-screens-are-built).
