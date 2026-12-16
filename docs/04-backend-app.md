# 04 – Backend app: `custom_erp_backend`

## What it is

`custom_erp_backend` is **our own Frappe app**, in the repo [custom-erp-backend](https://github.com/Tyloones-Development/custom-erp-backend). Every backend change we make goes here: APIs for the frontend, new DocTypes, hooks, and customizations of standard ERPNext documents.

We never edit `frappe`, `erpnext` or `india_compliance`. Those apps are downloaded by bench and get replaced on every upgrade, so any edit there would be lost and would block upgrades.

In development it sits at `development/frappe-bench/apps/custom_erp_backend/`, cloned from its own repo (see [02 – Architecture](02-architecture.md)).

## Required apps

In `custom_erp_backend/hooks.py`:

```python
required_apps = ["erpnext", "india_compliance"]
```

When the app is installed on a site, Frappe first installs these two if they are missing. So our code can always rely on ERPNext and India Compliance being there.

## Folder structure

```
custom_erp_backend/                 ← repo root (bench installs apps from here)
├── custom_erp_backend/             ← the Python package
│   ├── api/                        APIs for the Next.js frontend (one file per area)
│   │   ├── session.py              who is logged in: roles, company, today, CSRF token
│   │   ├── transaction.py          fill and calculate a sales or buying document without saving it
│   │   └── payment.py              build a payment against invoices without saving it
│   ├── dev/
│   │   └── sample_data.py          test company GSTIN, items, customers, suppliers, bank (developer mode only)
│   ├── hooks.py                    how the app plugs into Frappe (events, overrides, fixtures)
│   ├── modules.txt                 the app's modules ("Custom Erp Backend")
│   ├── patches.txt  patches/       data migration patches
│   ├── custom_erp_backend/         the default module (DocTypes go here)
│   ├── config/  public/  templates/  www/
│   └── __init__.py                 app version
├── pyproject.toml
├── .pre-commit-config.yaml         ruff, eslint, prettier, pyupgrade
├── LICENSE                         MIT
└── README.md
```

## APIs

Our APIs live in `custom_erp_backend/api/`, one file per area. Each becomes a URL:

```
custom_erp_backend/api/session.py → get_session_info()
      ↓
/api/method/custom_erp_backend.api.session.get_session_info
```

| Method | URL | Returns |
| --- | --- | --- |
| GET | `/api/method/custom_erp_backend.api.session.get_session_info` | Logged out: `{"user": "Guest"}`. Logged in: `user`, `full_name`, `user_image`, `user_type`, `roles`, `company`, `currency`, `companies`, `today`, `setup_complete`, `csrf_token`. |
| POST | `/api/method/custom_erp_backend.api.transaction.prepare` | Body: `doc` (the document being edited, saved or not) and `party_changed`. Returns the same document filled and calculated by ERPNext, **not saved**. Quotation, Sales Order, Delivery Note, Sales Invoice, Purchase Order, Purchase Receipt and Purchase Invoice only. |
| POST | `/api/method/custom_erp_backend.api.payment.prepare_payment` | Body: `allocations` (`[{reference_doctype, reference_name, allocated_amount}]`, sales or purchase invoices of one party), `paid_amount`, `mode_of_payment`, `posting_date`. Returns a Payment Entry built by ERPNext, **not saved**. |

**Why `get_session_info` exists:** for a logged-in user, Frappe accepts POST, PUT and DELETE only with the session's CSRF token in the header `X-Frappe-CSRF-Token` (checked in `frappe/auth.py`, `validate_csrf_token`). Desk gets the token from its own page HTML. Our Next.js frontend has no such page, so it asks this API. The token comes from Frappe's own `frappe.sessions.get_csrf_token()`.

The other fields feed the app frame: `roles` decide which menu entries show, `company` and `currency` are the defaults for new documents, and `today` is the server's date (system time zone), so the browser clock never decides a posting date. `user_type` is "System User" for staff; portal accounts ("Website User") get a "can't use the app" page.

**Why `prepare` exists:** in Desk, picking a customer or an item fills prices, addresses, GST and totals at once, with about 7,000 lines of ERPNext JavaScript that our frontend does not have. `prepare` does the same with ERPNext's own Python, on a copy that is never saved ([D24](06-decisions.md#d24--sales-forms-are-calculated-by-erpnext-on-the-server-without-saving)):

```
 browser: customer = Kiran Retail, items = [CHAIR-ERGO × 2]
   │  POST prepare {doc, party_changed: true}
   ▼
 1. permission check: create (new) or write (existing) on that DocType
 2. savepoint, then frappe.get_doc(doc)              ← an unsaved document in memory
 3. party_changed → get_party_details(...)           ← India Compliance adds place of supply,
    copy addresses, GSTINs, tax template, tax rows      GSTINs and the IGST or CGST+SGST template
 4. set_missing_values()                             ← item name, UOM, price, HSN, item tax template
    calculate_taxes_and_totals(), set_total_in_words()
 5. return doc.as_dict(); roll back to the savepoint ← nothing is written
```

**Buying documents** work the same way with the supplier: `get_party_details` with `party_type="Supplier"` gives the supplier's address and GSTIN, the input GST template (in-state or out-of-state) and the supplier's TDS category; prices come from the buying price list. New rows get the DocType's defaults first (`_set_defaults`, as a new Desk form does), so a purchase bill row has "Consider for Tax Withholding" on. On a **Purchase Invoice**, `prepare` then runs ERPNext's own TDS calculation, the same call `PurchaseInvoice.validate` makes (`PurchaseTaxWithholding(doc).on_validate()`, `erpnext/accounts/doctype/purchase_invoice/purchase_invoice.py:327`): with the supplier's category, rate and threshold (India Compliance's categories, for example Professional Fees 10% above ₹50,000), it adds a "TDS Payable" tax row that is deducted, so the bill's total is what the company pays. Below the threshold there is no TDS row.

