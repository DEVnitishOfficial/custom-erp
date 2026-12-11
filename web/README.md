# web

The custom-erp frontend: Next.js (App Router, TypeScript, Tailwind CSS), with ERPNext as the backend.

It runs in the `web` container of the dev container setup. Open it at **http://localhost:8080** (the proxy), not on port 3000, so that Frappe's login cookie works. See the README at the repo root.

## Folder structure

```
web/
├── src/
│   ├── app/
│   │   ├── layout.tsx       page frame, Inter font
│   │   ├── globals.css      Lumen design tokens (colours, corners) for Tailwind
│   │   ├── page.tsx         "/": development check page (session status)
│   │   └── login/page.tsx   "/login": login form
│   └── lib/
│       └── frappe.ts        helper for calling Frappe (GET, POST, login, logout, session)
├── public/                  static files
├── next.config.ts
└── package.json
```

## Calling Frappe

Use the helpers in `src/lib/frappe.ts`. Always call relative URLs such as `/api/method/...`; the proxy sends them to Frappe.

- **Reading data:** `frappeGet("method.path", params)`
- **Changing data:** `frappePost("method.path", data, csrfToken)`. Logged-in users must send the CSRF token, which `getSessionInfo()` returns.

## Commands

Run them inside the dev container, in this folder:

```bash
npm install          # after package.json changes
npm run lint
npm run build        # production build check
```

The dev server (`npm run dev`) starts automatically in the `web` container.
