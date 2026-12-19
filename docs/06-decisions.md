# 06 – Decisions

Every decision so far, with **why** we made it and what we rejected. Newest open questions are at the top.

When you make a new decision, add it here with the date, the reason, and the alternatives.

---

## Open questions

None right now. "How screens are built" was decided on 2026-12-16: see [D21](#d21--screens-are-built-the-hybrid-way).

---

## D01 – Build on ERPNext v16 with India Compliance

**Date:** 2026-12-09 · **Status:** decided

- **Decision:** use ERPNext v16 as the ERP, with the India Compliance app.
- **Why:** ERPNext already has selling, buying, stock and accounts. Since ERPNext v14, Indian GST features are not in ERPNext itself but in India Compliance: e-invoice, e-way bill, GSTR-1, GST templates, TDS categories.
- **Rejected:** writing our own ERP (years of work); ERPNext without India Compliance (no GST compliance).

## D02 – Keep ERPNext standard, change only the design

**Date:** 2026-12-10 · **Status:** decided

- **Decision:** keep ERPNext's flows, DocTypes, fields and forms. We build a new frontend in the Lumen design. Backend changes and new screens come only when a client needs them.
- **Why:** clients get proven ERP behaviour; upgrades stay possible; our effort goes into the experience.
- **Consequence:** we never edit `frappe`, `erpnext` or `india_compliance`. Changes go into `custom_erp_backend`, or into Customize Form plus fixtures.

## D03 – Develop in frappe_docker's dev container

**Date:** 2026-12-10 · **Status:** decided

- **Decision:** local development runs in a VS Code dev container based on [frappe_docker](https://github.com/frappe/frappe_docker)'s `devcontainer-example`.
- **Why:** frappe_docker is Frappe's official Docker setup, also used for production. Everyone gets the same versions; onboarding takes minutes; the laptop stays clean.
- **Rejected:** installing bench directly on each laptop (slow, every laptop different, far from production).

## D04 – Two repositories

**Date:** 2026-12-10 · **Status:** decided

- **Decision:** `custom-erp` (dev setup, frontend, docs, later deployment) and `custom-erp-backend` (our Frappe app).
- **Why:** bench installs a Frappe app from the **top level of its git repo**, both with `bench get-app` in development and through `apps.json` when building a server image. Our app also has to live inside the bench (`apps/`), while the setup that creates the bench must live outside it.
- **Rejected:** one repo. Possible, but every developer would have to link the app into the bench by hand on every new bench, and building the server image would need our own build script instead of frappe_docker's.

## D05 – App name `custom_erp_backend`

**Date:** 2026-12-10 · **Status:** decided, permanent

- **Decision:** the Frappe app is called `custom_erp_backend`.
- **Why:** it matches the repo name. The name is permanent: it appears in the database, in fixture files and in every API URL (`/api/method/custom_erp_backend...`).

## D06 – Pin exact versions

**Date:** 2026-12-10 · **Status:** decided

- **Decision:** pin exact releases: Frappe v16.65.0, ERPNext v16.63.0, India Compliance v16.12.0, bench image v5.31.1, MariaDB 11.8, Redis 8.6-alpine. (Full table in [03 – Development environment](03-dev-environment.md#pinned-versions).)
- **Why:** every developer and every server runs the same code. A branch like `version-16` changes every week, so two people setting up a week apart would get different versions.
- **MariaDB and Redis** use the same versions as frappe_docker's production compose files, so development matches production.

## D07 – Open the whole repo in the dev container

**Date:** 2026-12-10 · **Status:** decided

- **Decision:** `workspaceFolder` is `/workspace` (the repo root), not frappe_docker's default `/workspace/development`. So `.vscode/` sits at the repo root, with paths pointing to `development/frappe-bench`.
- **Why:** developers need to see `web/`, `docs/` and the README, not only the bench.

## D08 – SSH keys mounted read-only; don't copy the host's git identity

**Date:** 2026-12-10/11 · **Status:** decided

- **Decision:** mount `~/.ssh` into the container **read-only**, and turn off `dev.containers.copyGitConfig`.
- **Why:** git in the container needs your key to clone and push, but the container should not be able to change it. VS Code by default copies the host's global git identity into the container. On a shared laptop that was someone else's identity, and commits would have gone out under the wrong name.

## D09 – Docker Desktop

**Date:** 2026-12-10 · **Status:** decided

- **Decision:** use Docker Desktop on Windows (with WSL integration) and macOS.
- **Why:** it is free for companies under 250 employees and under USD 10 million yearly revenue, which covers Tyloones. If that changes, Docker Engine (free) works with the same project files.

## D10 – Backend app not in `apps.json` yet

**Date:** 2026-12-11 · **Status:** decided for now

- **Decision:** developers add `custom_erp_backend` with `bench get-app` (see the README). It is not listed in `apps.json` yet.
- **Why:** both repos are private. Building the server image from `apps.json` needs a GitHub access token to download a private repo. We will set that up together with deployment.

## D11 – One address through a proxy (Caddy)

**Date:** 2026-12-11 · **Status:** decided

- **Decision:** the browser uses one address, `http://localhost:8080`. A Caddy proxy sends Frappe's paths to Frappe and everything else to Next.js, and sets `X-Frappe-Site-Name`.
- **Why:** Frappe's session cookie (`sid`) is only sent back to the address that set it. With Next.js and Frappe on different ports, the frontend's API calls would not be logged in, and CORS would block them. Production will use the same pattern on one domain.
- **Why Caddy:** a short, readable config file and a small image.
- **Consequence:** `/login` on port 8080 is our Next.js page. Frappe's own login page stays at `http://dev.localhost:8000/login`.
- **Rejected:** CORS between two addresses (cookie problems and more configuration); serving Next.js through Frappe (mixes two very different apps).

## D12 – Next.js in its own container, Debian image, npm

**Date:** 2026-12-11 · **Status:** decided

- **Decision:** Next.js runs in a separate `web` container, using `node:24.24.0-bookworm-slim`, with npm.
- **Why its own container:** production will also run the frontend separately from Frappe.
- **Why Debian, not Alpine:** the `frappe` container is Debian too. Packages with native binaries (Tailwind's engine, for example) installed in one container then also work in the other.
- **Why npm:** it comes with Node; nothing extra to install. (pnpm is faster but adds a tool for everyone.)
- **User `node` (uid 1000):** same uid as `frappe`, so files belong to the same user on disk.

## D13 – Next.js app setup

**Date:** 2026-12-11 · **Status:** decided

- **Decision:** Next.js 16.5.1 with TypeScript, App Router, Tailwind CSS 4 and a `src/` folder. The Lumen tokens (Inter, colours, corners) are Tailwind theme values in `globals.css`.
- **Why:** the current Next.js defaults; Tailwind lets us express the Lumen design as reusable classes.
- **Also:** Next.js 16.5 generates an `AGENTS.md` (instructions for AI coding tools) on every `next dev`. We turned it off (`agentRules: false`, `experimental.agentUpgrade: false`), because it is not project documentation.

## D14 – Backend API `get_session_info` for the CSRF token

**Date:** 2026-12-11 · **Status:** decided

- **Decision:** our first backend API returns the logged-in user and the session's CSRF token.
- **Why:** Frappe rejects POST, PUT and DELETE from a logged-in user without the CSRF token. Desk reads it from its page HTML; our frontend has no such page. Without this API, the frontend could not log out or save anything.
- **Rejected:** turning off Frappe's CSRF check (`ignore_csrf`), which would remove protection against cross-site request forgery.

## D15 – Use Frappe's built-in API for standard documents

**Date:** 2026-12-11 · **Status:** decided

- **Decision:** the frontend reads and writes standard documents through Frappe's `/api/resource/...` and ERPNext's whitelisted functions (`make_sales_order`, `get_item_details`, ...). We write our own APIs only when those are not enough.
- **Why:** the built-in API already applies permissions and ERPNext's validations, and stays in step with ERPNext upgrades.

## D16 – Cloud for deployment

**Date:** 2026-12-10 · **Status:** open

- **Decision so far:** local development first. AWS, GCP and Azure are all possible; nothing we build may depend on one of them.

## D17 – Our own design system on Radix and Tailwind

**Date:** 2026-12-15 · **Status:** decided

- **Decision:** before building any screen, build one design system in `web/src/components/brand/`: tokens (colours, text sizes, corners, shadows, focus, motion, layers), then primitives, fields, data components and layout. Screens use only these. Behaviour comes from Radix, variants from `class-variance-authority`, classes are joined with `cn()` (`clsx` + `tailwind-merge`, taught our token names).
- **Why:**
  - **Consistency:** Phase 1 and 2 need 50+ screens, but the 39 Lumen screens use only six page types (app shell, list, document form, document detail, dashboard, wizard). Building those parts once makes every screen look and behave the same.
  - **Gaps in Lumen:** the designs are static. They have no hover, focus, dialog, toast, dropdown, loading or error states, and use slightly different colours for the same status. The system decides each of these once.
  - **Accessibility:** Radix gives keyboard use, focus handling and screen-reader support.
  - **Same approach as our juumeai frontend**, so the team already knows it.
- **Libraries:** `radix-ui` (behaviour), `class-variance-authority` (variants), `lucide-react` (icons), `sonner` (toasts), `cmdk` (searchable lists), `react-day-picker` + `date-fns` (calendar, dates), `clsx` + `tailwind-merge` (`cn()`), all pinned to exact versions.
- **Tokens:** the values are the ones measured from the Lumen screens. Where Lumen used two values for one meaning, we kept one (for example "Paid" green `#067647`, not `#166534`).
- **Rejected:**
  - **Copying juumeai's `brand/` components as they are:** their look (gradients, Poppins headings) isn't Lumen, and their Input shows a "characters left" counter by default, which is wrong for GSTINs and amounts.
  - **A ready-made kit (MUI, Ant Design):** fighting its own look to reach Lumen costs more than building on unstyled Radix.
  - **Storybook for now:** the `/design-system` page in the app shows the same, with no extra tool. We can add Storybook later if the team grows.

## D18 – Form fields speak ERPNext's formats; link search uses Frappe's own API

**Date:** 2026-12-15 · **Status:** decided

- **Decision:**
  - Every field gives back the value in ERPNext's format: dates as `"YYYY-MM-DD"`, numbers as plain numbers, links as the record name. Only the display is Indian (dd-mm-yyyy, ₹1,23,456.00).
  - `LinkField` searches through `frappe.desk.search.search_link`, the same API Desk's link fields use.
  - GSTINs are checked in the browser with rules copied from India Compliance, and again by the server on save.
- **Why:**
  - No conversion code in screens, and no risk of sending "15-12-2026" where ERPNext expects "2026-12-15".
  - Frappe's search already applies each DocType's search fields, title field, filters and the user's permissions. A search API of our own would have to copy all of that.
  - An instant GSTIN check saves a round trip, but only the server's check counts.
- **Rejected:**
  - Native `<input type="date">`: it looks different in every browser and follows the computer's locale, not dd-mm-yyyy.
  - `frappe.client.get_list` for link search: it ignores the DocType's search fields and title field.

## D19 – Our own table, sorted and paged by ERPNext; status colours by meaning

**Date:** 2026-12-15 · **Status:** decided

- **Decision:**
  - `DataTable` is our own small component, not a table library. ERPNext does the sorting, filtering and paging (`frappe.client.get_list`); the table shows the state and reports changes.
  - Every ERPNext and India Compliance status maps to one of five tones by meaning (done, partly done or waiting, late or failed, open work, not active), in one place: `web/src/components/brand/data/status-pill.tsx`.
- **Why:**
  - Lists can have thousands of rows, so the server must sort and page them anyway. What's left for the browser (headers, sort arrows, checkboxes, paging) is a small amount of code we fully own.
  - One status map means "Overdue" looks the same on invoices, bills and dashboards.
- **Rejected:**
  - **TanStack Table:** its current version (v9.3) is a new major release with a reworked API, and its strengths (sorting, filtering and grouping in the browser) are work ERPNext already does for us. We can adopt it later if we need column resizing, pinning or very long scrolling lists.
  - **Copying Desk's status colours:** they aren't consistent between DocTypes (Closed is green on a Sales Order, Draft is red on invoices).

## D20 – One app shell; the menu is data, filtered by role

**Date:** 2026-12-16 · **Status:** decided

- **Decision:**
  - Every signed-in screen uses one `AppShell` (Lumen's dark sidebar, top bar, page body). Single-task screens (log in, choose organisation, setup wizard) use `FocusShell`.
  - The sidebar menu is a list of data (groups, items, sub-items), not markup in each screen. The app filters it by the user's ERPNext roles before showing it.
  - Below 1024 px the sidebar becomes a drawer opened from the top bar.
- **Why:**
  - One frame means every screen gets navigation, breadcrumbs, the skip link and the mobile drawer for free, and they can't drift apart.
  - A data menu is one place to change when modules are added, and hiding a module for a role is a filter, which matches how we hide ERPNext modules (roles, see 01-overview).
  - Lumen's screens wrap the sidebar above the page on phones, which pushes the work off screen; a drawer keeps the page first.
- **Rejected:**
  - **ERPNext's Workspace sidebar as the source of the menu:** it follows Desk's module layout, not Lumen's (Sales with Quotations, Orders, Delivery, Invoices, Customers).
  - **A collapsible icon-only sidebar on desktop:** Lumen doesn't have one; add it later if users ask.

## D21 – Screens are built the hybrid way

**Date:** 2026-12-16 · **Status:** decided (was the open question "how screens are built")

**The problem:** a Sales Order has 172 fields, plus 112 fields per item row (counted on our dev site). ERPNext's Desk reacts as you type (pick an item → price, tax and stock appear) with about 7,000 lines of JavaScript (`sales_order.js`, `transaction.js`, `taxes_and_totals.js`). That code only runs inside Desk; our Next.js app does not get it.

| | A. Hand-built | B. Metadata-driven | C. Hybrid |
| --- | --- | --- | --- |
| How | Each screen written by hand with fixed fields | One generic engine reads the form definition (`frappe.desk.form.load.getdoctype`) and draws any form or list | The engine draws forms and lists; key screens get a hand-designed layout file |
| Lumen design | Exact | Generic | Exact on key screens |
| Same fields as ERPNext | Only what we code | Always | Always |
| A client adds a field in Customize Form | Code change | Appears by itself | Appears by itself |
| Phase 1 effort | High, repeated per screen | High once | Medium |

**In every option**, the "react as you type" behaviour comes from **ERPNext's server functions**, not copied JavaScript: `erpnext.stock.get_item_details.get_item_details` for item price, tax and stock, and the server's own total and tax calculation (`calculate_taxes_and_totals`) when a document is saved.

- **Decision:** C, the hybrid.
  - The 10–15 screens people use most (quotation, sales order, delivery, sales invoice, purchase order, goods receipt, purchase bill with TDS, payment, the lists and dashboards of Phase 1) are **hand-designed** to Lumen, from the design system.
  - Everything else (masters such as Item, Customer and Supplier settings, rarely used documents, fields a client adds in Customize Form) is **drawn from ERPNext's form definitions** by one generic form and list.
- **Why:** the screens used all day get the exact Lumen design and the fastest flow, without hand-coding hundreds of DocTypes. Fields a client adds still appear by themselves, which keeps ERPNext standard (D02).
- **Rejected:**
  - **A, everything hand-built:** each of 500+ DocTypes would need code, and every Customize Form change would need a developer.
  - **B, everything generated:** key screens would look like a generic form, not Lumen, and lose the guided flow.

## D22 – The app frame checks the login in the browser; the menu follows roles

**Date:** 2026-12-16 · **Status:** decided

- **Decision:**
  - Signed-in pages live in `web/src/app/(app)/` and share one frame (`AppFrame`): it asks `get_session_info` who is logged in, sends guests to `/login`, and shows the menu the user's roles allow.
  - Before that, `web/src/proxy.ts` (Next.js 16 Proxy) does a quick check of Frappe's `sid` cookie, so a logged-out visitor goes straight to `/login` without first loading the app.
  - The menu is hidden by ERPNext role names (Sales User, Accounts User, ...). This is only for a clean menu: Frappe checks the real permissions on every API call.
  - `get_session_info` also returns roles, company, currency and today's date (server time zone), so screens never use the browser's clock for posting dates.
- **Why:**
  - All data already goes browser → Caddy → Frappe with the HttpOnly cookie, and Frappe enforces permissions there, so the browser check loses nothing in security.
  - The pages stay static and are prefetched, so moving between menu pages is instant.
  - The cookie check in the proxy costs nothing (no call to Frappe) and avoids a flash of the app for logged-out visitors.
- **Rejected:**
  - **Reading the session on the Next.js server** (server components calling Frappe with the cookie): the Next.js server would need Frappe's internal address and to forward cookies, and with Cache Components every page would become request-time. We can add it later for a screen that needs server rendering.
  - **Asking Frappe inside the proxy on every request:** one extra call per page; Next.js advises keeping the Proxy to quick checks.

## D23 – Data layer: Frappe's own APIs, with TanStack Query

**Date:** 2026-12-16 · **Status:** decided

- **Decision:**
  - Screens read and change ERPNext documents only through Frappe's whitelisted APIs (`frappe.client.get_list`, `get_count`, `get`, `save`, `submit`, `cancel`, `delete`, `frappe.model.mapper.make_mapped_doc`), wrapped once in `web/src/lib/frappe-docs.ts`.
  - React screens use hooks from `web/src/lib/queries.ts`, built on **TanStack Query 5.108.7** (pinned): caching, loading states, cancelling old requests, refreshing lists after a save.
  - Errors from Frappe are shown in Frappe's own words (`ErrorAlert`). The browser checks only what the user can fix on the spot (required name, GSTIN); ERPNext and India Compliance do the real validation.
- **Why:**
  - Frappe's APIs already check permissions and run every ERPNext and India Compliance validation, exactly as Desk does; wrapping them in our own backend code would duplicate that.
  - TanStack Query v5 is a stable, widely used version. Writing our own cache (deduping, refetching after changes, keeping old rows while a page loads, cancelling stale searches) would be more code than the screens themselves.
- **Rejected:**
  - **Our own fetch hooks:** we'd rebuild caching and refreshing badly.
  - **SWR:** smaller, but has no built-in mutations, which every document form needs.
  - **The REST routes `/api/resource/...`:** they work, but `frappe.client.save` creates or updates in one call and returns ERPNext's calculated values, and the method calls match what Desk uses.
  - **Field-level server errors:** Frappe's messages name fields by label ("Customer Name is mandatory"), not fieldname, so matching them to fields would be guesswork.

## D24 – Sales forms are calculated by ERPNext on the server, without saving

**Date:** 2026-12-16 · **Status:** decided

**The problem:** in Desk, picking a customer or an item fills the price, the addresses, the place of supply, CGST + SGST or IGST, and the totals at once. That is about 7,000 lines of ERPNext JavaScript (`transaction.js`, `taxes_and_totals.js`, plus India Compliance's scripts), which only runs inside Desk. Our forms need the same answers while the user types, before anything is saved.

- **Decision:**
  - One backend API, `custom_erp_backend.api.transaction.prepare`: the form sends the whole document as it is; ERPNext's own Python fills and calculates it (`get_party_details` when the customer changes, then `set_missing_values`, `calculate_taxes_and_totals`, `set_total_in_words`) inside a savepoint that is always rolled back. Nothing is saved.
  - The form calls it 400 ms after the user stops changing a customer, item, quantity or rate, and takes ERPNext's values. Saving and submitting still go through `frappe.client.save` and `submit`, so ERPNext validates everything again.
  - Allowed only for Quotation, Sales Order, Delivery Note and Sales Invoice, with the user's create or write permission on that DocType.
- **Why:**
  - One source of truth: prices, GST and rounding are exactly what ERPNext and India Compliance will save, including client customizations and future ERPNext fixes, with no copied logic.
  - One call per change, with the whole document, so the totals always match the rows (no half-updated state between several calls).
  - Drafts are not saved on every keystroke, so no half-finished quotations fill the list and no document numbers are used up.
- **Rejected:**
  - **Copying ERPNext's JavaScript** into Next.js: thousands of lines to keep in step with every ERPNext and India Compliance update; GST would drift.
  - **Calling `get_party_details` and `get_item_details` from the browser and adding up totals in the browser:** several calls per change, and the tax and rounding rules would still be ours.
  - **Saving a draft on every change** and reading back ERPNext's values: creates documents the user never asked for, uses up numbers, and each save runs full validation that fails on half-filled forms.

## D25 – The next document in a chain opens as an unsaved form from a URL

**Date:** 2026-12-16 · **Status:** decided

- **Decision:** "Make sales order" on a quotation goes to `/sales/orders/new?quotation=NAME`. That page asks ERPNext for the mapped document (`frappe.model.mapper.make_mapped_doc` with `erpnext.selling.doctype.quotation.quotation.make_sales_order`) and shows it in the normal order form, unsaved. The user adds what ERPNext doesn't copy (delivery date; the order date is today) and saves. Delivery Note from an order and Sales Invoice from an order or delivery will work the same way (`?order=NAME`).
- **Why:**
  - It is what Desk does ("Create → Sales Order" opens an unsaved form), and ERPNext's mapper decides what is copied: rows already ordered are left out, each row is linked to its source row, so the quotation's status ("Partially Ordered", "Ordered") stays right.
  - The source is in the URL, so reloading the page or sharing the link makes the same form again.
- **Rejected:**
  - **Saving the new order at once** (one click, then edit): leaves drafts nobody asked for when the user changes their mind.
  - **Handing the mapped document to the next page in memory:** lost on reload; the URL way costs one extra call.

## D26 – Invoice buttons follow ERPNext's role permissions; a submitted invoice shows as paper

**Date:** 2026-12-16 · **Status:** decided

**The problem:** ERPNext gives Sales Invoice to accounts roles only. Accounts User can read, create and submit; only Accounts Manager can cancel; Sales User and Sales Manager can't even read it. A screen that shows every button to everyone ends in "does not have doctype access" errors. Lumen also draws a submitted invoice (screen 17) as the invoice itself, not as a form.

- **Decision:**
  - Which buttons a user sees comes from their roles, in one place: `web/src/app/(app)/sales/_transaction/roles.ts` (`INVOICE_ROLES` = Accounts User, Accounts Manager; `INVOICE_CANCEL_ROLES` = Accounts Manager). Invoices is in the menu, and "Create invoice" on orders and deliveries is shown, only for accounts roles; "Cancel invoice" only for Accounts Manager.
  - A submitted or cancelled invoice is shown as paper ("Tax invoice" with company, customer, GSTINs, items with HSN, totals, IRN), with Balance due and Compliance beside it. A draft uses the normal sales form.
  - The PDF is Frappe's own `download_pdf` with India Compliance's "GST Tax Invoice" print format.
- **Why:**
  - The lists mirror ERPNext's standard DocPerm, which we don't change (Phase 1 keeps standard ERPNext). Frappe still checks every call, so a wrong list only shows or hides a button; it never opens a door.
  - The paper view is what the customer gets, so the accounts user checks the real thing before sending it; the PDF is the same print format Desk and India Compliance use, with no layout of our own to keep in step.
- **Rejected:**
  - **Reading each document's permissions from Frappe** (`frappe.desk.form.load.getdoc` returns them): exact even after a client changes Role Permissions, but needs a second loader for every document. Revisit if clients change invoice permissions; then only `roles.ts` or the loader changes.
  - **Showing every button and letting ERPNext refuse:** the user finds out after clicking.
  - **Our own PDF layout in Next.js:** a second invoice layout to keep GST-correct.

## D27 – Payments are built by ERPNext from the invoices they settle

**Date:** 2026-12-16 · **Status:** decided

- **Decision:**
  - One backend API, `custom_erp_backend.api.payment.prepare_payment`, builds a Payment Entry from the user's allocations: ERPNext's `get_payment_entry` for the first invoice (party, accounts, payment type), `get_reference_details` for every invoice, the mode of payment's account, and `set_amounts` for the totals. Nothing is saved; the screen then saves and submits it with `frappe.client`.
  - Receivables and Payables share one payment form. The browser only suggests how the amount is split (oldest due first, each up to what the invoice owes); the user can change it, and ERPNext validates every allocation on save.
- **Why:**
  - The same reasons as D24: ERPNext decides the party account, the bank account, the payment type, exchange rates and the unallocated amount, and later TDS on payments, with no copy of that logic in Next.js.
  - Lumen's Receivables screen settles several invoices with one payment, which `get_payment_entry` alone (one invoice) does not do.
- **Rejected:**
  - **Building the Payment Entry in the browser** and only saving it: we would copy which accounts and fields a payment needs, and miss ERPNext's later changes.
  - **One payment per invoice** (only "Record payment" on the invoice): simpler, but one bank transfer for three invoices would become three payments, which doesn't match the bank statement.

## D28 – One set of document parts for selling and buying

**Date:** 2026-12-16 · **Status:** decided

- **Decision:** the shared form and list parts (`use-transaction-draft`, `transaction-list`, `document-loader`, `document-actions`, `parts`, `roles`) moved from `src/app/(app)/sales/_transaction/` to `src/app/(app)/_transaction/`. Buying documents use them with small switches: `PartyCard kind="supplier"`, `TransactionItems itemFilters={PURCHASE_ITEMS}`, `TransactionList partyNameField="supplier_name"`. The backend's `prepare` takes the party type from the DocType.
- **Why:** ERPNext's selling and buying documents share their controllers (items, taxes, totals, Draft → Submit → Cancel), so the screens can share theirs; one fix (like the NumberField one) then helps every document.
- **Rejected:** a copy of the parts under `buying/`: two versions to keep in step, for a difference of a few field names.
- **Also fixed with it:** search lists, selects and date pickers inside a dialog opened under the dialog (the `dropdown` layer was below `modal`). `dropdown` is now above `modal` in `tokens/interaction.ts`.

## D29 – Goods receipts follow what standard permissions allow

**Date:** 2026-12-16 · **Status:** decided

- **Decision:** "Receive goods", "New receipt" and the receipt form's actions show only for **Purchase User** (`RECEIPT_ROLES` in `_transaction/roles.ts`).
- **Why:** ERPNext's DocPerm lets Stock User and Stock Manager create Purchase Receipts, but making one from an order (or picking a supplier) reads the supplier's Address. Standard Address permissions give those roles access only to addresses they created, so the call fails with "does not have access to this document: Address …", in Desk as well. Showing a button that always fails would be worse than not showing it.
- **Rejected:**
  - **Changing Address permissions in our app's fixtures:** Phase 1 keeps standard ERPNext. It is a per-client choice.
  - **Reading the address with elevated rights in our backend:** it would bypass a permission the client may want.
- **For a client whose storekeepers receive goods:** give Stock User read on Address in Role Permissions Manager, then add "Stock User" to `RECEIPT_ROLES`.

## D30 – Bills are made from receipts; TDS is India Compliance's

**Date:** 2026-12-16 · **Status:** decided

- **Decision:**
  - A purchase bill is made from a goods receipt (or, for services, from the order) with ERPNext's mappers, so each row stays linked and the order and receipt show what is billed.
  - TDS is never calculated in our code. The backend `prepare` runs India Compliance's TDS step, and the screen shows what it returns: the "Deduct" tax row and `tax_withholding_entries`.
  - The bill's supplier invoice no. and date are required in our form.
  - "Create bill" shows only to the accounts roles, and on an order only to users who also have a purchase role.
- **Why:**
  - ERPNext gives Purchase Invoice to Accounts User and Accounts Manager. Accounts User can read Purchase Receipt but not Purchase Order, so accountants bill from receipts; that is also the usual three-way match (order, receipt, bill).
  - TDS rules (sections, thresholds, cumulative limits, lower deduction certificates) change and belong to India Compliance, which is updated with the law.
  - Without the supplier's invoice number and date, GST input credit can't be matched to GSTR-2B.
- **Rejected:**
  - **Our own TDS calculation in the browser:** it would drift from what ERPNext posts.
  - **Giving Accounts User read on Purchase Order in fixtures:** Phase 1 keeps standard permissions; a client can do it in Role Permissions Manager.

## D31 – Inventory shows ERPNext's own stock figures

**Date:** 2026-12-19 · **Status:** decided

- **Decision:**
  - Stock per item and warehouse is read from **Bin**, which ERPNext updates on every stock movement; totals are added up by the database.
  - Movements come from ERPNext's **Stock Ledger report** (`frappe.desk.query_report.run`), not from Stock Ledger Entry rows.
  - "Low stock" is ERPNext's reorder rule: projected quantity at or below the warehouse's reorder level (`erpnext/stock/reorder_item.py:78`).
  - The tabs on Items are kinds of item, not Lumen's stock statuses; the status shows on each row.
  - Buttons and the menu follow ERPNext's DocPerm: only Item Manager adds items and warehouses; the ledger shows to the report's roles (Stock User, Accounts Manager).
- **Why:**
  - A Stock Reconciliation's ledger entry has quantity 0 and only the new balance. The report works out what went in or out; reading the entries would mean doing stock maths in the browser.
  - Stock status depends on two other tables (Bin and Item Reorder), which `get_list` can't filter items by.
  - Saving an item with a selling rate makes ERPNext create an Item Price with the user's own permissions, and Item Manager can't; so the field shows only to Sales Master Manager. Item Manager can't read Item Tax Templates either, in Desk as well.
- **Rejected:**
  - **Our own backend API for stock status tabs:** more code to keep, for a filter; revisit when a client has many items.
  - **The Stock Balance report for the lists:** it is a prepared report (runs in the background), so the numbers would be late. It is used to check ours.
- **Known limit:** the totals on Items cover the warehouses of every company the user can see. Warehouses and the ledger are for the user's company.

## D32 – Reports are ERPNext's own, shown in our design

**Date:** 2026-12-19 · **Status:** decided

- **Decision:**
  - Each report screen runs ERPNext's report (`frappe.desk.query_report.run`) with Desk's default filters and shows its rows, total rows and headline figures. Nothing is added up in the browser.
  - The columns of Profit and loss and Balance sheet come from the report, one per period.
  - The Trial balance offers ERPNext's own choice between net and gross balances.
  - Menu and cards follow the roles on ERPNext's Report documents, except Payables for Purchase User.
- **Why:**
  - Accountants compare with Desk and with their CA's books; the same report with the same filters gives the same numbers.
  - With net balances, ERPNext sets debits off against credits within each main group (`prepare_opening_closing`, `erpnext/accounts/report/trial_balance/trial_balance.py:596`), so its Total row is not the sum of the accounts. People checking a trial balance expect that sum, so the gross view is one choice away.
  - The Accounts Payable report lists Purchase User, but it also reads Journal Entry (`erpnext/accounts/report/accounts_receivable/accounts_receivable.py:721`), which that role can't; ERPNext answers "Insufficient Permission for Journal Entry", in Desk too.
- **Rejected:**
  - **Our own report queries in the backend:** a second set of accounting rules to keep equal to ERPNext's.
  - **Lumen's Sales and Purchase cards and the "Sales vs period" chart for now:** they are sales analysis, and come with the Sales and Purchases overviews. The GST and TDS cards come with those screens.
- **Known limits:** the general ledger loads the whole period and is paged in the browser, so a long period on a busy site is slow: pick an account or shorter dates. Cost centre, project and currency filters are in Desk only.