Rates the user typed are kept (only empty rates take the price list rate). For documents whose rows have `actual_qty` (Delivery Note, Sales Invoice, Sales Order), `prepare` reads each row's stock in its warehouse again, because ERPNext fills it only once, when the item is picked; rows of items not kept in stock (services) get `null`. The real save still goes through `frappe.client.save`, where ERPNext validates and calculates again, so `prepare` can never let a wrong value in.

**Why `prepare_payment` exists:** in Desk a payment is made with "Create → Payment" on an invoice, then "Get Outstanding Invoices" and allocating by hand, in JavaScript. `prepare_payment` starts from ERPNext's own `get_payment_entry` for the first invoice (party, party account, bank account, payment type), replaces the references with the user's allocations (each filled by ERPNext's `get_reference_details`), sets the mode of payment's account for the company, and lets ERPNext work out the totals (`set_amounts`: allocated, unallocated, difference). A sales invoice makes a "Receive" entry, a purchase invoice a "Pay" entry. Paying more than is allocated leaves the rest unallocated, as an advance. The frontend saves and submits the result with `frappe.client`, where ERPNext validates it again (for example, a bank payment needs a reference number and date).

### Sample data for development

`custom_erp_backend/dev/sample_data.py` makes the dev site ready for the selling and buying screens: it registers the company for GST in Delhi (a test GSTIN and address, only if it has none), and adds 6 items with HSN/SAC codes, 18% GST and selling prices, plus 4 customers (Sharma Traders in Delhi for CGST + SGST, Kiran Retail in Maharashtra and Nova Systems in Karnataka for IGST, and an unregistered Walk-in Customer). It also puts 50 of each stock item into the company's default warehouse as opening stock (a Stock Reconciliation "Opening Stock" against the Temporary Opening account, at 60% of the selling price, so it shows in no income or expense), only for items with no stock there, so deliveries can be submitted. For buying, it adds a consulting service, buying prices (60% of the selling price), 3 suppliers with PAN, GSTIN and address (Apex Furniture Supplies in Delhi with no TDS; Bright Consulting LLP in Maharashtra with TDS 194J "Professional Fees - Company", 10% above ₹50,000; Metro Contractors in Karnataka with TDS 194C "Payment to Contractors (Others) - Company", 2%), a bank account "HDFC Bank" that becomes the company's default and the account of the bank modes of payment (Wire Transfer, Cheque, Bank Draft), a "Rejected Goods" warehouse for goods refused at receipt, and a "Professional Fees" expense account (under Indirect Expenses) set on the consulting item, so a consultant's bill is not booked as cost of goods sold. The GSTINs are made up but have valid check digits. It runs only in developer mode and skips what exists:

```bash
bench --site dev.localhost execute custom_erp_backend.dev.sample_data.create
```

### We do not wrap standard ERPNext data

For standard documents (Customer, Item, Sales Order, ...), the frontend uses **Frappe's built-in API**. It already checks permissions and runs ERPNext's validations:

| Need | Built-in API |
| --- | --- |
| List documents, count them | `frappe.client.get_list`, `frappe.client.get_count` |
| Read one document | `frappe.client.get` |
| Create or update | `frappe.client.save` |
| Submit, cancel, delete | `frappe.client.submit`, `frappe.client.cancel`, `frappe.client.delete` |
| Make the next document in a chain | `frappe.model.mapper.make_mapped_doc` with `method` (e.g. `erpnext.selling.doctype.quotation.quotation.make_sales_order`) and `source_name` |

All are called as `/api/method/<name>`. The frontend wraps them in `web/src/lib/frappe-docs.ts` (see 05-frontend, "Calling Frappe: the data layer").

We write our own API only when the built-in ones are not enough: combining several calls into one for a screen, logic ERPNext does not have, or ERPNext logic that only Desk's JavaScript calls (like `prepare`).

### How to add an API

1. Pick or create a file in `custom_erp_backend/api/`, for example `selling.py`.
2. Write a function with the `@frappe.whitelist()` decorator:
   ```python
   import frappe

   @frappe.whitelist(methods=["GET"])
   def get_sales_summary(customer: str) -> dict:
       """Short description of what it returns and who uses it."""
       frappe.has_permission("Customer", "read", customer, throw=True)
       ...
   ```
   - `methods=["GET"]` for reading, `methods=["POST"]` for changing data.
   - Add `allow_guest=True` **only** if logged-out users must call it.
   - Check permissions for anything the user should not see.
3. Call it at `/api/method/custom_erp_backend.api.selling.get_sales_summary`. No restart is needed in developer mode; restart `bench start` if it does not show up.
4. Add it to the API table in this page and in the backend repo's README.

## Customizing standard ERPNext documents

When a client needs an extra field or a changed property on a standard DocType (for example a "Delivery Slot" field on Sales Order):

1. Add it in Desk with **Customize Form**. It is stored in the database (as a Custom Field or Property Setter), not in ERPNext's code.
2. Ship it with our app as **fixtures**: list it under `fixtures` in `hooks.py`, then run
   ```bash
   bench --site dev.localhost export-fixtures --app custom_erp_backend
   ```
   This writes JSON files into our app. On other sites, `bench migrate` loads them.

Per-client customizations will need their own approach (for example one fixtures set per client). We will decide that with the first client.

## New DocTypes

With developer mode on, create the DocType in Desk and set its **Module** to `Custom Erp Backend`. Frappe writes its files (`.json`, `.py`, `.js`) into `custom_erp_backend/custom_erp_backend/doctype/<name>/`, and they get committed with the app.

## Code checks

The app uses `pre-commit` (ruff, eslint, prettier, pyupgrade). Turn it on once per clone:

```bash
cd /workspace/development/frappe-bench/apps/custom_erp_backend
pre-commit install
```

After that, each `git commit` checks and formats the changed files.
