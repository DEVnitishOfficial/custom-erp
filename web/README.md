# web

The custom-erp frontend: Next.js (App Router, TypeScript, Tailwind CSS), with ERPNext as the backend.

It runs in the `web` container of the dev container setup. Open it at **http://localhost:8080** (the proxy), not on port 3000, so that Frappe's login cookie works. See the README at the repo root.

## Folder structure

```
web/
├── src/
│   ├── app/
│   │   ├── layout.tsx       page frame, Inter font
│   │   ├── globals.css      Lumen design tokens (every colour, size, corner, shadow)
│   │   ├── (app)/           every signed-in page, in the app frame (sidebar, top bar, menu by role)
│   │   ├── login/page.tsx   "/login": login
│   │   └── design-system/   "/design-system": preview of the design system (development only)
│   ├── proxy.ts             sends logged-out visitors to /login
│   ├── components/
│   │   └── brand/           our design system: import from "@/components/brand"
│   └── lib/
│       ├── cn.ts            joins Tailwind classes (knows our token names)
│       ├── format.ts        Indian numbers and dates
│       ├── gstin.ts         GSTIN check (India Compliance rules)
│       └── frappe.ts        helper for calling Frappe (GET, POST, login, logout, session)
├── public/                  static files
├── next.config.ts
└── package.json
```

## Design system

Build screens only from `@/components/brand` (tokens; components such as `Button`, `Select`, `Dialog`, `DropdownMenu`, `Tabs`, `toast`; fields such as `FormField`, `LinkField`, `DateField`, `CurrencyField`, `GstinField`; data such as `DataTable`, `StatusPill`, `ItemsTable`, `TotalsPanel`; layout such as `AppShell`, `Sidebar`, `TopBar`, `Page`, `PageHeader`, `Card`, `StatGrid`), and never write raw colours or pixel sizes. See every token at http://localhost:8080/design-system. Rules and token list: [docs/05-frontend.md](../docs/05-frontend.md#design-system-srccomponentsbrand).

## Calling Frappe

Use the data layer in `src/lib/`, never `fetch()` in a screen:

- **In screens:** hooks from `src/lib/queries.ts`: `useDocList`, `useDocCount`, `useDoc`, `useSaveDoc`, `useSubmitDoc`, `useCancelDoc`, `useDeleteDoc`. Show errors with `<ErrorAlert error={...} />`.
- **Document functions:** `src/lib/frappe-docs.ts` (`getList`, `getDoc`, `saveDoc`, `makeMappedDoc`...), built on Frappe's own APIs.
- **Low level:** `frappeGet` / `frappePost` in `src/lib/frappe.ts`, always with relative URLs (`/api/method/...`). The CSRF token is sent for you.
- **The user:** `useSession()` from `src/app/(app)/app-frame.tsx` gives the user, roles, company and today's date (server).

`src/app/(app)/sales/customers/` is the reference screen. Details: [docs/05-frontend.md](../docs/05-frontend.md#calling-frappe-the-data-layer).

## Commands

Run them inside the dev container, in this folder:

```bash
npm install          # after package.json changes
npm run lint
npm run build        # production build check
```

The dev server (`npm run dev`) starts automatically in the `web` container.
