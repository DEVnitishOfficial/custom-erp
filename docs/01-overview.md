# 01 – Overview

## What we are building

custom-erp is Tyloones' own product on top of **ERPNext v16**. ERPNext runs **headless** as the backend, and we build a new web frontend in **Next.js**, following our **Lumen** design.

In short: **ERPNext with a new look, not a new ERP.**

- ERPNext keeps doing the business work: documents, stock, accounting, taxes, permissions.
- **India Compliance** adds Indian GST, e-invoice, e-way bill, GSTR-1 and TDS.
- Our frontend shows the same documents and fields in the Lumen design.

## Ground rules

1. **Keep ERPNext standard.** Flows, DocTypes, fields and forms stay as ERPNext has them. We change the design, not how ERPNext works.
2. **Never edit Frappe, ERPNext or India Compliance code.** Anything we add or change goes into our own app, `custom_erp_backend`, or into Customize Form plus fixtures.
3. **New screens or backend changes only when needed**, usually for a client requirement.
4. **Leave room for per-client customization.** Clients will add their own fields and rules. The frontend should show them without a rewrite (see the open decision in [06 – Decisions](06-decisions.md)).
5. **Local development first.** The cloud for deployment (AWS, GCP or Azure) is not chosen yet, so nothing we build may depend on one cloud.

## Phase 1 goals

**Order to cash (O2C)** runs end to end:
quote → order → delivery → e-invoice → e-way bill → payment → GSTR-1

**Procure to pay (P2P)** runs end to end, with TDS:
PO → receipt → bill → payment

**WhatsApp** messages (invoice, payment reminder) come at the end of Phase 1.

## Phase 2 goals

- The GSTR-1 report from ERPNext matches what a CA would file (a CA checks one month).
- Stock valuation and the P&L / balance sheet match after a month of demo data.
- Manufacturing works: BOM → work order → finished goods → costing.

## The Phase 1 document chains

Each arrow is an ERPNext function that our frontend will call. We never build the next document by hand: these functions copy items, prices, taxes and links correctly.

Paths are inside `development/frappe-bench/apps/`, checked against ERPNext v16.63.0 and India Compliance v16.12.0.

```
ORDER TO CASH
Quotation
  │  make_sales_order        erpnext/erpnext/selling/doctype/quotation/quotation.py:438
  ▼
Sales Order
  │  make_delivery_note      erpnext/erpnext/selling/doctype/sales_order/sales_order.py:1462
  ▼
Delivery Note                (stock goes out)
  │  make_sales_invoice      erpnext/erpnext/stock/doctype/delivery_note/delivery_note.py:1020
  ▼
Sales Invoice ──▶ e-Invoice  india_compliance/india_compliance/gst_india/utils/e_invoice.py:141
              ──▶ e-Way Bill india_compliance/india_compliance/gst_india/utils/e_waybill.py:163
  │  get_payment_entry       erpnext/erpnext/accounts/doctype/payment_entry/payment_entry.py:3168
  ▼
Payment Entry (receive)
  ...month end ──▶ GSTR-1    (India Compliance DocType "GSTR-1")

PROCURE TO PAY
Material Request (purchase)
  │  make_purchase_order     erpnext/erpnext/stock/doctype/material_request/material_request.py:813
  ▼
Purchase Order
  │  make_purchase_receipt   erpnext/erpnext/buying/doctype/purchase_order/purchase_order.py:900
  ▼
Purchase Receipt             (stock comes in)
  │  make_purchase_invoice   erpnext/erpnext/stock/doctype/purchase_receipt/purchase_receipt.py:1711
  ▼
Purchase Invoice + TDS       TDS worked out by TaxWithholdingDetails
  │                            erpnext/erpnext/accounts/doctype/tax_withholding_category/tax_withholding_category.py:114
  │                          stored in "Tax Withholding Entry" rows (new in v16)
  │  get_payment_entry       erpnext/erpnext/accounts/doctype/payment_entry/payment_entry.py:3168
  ▼
Payment Entry (pay)          (pays the net amount after TDS)
```

A Sales Order can also go straight to a Sales Invoice (`make_sales_invoice`, sales_order.py:1646), and a Purchase Order to a Purchase Invoice (`make_purchase_invoice`, purchase_order.py:965).

## Where we are

| Step | Status |
| --- | --- |
| Dev container, pinned versions | Done |
| Bench and dev site `dev.localhost` (Frappe, ERPNext, India Compliance) | Done |
| Our backend app `custom_erp_backend` | Done |
| Next.js frontend skeleton, local proxy, login end to end | Done |
| Decide how screens are built | Done: hybrid ([D21](06-decisions.md#d21--screens-are-built-the-hybrid-way)) |
| Design system (Lumen tokens, components, fields, tables, layout) | Done |
| App frame: login, session, menu by role | Done |
| Data layer for ERPNext documents, first screen (Customers) | Done |
| Selling screens: Quotations (list, form, GST calculated by ERPNext) | Done |
| Selling screens: Sales Orders (from a quotation, progress, hold, close) | Done |
| Selling screens: Delivery (pending deliveries, delivery notes with stock per row) | Done |
| Selling screens: Sales Invoices (from an order or delivery, paper view, PDF, balance due) | Done |
| Payments: Receivables (receive against several invoices, record payment from an invoice) | Done |
| Buying screens: Suppliers (GSTIN, TDS, payable) and Purchase Orders | Done |
| Buying screens: Goods receipt (accepted and rejected quantities) | Done |
| Buying screens: Bills with TDS, Payables | Done |
| End-to-end example (buy, manufacture in the backend, sell, pay; books checked) | Done, 2026-12-16 |
| Inventory: Items, Warehouses, Stock ledger | Done, 2026-12-19 |
| Reports: Profit and loss, Balance sheet, Trial balance, General ledger, Receivables and Payables ageing | Done, 2026-12-19 |
| GST and TDS (e-invoice, e-way bill, GSTR-1), requisitions, dashboards | Not started |
| Onboarding wizard (Lumen 1–6), choose organisation | Not started (design preview only) |
| Automated tests in CI | Not started (reference scripts in `tests/e2e/`) |
| WhatsApp | Not started (end of Phase 1) |
| Deployment (cloud not chosen) | Not started |

What each open item needs, and how to build it: [12 – Status and handover](12-status-and-handover.md#what-is-left-module-by-module).
