# 13 – Context for Claude

This file is written **for Claude Code** (or another AI coding assistant), so a developer who takes over can resume the work in a new session.

**How to use it:** open a terminal at the repo root (`custom-erp`), start Claude Code, and begin with:

> Read `docs/13-context-for-claude.md` and `docs/12-status-and-handover.md`, then help me build `<the module you are taking>` following them.

To load it in every session, copy it to `CLAUDE.md` at the repo root on your own machine (`cp docs/13-context-for-claude.md CLAUDE.md`). Add that copy to `.git/info/exclude` unless the team agrees on a shared `CLAUDE.md`.

---

## The project in brief

- **What:** Tyloones' own product on **ERPNext v16**, used **headless**. A new **Next.js** frontend shows ERPNext's documents in the **Lumen** design (39 screens, in `docs/design/lumen-screens/`).
- **Phase 1:** order to cash (quote → order → delivery → invoice → e-invoice / e-way bill → payment → GSTR-1) and procure to pay (requisition → PO → receipt → bill with TDS → payment), for Indian GST through **India Compliance**. WhatsApp at the end.
- **Phase 2:** manufacturing (BOM → work order → finished goods → costing).
- **Status (2026-12-19):** the selling, buying, payment, inventory (items, warehouses, stock ledger) and report (P&L, balance sheet, trial balance, general ledger, ageing) screens are done. GST/TDS, requisitions, dashboards, onboarding, tests in CI and deployment are not. Full list and per-module plans: `docs/12-status-and-handover.md`.

## Hard rules

1. **Keep ERPNext standard.** Same DocTypes, fields, flows and Draft → Submit → Cancel → Amend. We change the design, not the business logic.
2. **Never edit `apps/frappe`, `apps/erpnext` or `apps/india_compliance`.** Backend changes go in our app `custom_erp_backend` (APIs, hooks), or in Customize Form saved as fixtures.
3. **No tax, total or stock maths in the browser.** ERPNext calculates: the backend `prepare` API runs ERPNext's own code on an unsaved document. The next document in a chain comes from ERPNext's `make_*` mapper functions, never built by hand.
4. **Permissions are ERPNext's.** The menu and buttons follow the user's ERPNext roles (`navigation.tsx`, `_transaction/roles.ts`); the server checks every call anyway. Test every screen as a user with only the target role, never only as Administrator.
5. **Docs change in the same branch as the code:**
   - `README.md` = setup only (first-time setup on Windows and macOS, daily start, after pulling, troubleshooting).
   - `docs/` = everything else: 01 overview and status, 02 architecture, 03 dev environment, 04 backend app, 05 frontend (one section per screen), 06 decisions (add `Dxx` with date, why, and what was rejected), 07 git workflow, 12 status and handover.
6. **Cite code with file:line** checked against the dev bench in `development/frappe-bench/apps/`, not from memory.
7. **Ask the developer before committing or pushing.** Branch per change (`feat/`, `fix/`, `docs/`), pull requests to `main`. When the frontend needs a backend change, the backend PR merges first.
8. **Never put secrets in git** or print passwords from local setup notes. The dev site's `Administrator` / `admin` login in the README is dev-only.

## Repos and layout

```
custom-erp/                               this repo (Tyloones-Development/custom-erp)
├── .devcontainer/                        frappe_docker dev container + web (Next.js) + proxy (Caddy)
├── apps.json                             ERPNext + India Compliance versions for the bench
├── development/frappe-bench/             the bench (ignored by git)
│   └── apps/custom_erp_backend/          our Frappe app: its OWN repo (Tyloones-Development/custom-erp-backend)
│       └── custom_erp_backend/
│           ├── api/session.py            get_session_info: user, roles, CSRF token, company, companies, setup state
│           ├── api/transaction.py        prepare: fill + calculate a sales/buying document without saving (SUPPORTED lists the doctypes)
│           ├── api/payment.py            prepare_payment: Payment Entry from invoices/bills via get_payment_entry
│           └── dev/sample_data.py        create: test GST company setup, items, customers, suppliers, stock (developer mode)
├── web/                                  Next.js 16.5 (App Router, TypeScript, Tailwind 4, TanStack Query 5)
│   └── src/
│       ├── components/brand/             the design system (Radix + cva + Tailwind, Lumen tokens); preview at /design-system
│       ├── lib/frappe.ts                 fetch wrapper, CSRF, FrappeError
│       ├── lib/frappe-docs.ts            frappe.client get_list/get/save/submit/cancel, mapper calls
│       ├── lib/queries.ts                hooks: useDocList, useDoc, useDocCounts, useDocSum, useMappedDoc, useSaveDoc ...
│       └── app/(app)/
│           ├── navigation.tsx            the menu, with the roles per entry
│           ├── [...slug]/page.tsx        placeholder for menu pages with no screen yet
│           ├── _transaction/             shared document parts: list, loader, draft hook, actions, items, summary, roles
│           ├── sales/                    customers, quotations, orders, delivery, invoices
│           ├── buying/                   suppliers, orders, receipts, bills
│           ├── payments/                 receivables, payables, [name], _payment/
│           ├── stock/                    items, warehouses, ledger, _stock/
│           └── reports/                  hub, one folder per report, _reports/ (list of reports, shared parts)
├── tests/e2e/                            Playwright reference scripts + backend helpers (test users, example data)
└── docs/                                 01–13 (this file is 13)
```

