# 12 – Status and handover

Written on 2026-12-17 by Nitish Kumar, who built the project up to here and is leaving Tyloones. It says **what is finished, what is left, and how to pick up each piece**, so another developer can continue without him.

Read it with:
- [01 – Overview](01-overview.md) for the goals,
- [05 – Frontend](05-frontend.md) for how the built screens work,
- [06 – Decisions](06-decisions.md) for why things are the way they are.

To work on this with Claude Code, start a session with [13 – Context for Claude](13-context-for-claude.md).

---

## The state on 2026-12-17

| | |
| --- | --- |
| **Repos** | `Tyloones-Development/custom-erp` (Next.js `web/`, dev container, docs) and `Tyloones-Development/custom-erp-backend` (our Frappe app `custom_erp_backend`). See [02 – Architecture](02-architecture.md). |
| **`main`** | Everything is merged. custom-erp `main` is at `39dd02e` (plus this handover), custom-erp-backend `main` at `7ad5b30`. No work is waiting on a branch; the old remote branches are merged and can be deleted. |
| **Versions** | Frappe v16.65.0, ERPNext v16.63.0, India Compliance v16.12.0, Next.js 16.5.1, Node 24.24.0 (pinned; see [03](03-dev-environment.md#pinned-versions)). |
| **Phase** | Phase 1 (order to cash and procure to pay with TDS). The **transaction screens are done**. Inventory, compliance, reports, dashboards, onboarding and deployment are not. |
| **Tests** | No automated tests run in CI yet. Browser scripts used to check every screen are in [`tests/e2e/`](../tests/e2e/README.md). |
| **Deployment** | Not started. Runs only in the local dev container. |

---

## What works end to end

These chains run in our screens, each step done by a user who has only the standard ERPNext role for that job:

```
SELLING (order to cash)                         BUYING (procure to pay)

Customers                                       Suppliers (GSTIN, TDS category)
   │                                               │
Quotation ──"Make sales order"──▶               Purchase Order
Sales Order ──"Create delivery"──▶                 │ "Receive goods"
Delivery Note (stock out) ──"Create invoice"──▶ Goods receipt (accepted + rejected, stock in)
Sales Invoice (paper view, PDF)                    │ "Create bill"
   │ "Record payment"                           Bill (Purchase Invoice, TDS shown while typing)
Receivables: payment received                      │ "Pay supplier"
                                                Payables: payment made (net of TDS)
```

A sales order can also go straight to an invoice, and a purchase order (services) straight to a bill.

### The end-to-end example

Run on 2026-12-16, on a clean dev site with the sample data, to prove the whole cycle. The story: **Tyloones (Delhi) buys raw materials, makes 10 Study Tables, and sells 6 to Kiran Retail (Maharashtra).**

| Step | Documents | Done in |
| --- | --- | --- |
| Buy raw materials from Apex (Delhi, CGST + SGST, no TDS) | PUR-ORD-2026-00001 ₹26,550 → PR-26-00001 → PINV-26-00001 → ACC-PAY-2026-00001 | our screens |
| Buy 40 h consulting from Bright Consulting (Maharashtra, IGST, TDS 194J 10%) | PUR-ORD-2026-00002 → PINV-26-00002 (TDS ₹6,000, net ₹64,800) → ACC-PAY-2026-00002 | our screens |
| Make 10 tables (4 legs, 1 top, 1 screw kit each, cost ₹2,250) | BOM-STUDY-TABLE-001 → MFG-WO-2026-00001 → MAT-STE-00001 (transfer) → MAT-STE-00002 (manufacture) | backend helper (no screens yet; Phase 2) |
| Sell 6 tables to Kiran Retail at ₹6,500 + IGST | SAL-QTN-2026-00001 → SAL-ORD-2026-00001 → DN-26-00001 → SINV-26-00001 ₹46,020 → ACC-PAY-2026-00003 | our screens |

What the books showed after it (ERPNext's own reports):
- Every voucher balances, and the trial balance totals ₹26,61,240 on both sides.
- P&L: sales ₹39,000 − cost of goods sold ₹13,500 − professional fees ₹60,000 = −₹34,500.
- The balance sheet balances.
- Stock ledger value = stock accounts in the GL (₹23,47,500); 4 tables are left, worth ₹9,000.
- Output IGST ₹7,020, input GST ₹14,850, TDS payable ₹6,000.

The run also found and fixed three problems:
- The sample opening stock had been booked as profit; it is now a Stock Reconciliation against Temporary Opening.
- The consulting bill went to cost of goods sold; it now goes to a "Professional Fees" expense account.
- Accounts users got an error opening a goods receipt, because they can't read purchase orders; fixed.

**These documents exist only on Nitish's laptop.** On your machine, follow the README (setup wizard, then `sample_data.create`), then repeat the example with the scripts in [`tests/e2e/`](../tests/e2e/README.md): `zz_e2e.setup` → `cycle-buy.mjs` → `zz_e2e.manufacture` → `cycle-sell.mjs` → `zz_e2e.report`.

---

## Screen by screen

The design is **Lumen**: 39 screens. They are saved in [`docs/design/lumen-screens/`](design/lumen-screens/), one HTML file per screen; open one in a browser. The original single file is "Lumen screen designs.html" (16 MB), which the design team has.

| # | Lumen screen | Our route | Status |
| --- | --- | --- | --- |
| 1–6 | Setup wizard (welcome, account, business, GST and tax, team, finish) | `/design-system/setup` | **Design preview only.** Not connected to ERPNext. |
| 7 | Log in | `/login` | Done |
| 8 | Choose organisation | none | Not built. The session already returns `companies`. |
| 9 | Dashboard (home) | `/` | **Placeholder:** a "your modules" list. |
| 10 | Sales dashboard | `/sales` (menu "Overview") | Not built (placeholder page) |
| 11 | Customers | `/sales/customers` | Done (list + add dialog) |
| 12–13 | Quotations, New quotation | `/sales/quotations` | Done |
| 14 | Sales order | `/sales/orders` | Done |
| 15 | Delivery | `/sales/delivery` | Done |
| 16–17 | Sales invoices, Invoice detail | `/sales/invoices` | Done. IRN and e-way bill are shown when present, not generated. |
| 18 | Receivables | `/payments/receivables` | Done |
| 19 | Purchase dashboard | `/buying` (menu "Overview") | Not built (placeholder page) |
| 20 | Suppliers | `/buying/suppliers` | Done (list + add dialog) |
| 21 | Purchase requisitions | `/buying/requisitions` | Not built (placeholder page) |
| 22 | Purchase orders | `/buying/orders` | Done |
| 23 | Goods receipt | `/buying/receipts` | Done |
| 24 | Purchase bill with TDS | `/buying/bills` | Done |
| 25 | Payables | `/payments/payables` | Done |
| 26–28 | Items, Warehouses, Stock ledger | `/stock` (menu "Inventory") | Not built (placeholder page) |
| 29–30 | E-invoices, E-Way Bill | none yet (menu "GST") | Not built |
| 31 | GSTR-1 | `/gst` | Not built (placeholder page) |
| 32 | GST reconciliation | none | Later phase (needs GSTR-2B data) |
| 33 | TDS | `/tds` | Not built (placeholder page) |
| 34 | WhatsApp | none | End of Phase 1 |
| 35 | Reports | `/reports` | Not built (placeholder page) |
| 36–38 | Organisation settings, Users and roles, Integrations | `/settings` | Not built (placeholder page). Desk covers these for now. |
| 39 | Tally import | none | Later phase |

Every menu entry without a screen opens a placeholder (`web/src/app/(app)/[...slug]/page.tsx`). When you add a real page at that path, Next.js uses it instead; nothing else to change.

Screens ERPNext has but Lumen has no design for: Lead, Opportunity, Request for Quotation, Supplier Quotation, Payment Entry form (ours is built from Receivables), BOM, Work Order, Stock Entry, Trial Balance, P&L, Balance Sheet, GSTR-3B. Ask the design team before building them, or follow the patterns of the nearest Lumen screen.

---

## What is built, in detail

### Frontend (`web/`)
- **Design system** `web/src/components/brand/`: tokens, primitives, form fields in ERPNext formats, DataTable, app shell. Preview at `/design-system`. [05](05-frontend.md#design-system-srccomponentsbrand), D17–D20.
- **App frame:** login, session (`get_session_info`), a menu filtered by ERPNext roles, breadcrumbs, mobile drawer. [05](05-frontend.md#the-app-frame), D22.
- **Data layer** `web/src/lib/`: `frappe.ts` (fetch, CSRF, errors), `frappe-docs.ts` (Frappe's own `frappe.client` APIs and the mapper functions), `queries.ts` (TanStack Query hooks). [05](05-frontend.md#calling-frappe-the-data-layer), D23.
- **Shared document parts** `web/src/app/(app)/_transaction/`: the list page, loader, draft hook (calculated by ERPNext while you type), actions, items table, summary, party card, role lists. Every sales and buying document uses them. D24, D25, D28.
- **Payments** `web/src/app/(app)/payments/_payment/`: one payment card for both sides. D27.
- **Screens:** see the table above; each is described in [05](05-frontend.md#sales-document-forms-quotations-sales-orders-delivery-notes-sales-invoices).

### Backend (`custom_erp_backend`)
- `api/session.py` `get_session_info`: user, roles, CSRF token, company, currency, companies, today, setup state.
- `api/transaction.py` `prepare`: fills and calculates any sales or buying document without saving it (prices, addresses, GST, TDS for bills, stock per row).
- `api/payment.py` `prepare_payment`: builds a Payment Entry with ERPNext's `get_payment_entry` from the invoices or bills it settles.
- `dev/sample_data.py` `create`: test company GST setup, items, customers, suppliers with TDS, bank, opening stock, Rejected Goods warehouse, Professional Fees account (developer mode only).
- No custom DocTypes, no fixtures, no hooks yet. [04](04-backend-app.md).

### Permission rules found on the way (standard ERPNext, recorded as decisions)
- Sales roles can't open Sales Invoices at all; Accounts User can't cancel them (D26).
- Only Purchase User can make goods receipts: stock roles can't read the supplier's address (D29).
- Accounts User can't read Purchase Orders, so accountants bill from goods receipts (D30).

Keep checking each new screen with a user who has only the target role. Administrator sees everything, so testing with it hides permission problems.

---

## What is left, module by module

The order below is a suggestion: each item lists what to build, which ERPNext pieces it uses, the roles, and what makes it done. Before starting one, run that flow in Desk (`/app`) once to see the fields and the permissions, then copy the pattern of the nearest finished screen.

### 1. Inventory: Items, Warehouses, Stock ledger (Lumen 26–28)
- **Why first:** stock users see only placeholders today.
- **Build:**
  - `/stock/items`: list and form for Item (code, name, group, HSN, UOM, stock item or not, GST template, price). Copy `sales/customers/` for the list with an add dialog, or `_transaction/` if a full form is needed.
  - `/stock/warehouses`: list of Warehouse with stock value per warehouse.
  - `/stock/ledger`: ERPNext's "Stock Ledger" and "Stock Balance" reports through `frappe.desk.query_report.run` (add a `useReport` hook in `lib/queries.ts`).
  - The menu entry "Inventory" becomes a group with these three pages (`web/src/app/(app)/navigation.tsx`).
- **Roles:** Stock User / Stock Manager / Item Manager (menu constant `STOCK`).
- **Later in this module:** Stock Entry (Material Receipt, Issue, Transfer). No Lumen design.
- **Done when:** a stock user can find an item, see its stock per warehouse and its ledger, and the numbers match Desk's Stock Balance.

### 2. Reports: Trial Balance, P&L, Balance Sheet (Lumen 35)
- **Build:** `/reports` as a hub, each report through `frappe.desk.query_report.run` with company, fiscal year and dates as filters, shown with DataTable. ERPNext's report names: "Trial Balance", "Profit and Loss Statement", "Balance Sheet", "General Ledger", "Accounts Receivable", "Accounts Payable".
- **Roles:** Accounts User / Accounts Manager. Check each report's roles in Desk ("Report" DocType).
- **Done when:** the numbers match Desk's reports for the end-to-end example (see the results above).

### 3. GST and TDS (Lumen 29–31, 33)
- **Set up first:** GST Settings with e-invoice and e-way bill on, in **sandbox mode**; a company GSTIN that India Compliance's sandbox accepts (see their docs). The practice in [docs/10](10-erpnext-practice-manufacturing-session-3.md#8-e-way-bill-and-e-invoice-sandbox-mode) did this in Desk.
- **E-invoices:** list sales invoices by `einvoice_status`; "Generate" calls India Compliance's `generate_e_invoice` (`india_compliance/gst_india/utils/e_invoice.py:141`). Show the IRP's rejection reason from e-Invoice Log. The invoice paper view already shows the IRN and status when present.
- **E-Way Bill:** `generate_e_waybill` (`india_compliance/gst_india/utils/e_waybill.py:163`); transporter and vehicle are already on the Delivery Note form.
- **GSTR-1:** India Compliance's "GSTR-1" DocType for a month: B2B, B2C, credit notes, errors, JSON export. A CA files it in Phase 1.
- **TDS:** deductions from the "Tax Withholding Details" report, the TDS payable balance, and the categories (India Compliance creates them).
- **Roles:** Accounts User / Accounts Manager.
- **Done when:** the Phase 1 goal in [01](01-overview.md#phase-1-goals) holds: an invoice from our screens gets an IRN and an e-way bill in sandbox and shows in that month's GSTR-1.

### 4. Purchase requisitions (Lumen 21)
- **Build:** `/buying/requisitions`: Material Request with `material_request_type = "Purchase"`, as a `_transaction` document (list, new, [name]). "Make purchase order" opens `/buying/orders/new?request=NAME` using `erpnext.stock.doctype.material_request.material_request.make_purchase_order` (the same pattern as `?quotation=` on sales orders, D25). A request has items, quantities, a required-by date and a warehouse, but no party, prices or taxes, so it may not need `prepare` at all. If it does, add it to `SUPPORTED` in `api/transaction.py` (the list of doctypes `prepare` accepts; its party handling assumes a customer or supplier).
- **Roles:** Purchase and Stock roles (menu entry already set).
- **Done when:** request → order → receipt → bill works, and the request shows "Ordered".

### 5. Dashboards (Lumen 9, 10, 19)
- **Build:** Home, Sales overview (`/sales`), Purchases overview (`/buying`). Totals with `useDocSum` / `useDocCounts`; ageing from the "Accounts Receivable" and "Accounts Payable" reports. Lumen's "Bills awaiting approval" needs a Purchase Invoice approval workflow, which doesn't exist yet: leave it out or decide the workflow first (add a decision to 06).
- **Done when:** the numbers match the lists and reports they summarise.

### 6. Onboarding and organisation (Lumen 1–6, 8)
- **Build:**
  - The setup wizard on a fresh site, calling Frappe's `setup_complete` (`frappe/desk/page/setup_wizard/setup_wizard.py:78`) with the wizard's fields. `get_session_info` already returns `setup_complete`, so the app frame can send a new site to the wizard.
  - The team step creates users with roles.
  - "Choose organisation": pick the default company from `companies`.
- **Fields Lumen shows that ERPNext lacks** (for example "business type") become custom fields, added as fixtures in our app ([04](04-backend-app.md#customizing-standard-erpnext-documents)).
- **Done when:** a brand-new site can be set up from our screens without Desk.

### 7. Gaps in the finished screens
- **Amend:** a cancelled document shows a note; ERPNext's "Amend" (copy and resubmit) has no button yet.
- **Returns:** credit notes (sales return) and debit notes (purchase return) aren't built.
- **On the invoice:** Send on WhatsApp, Send reminder, Export.
- **Selling:** Lead and Opportunity (no Lumen design).
- **Buying:** Request for Quotation and Supplier Quotation (no Lumen design).
- **Print:** a Lumen print format for the tax invoice (today the PDF uses India Compliance's "GST Tax Invoice").

### 8. Tests
- Turn [`tests/e2e/`](../tests/e2e/README.md) into a Playwright Test suite with fixtures for the test users, and run it in CI.
- Add Python flow tests in the backend (`tests/test_o2c_flow.py`, `tests/test_p2p_flow.py`): run each chain through ERPNext's mapper functions and check the stock ledger, GL, GST and TDS.

### 9. Deployment
- **Not started.** The cloud is not chosen (D16).
- The backend app is not in `apps.json` yet because its repo is private: an image build needs a token (D10).
- The planned production layout is in [02 – Architecture](02-architecture.md#production-planned-not-built-yet).

### 10. Phase 2: manufacturing
- BOM, Work Order, material transfer, manufacture, costing. No Lumen designs.
- ERPNext's flow works: the example above made 10 tables through `zz_e2e.manufacture`, which calls the same functions Desk uses. [docs/10](10-erpnext-practice-manufacturing-session-3.md) walks through it in Desk.

### 11. WhatsApp (Lumen 34)
- At the end of Phase 1: sending invoices and payment reminders. Not designed in the backend yet; add a decision to 06 before starting.

---

## How to build the next screen (recipe)

1. **Run it in Desk** as a user with only the target role. Note the fields, the buttons and any permission errors.
2. **Pick the pattern:**
   - a list with an add dialog → `sales/customers/`,
   - a document with items → any `_transaction` screen (for example `buying/orders/`),
   - a report → new, through `frappe.desk.query_report.run`.
3. **Use ERPNext's functions, not your own maths:** totals and taxes come from `prepare`, the next document from `make_*` mappers through `useMappedDoc`, payments from `prepare_payment`.
4. **Add the menu entry and roles** in `navigation.tsx`; button rules go in `_transaction/roles.ts`.
5. **Check:** `npx tsc --noEmit && npx eslint .` and `npx next build` in `web/` (in the `web` container), then a browser run as the real role, at desktop and 390 px width.
6. **Update the docs in the same branch:** 05 (the screen), 06 (a new decision if you chose something), 01 (status) and this file.
7. **Branch, push, pull request.** If the screen needs a backend change, merge the backend PR first ([07](07-git-workflow.md)).

---

## Traps worth knowing

- **Next.js 16.5 keeps visited pages mounted but hidden.** Browser tests must use `.filter({ visible: true })`.
- **Cache Components:** read route params inside Suspense. After adding routes, run `npx next typegen`.
- **A POST when a page opens needs the CSRF token,** which arrives with the session: wait for `useSession()` first.
- **The first request to a route** compiles it in `next dev` (up to 30 s).
- **v16 counts need** `{"COUNT": "*", "as": "count"}` in `frappe.client.get_list`.
- **v16 has no "default warehouse" in Stock Settings:** Company.default_warehouse is the fallback.
- **Number fields select their text on focus** (layout effect). Don't change that to `requestAnimationFrame`: typing then appends to the old value.
- **An order for services stays "To Receive"** after it is billed; that is ERPNext's behaviour.
- **Stock moved between two warehouses that use the same stock account** posts no GL entry. That is correct.
- **Git on Windows:** run git inside WSL, and set your work identity per repo ([07](07-git-workflow.md#identity)).

---

## Things that lived outside the repos

| What | Where it was | Now |
| --- | --- | --- |
| Lumen screen designs | Nitish's laptop | Extracted screens in `docs/design/lumen-screens/`; the full file is with the design team |
| Phase 1 implementation plan (Docker, GCP idea, screen map, milestones) | Nitish's laptop (`ERPNext-phase-1-implementation-plan.md`) | Its screen map and milestones are folded into this document. The GCP part is not decided (D16). |
| Browser test scripts and helpers | a temporary folder | `tests/e2e/` |
| Learning notes on Frappe and ERPNext | Nitish's personal notes | The practice sessions 08–11 in this folder cover the same flows |