## Running and checking

The dev container stack (compose project `custom-erp_devcontainer`) runs the containers `frappe` (bench), `web` (Next.js on 3000), `proxy` (Caddy on host port **8080**), MariaDB and Redis. The app is at http://localhost:8080; Desk at http://localhost:8080/app. The README explains the setup.

Inside the containers the repo is at `/workspace`. From the laptop terminal:

```bash
# frontend checks (type check, lint); and a production build before merging
docker exec -u node -w /workspace/web custom-erp_devcontainer-web-1 sh -c 'npx tsc --noEmit && npx eslint .'
docker exec -u node -w /workspace/web custom-erp_devcontainer-web-1 npx next build

# after adding routes (typed routes for Cache Components)
docker exec -u node -w /workspace/web custom-erp_devcontainer-web-1 npx next typegen

# run a backend function
docker exec -w /workspace/development/frappe-bench custom-erp_devcontainer-frappe-1 \
  bench --site dev.localhost execute custom_erp_backend.dev.sample_data.create

# backend code checks: pre-commit (ruff, prettier ...) runs on each commit in the backend repo,
# once `pre-commit install` is done inside the dev container (see docs/04, "Code checks")
```

Browser checks: `tests/e2e/README.md` (Playwright in a throwaway container on the stack's network, with role-limited test users from `backend-helpers/zz_mkuser.py`).

## Patterns to reuse

- **List with an add dialog:** `sales/customers/`.
- **Document with items** (any sales or buying DocType): a list page from `_transaction/transaction-list.tsx`, `new/` and `[name]/` showing one form; the form uses `useTransactionDraft` (calls `prepare` 400 ms after a change), `TransactionItems`, `TransactionSummary`, `PartyCard`, `useDocumentActions`. Example: `buying/orders/`.
- **Next document in a chain:** a button links to `/…/new?<source>=NAME`; the new page calls `useMappedDoc("<erpnext mapper path>", name)`; nothing saves until the user saves. Example: `sales/orders/new` with `?quotation=`.
- **Payments:** `payments/_payment/payment-card.tsx` with a side config (`_payment/sides.ts`).
- **Reports:** `useReport("<ERPNext report>", filters)` in `lib/queries.ts` (`frappe.desk.query_report.run`). Examples: `reports/` (frame, period filter and account cells in `reports/_reports/`; add a report to `reports.ts`), `stock/ledger/`. Filter formats are the report's own: in v16 many take lists (`item_code: ["X"]`), and a plain text value fails.
- **Placeholders:** a real page at a menu path replaces the `[...slug]` placeholder automatically.

## Traps

- Next.js 16.5 keeps visited pages mounted but hidden (React Activity): browser tests need `.filter({ visible: true })`.
- With `cacheComponents`, read `params` inside a Suspense boundary.
- A POST made when a page opens needs the CSRF token, which arrives with the session: wait for `useSession()`.
- Counts in v16 need `{"COUNT": "*", "as": "count"}` as the field in `frappe.client.get_list`.
- ERPNext permissions differ by role in non-obvious ways:
  - sales roles can't read Sales Invoices,
  - Accounts User can't read Purchase Orders,
  - stock roles can't create Purchase Receipts (supplier address permission),
  - only Item Manager creates items and warehouses, and it can't read stock; Stock Manager can't read the Stock Ledger report.
  - Purchase User can't run the Accounts Payable report, although the report lists that role (it reads Journal Entry).
  Decisions D26, D29, D30, D31 and D32 explain each.
- `next dev` compiles a route on its first request (up to 30 s); warm routes before browser tests.
- Next.js 16.5 writes `AGENTS.md` on `next dev` unless `agentRules: false` (already set in `next.config.ts`).

## Where to start

Read `docs/12-status-and-handover.md`, pick a module from "What is left, module by module", run that flow in Desk as the target role, then follow "How to build the next screen".
