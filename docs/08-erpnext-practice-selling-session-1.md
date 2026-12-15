# 08 – ERPNext practice, Session 1: company setup and selling

**Goal:** run one complete business story in ERPNext by hand, so you understand what each document does, and what it does *not* do, to money and stock.

**Who this is for:** team members new to ERPNext. Follow the steps in order on your own test site. Each step says what to click, what to type, what to check afterwards, and why.

**Versions used:** ERPNext v16 + India Compliance on a Frappe Cloud site. Code references point to the v16 source (`erpnext/...`, `india_compliance/...`).

---

## 0. The story we are simulating

**ABC Manufacturing** (Delhi) makes stainless steel water bottles.

| Role | Name |
| --- | --- |
| Our company | ABC Manufacturing (abbreviation `ABC`), Delhi |
| Customer | XYZ Retail Store, Delhi |
| Suppliers | Delhi Steel Traders (Delhi), National Steel Suppliers (Haryana) |
| Finished product | SS Water Bottle 1L, sold at ₹500 |
| Raw materials | SS Sheet 304 (₹200/kg), Bottle Cap (₹10), Packaging Box (₹15) |
| Order | 100 bottles, ₹50,000 + 18% GST = ₹59,000 |

The full practical has four sessions. **This document covers Session 1.**

```
Session 1  Company setup + Selling   Lead → Opportunity → Customer → Quotation → Sales Order
Session 2  Buying                    Material Request → RFQ → Supplier Quotation → PO → Receipt → Invoice → Payment
Session 3  Manufacturing + Delivery  BOM → Work Order → Stock Entries → Delivery Note → Sales Invoice → Payment
Session 4  Accounting + GST check    General Ledger, Stock Ledger, Receivable/Payable, GST reports
```

> **Rule for the whole practical:** don't create anything "extra" that a step doesn't ask for. ERPNext already creates a lot during setup, and duplicates cause confusion later.

---

## 1. Create the site and run the setup wizard

Create a Frappe Cloud site with **ERPNext** and **India Compliance**. Then fill in the setup wizard. On the last step ("Set up your company"), enter:

| Field | Value | Why |
| --- | --- | --- |
| Company GSTIN | *leave blank* | We add a test GSTIN later, on the company address |
| Company Name | `ABC Manufacturing` | |
| Company Abbreviation | `ABC` | Added to everything the company owns: `Cash - ABC`, `Stores - ABC` |
| Default GST Rate | `18.0` | India Compliance creates 18% tax templates from this |
| Chart of Accounts | India - Chart of Accounts | Indian accounting structure |

Click **Finish**.

After the wizard you land on **Setup → Home**, which shows a "Get to know ERPNext" checklist. **Ignore it**, and click **Skip** on "Invite your team". We add users later.

---

## 2. Check the Company

**What it is:** the business whose books ERPNext keeps. Every invoice, warehouse and account belongs to one company.

**Steps:**
1. Left sidebar → **Company** → open **ABC Manufacturing**.
2. **Details** tab, check:
   - Abbr = `ABC`
   - Default Currency = INR
   - Country = India
3. **Accounts** tab, check:

| Field | Expected | Meaning |
| --- | --- | --- |
| Default Receivable Account | Debtors - ABC | Money **customers owe us** |
| Default Payable Account | Creditors - ABC | Money **we owe suppliers** |
| Default Cash Account | Cash - ABC | |
| Default Income Account | Sales - ABC | Where sales revenue goes |
| Default Cost of Goods Sold Account | Cost of Goods Sold - ABC | |
| Default Bank Account | *empty for now* | We fill it in step 7 |

4. **Don't click Save.** Nothing has changed.

> **Tip:** a form may show a yellow **"Not Saved"** badge just from opening it. If you didn't change anything on purpose, leave the page without saving.

---

## 3. Check the Warehouses

**What it is:** a place where stock sits. Every quantity in ERPNext means "X units of item Y **in warehouse Z**".

**You don't need to create any.** ERPNext creates them when the company is saved (`erpnext/setup/doctype/company/company.py`, `create_default_warehouses`).

**Steps:** search **Warehouse** → switch to **Tree View**. You should see:

```
All Warehouses - ABC          (group = folder, cannot hold stock)
 ├── Stores - ABC             → raw materials (steel, caps, boxes) arrive here
 ├── Work In Progress - ABC   → materials while being turned into bottles
 ├── Finished Goods - ABC     → finished bottles, ready to sell
 └── Goods In Transit - ABC   → not used in our story
```

---

## 4. Check the Fiscal Year

**What it is:** the 12-month accounting period. India uses **1 April → 31 March**. ERPNext won't post an invoice or payment whose date falls outside every fiscal year.

**Steps:** search **Fiscal Year** → open the current one (for example `2026-2027`). Check:
- Year Start Date = 01-04-2026
- Year End Date = 31-03-2027
- **Companies** table: empty means the year applies to all companies. That's fine.

Don't save.

---

## 5. Look at the Chart of Accounts

**What it is:** a tree of accounts. Folders are **groups**. Only leaves (**ledgers**) hold money.

**The five roots:**

| Root | Meaning | Example in our story |
| --- | --- | --- |
| Assets | What we own | Bank, Cash, Stock, Debtors |
| Liabilities | What we owe | Creditors, Output GST |
| Equity | Owner's money | Capital |
| Income | Money earned | Sales ₹50,000 |
| Expenses | Money spent | Cost of Goods Sold |

**Steps:** sidebar (Accounts) → **Chart of Accounts**. Expand the tree and find these ledgers:

```
Application of Funds (Assets)
 └── Current Assets
      ├── Accounts Receivable → Debtors - ABC
      ├── Bank Accounts       → (empty; we add HDFC Bank in step 7)
      ├── Cash In Hand        → Cash - ABC
      ├── Stock Assets        → Stock In Hand - ABC
      └── Tax Assets          → Input Tax CGST / SGST / IGST - ABC
Source of Funds (Liabilities)
 └── Current Liabilities
      ├── Accounts Payable    → Creditors - ABC
      ├── Duties and Taxes    → Output Tax CGST / SGST / IGST - ABC
      └── Stock Liabilities   → Stock Received But Not Billed - ABC
Income   → Direct Income → Sales - ABC
Expenses → Direct Expenses → Stock Expenses → Cost of Goods Sold - ABC
```

All balances are ₹0.00, because there are no transactions yet.

**Why is Input GST an asset and Output GST a liability?**
- **Input Tax** = GST **we paid** to suppliers. We can claim it back from the government, so it works like money owed to us → **Asset**.
- **Output Tax** = GST **we collected** from customers. We must pay it to the government → **Liability**.

These accounts were created by India Compliance (`india_compliance/gst_india/data/tax_defaults.json`).

---

## 6. Make the company GST-registered (GSTIN + address)

**Why this step matters:** the setup wizard left GSTIN blank, so the company's **GST Category = Unregistered**. For an unregistered company with no GSTIN, India Compliance adds **no GST** to invoices (`india_compliance/gst_india/overrides/transaction.py`, `is_indian_registered_company`). To see CGST/SGST in our practice, the company needs a GSTIN.

**Terms:**
- **GSTIN:** a 15-character GST number, for example `07ABCCA1234A1ZI`.
  - `07` = state code (07 = Delhi, 06 = Haryana)
  - next 10 characters = PAN
  - last character = a **check digit** computed from the others. A wrong check digit is rejected.
- **GST Category:** *Registered Regular* = a normal GST-registered business.
- Each invoice takes the company's GSTIN **from the company address**. Same state on both sides → CGST + SGST. Different states → IGST.

### Test GSTINs for this practice

These are made-up numbers with a valid check digit. **Use them only on a test site, never on a real invoice.**

| Party | Test GSTIN | State |
| --- | --- | --- |
| ABC Manufacturing (us) | `07ABCCA1234A1ZI` | Delhi |
| XYZ Retail Store (customer) | `07XYZCR5678B1ZQ` | Delhi |
| Delhi Steel Traders (supplier) | `07DELCS1111C1ZM` | Delhi |
| National Steel Suppliers (supplier) | `06NATCS2222D1Z6` | Haryana |

### 6A. Company GST fields

Company → ABC Manufacturing → **Details** tab → **Tax Details**:
- GSTIN / UIN = `07ABCCA1234A1ZI`
- GST Category = **Registered Regular**
- **Save**

### 6B. Company address

On the Company form → **New Address** (or search **Address → New**):

| Field | Value |
| --- | --- |
| Address Title | ABC Manufacturing |
| Address Type | Billing |
| Address Line 1 | Plot 12, Okhla Industrial Area |
| City | New Delhi |
| State | Delhi |
| Postal Code | 110020 |
| Country | India |
| GSTIN / UIN | `07ABCCA1234A1ZI` |
| GST Category | Registered Regular |
| Is Your Company Address | ✅ |
| Links | Company → ABC Manufacturing |

**Save.** Check that GST State = Delhi and GST State Number = 07.

### "Invalid" under the GSTIN: is it a problem?

The address saves fine, but a red **"Invalid · Synced just now"** label appears under the GSTIN. That's expected:

| Check | Where it runs | Test GSTIN |
| --- | --- | --- |
| Format + check digit | Offline, in code | ✅ passes, so Save works |
| "Is it really registered with the government?" | Online, through the India Compliance API (Frappe Cloud sites have it enabled) | ❌ "Invalid", because the number is made up |

The online lookup happens because of **GST Settings → "Autofill Party Information based on GSTIN"** (ON by default). It's only a label.

What **would** block transactions is **GST Settings → "Refresh and Validate GSTIN Status in Transactions"**. With it ON, submitting an invoice for a party whose GSTIN status isn't Active fails. **Check that it's unticked** on your test site (it's off by default). On a real client site it should be ON.

> **Local bench note:** a self-hosted / local site has no India Compliance API secret unless you add one, so the online lookup never runs there and no "Invalid" label appears. Only the offline check runs.

---

## 7. Create the Bank account

**What it is:** a ledger with **Account Type = Bank**. Payments to suppliers go out of it, and payments from customers come into it. **Default Bank Account** on the company is the ledger that Payment Entry picks automatically.

**Steps:**
1. Chart of Accounts → expand **Current Assets → Bank Accounts** → **Add Child**.

| Field | Value |
| --- | --- |
| Account Name | `HDFC Bank` |
| Is Group | ❌ |
| Account Type | Bank |
| Account Currency | INR |

2. **Create** → `HDFC Bank - ABC` appears under Bank Accounts.
3. Company → **Accounts** tab → **Default Bank Account** = `HDFC Bank - ABC` → **Save**.

**Company setup done.**

---

## 8. Create the Items

**What it is:** the Item master is the "product card" that buying, selling, stock and manufacturing all read from.

**Terms:**
- **Item Code:** unique ID, for example `RM-001`.
- **Item Group:** category. *Raw Material* and *Products* already exist.
- **Default Unit of Measure (stock UOM):** the unit stock is counted in (Kg, Nos).
- **Maintain Stock:** ✅ = ERPNext tracks the quantity per warehouse. Tick it for all four items.
- **HSN/SAC:** the GST classification code. India Compliance requires it.
- **Item Tax Template:** the item's GST rate. India Compliance created `GST 18% - ABC`.

### Where the fields are in v16

The v16 Item form has tabs, and some fields aren't where older guides say:

| Field | Tab |
| --- | --- |
| Item Code, Item Name, Item Group, HSN/SAC, Default Unit of Measure, Maintain Stock, Standard Selling Rate | **Details** |
| **Item Defaults** table (Company + Default Warehouse) | **Accounting** (not Inventory) |
| Taxes table (Item Tax Template) | **Tax** |

### Steps

Search **Item → New** (if a small popup opens, click **Edit Full Form**). Create these four:

| Item Code | Item Name | Item Group | UOM | HSN/SAC | Default Warehouse (Accounting tab) | Item Tax (Tax tab) |
| --- | --- | --- | --- | --- | --- | --- |
| `RM-001` | SS Sheet 304 | Raw Material | Kg | `721933` | Stores - ABC | GST 18% - ABC |
| `RM-002` | Bottle Cap | Raw Material | Nos | `392350` | Stores - ABC | GST 18% - ABC |
| `RM-003` | Packaging Box | Raw Material | Nos | `481910` | Stores - ABC | GST 18% - ABC |
| `FG-001` | SS Water Bottle 1L | Products | Nos | `732393` | Finished Goods - ABC | GST 18% - ABC |

Notes:
- If **Barcodes** (Inventory tab) has an empty row and Save complains about it, delete that row.
- We use 18% for all items **for practice only**. Real GST rates depend on the HSN code; confirm them for any real client.
- Don't set buying prices. They come from the supplier's quotation in Session 2.

### Selling price for the bottle

**Why:** when you pick FG-001 on a Quotation, ERPNext looks up its rate in the **Standard Selling** price list. With no price there, the rate comes out ₹0.

- **Price List:** a named rate card (*Standard Selling* for customers, *Standard Buying* for suppliers).
- **Item Price:** one row = item + price list + rate.

If you filled **Standard Selling Rate = 500** while creating FG-001, ERPNext created the price already. Otherwise:

FG-001 → **Pricing** tab → **Add Price**:
- Price List = Standard Selling
- Rate = 500
- UOM = Nos

**Save.** The Pricing tab should show *Standard Selling · Selling · ₹500.00 · Nos*.

---

## 9. Create the Suppliers

**What it is:** a party we buy from. It's only a record, with no login.

**Why the address matters:** the supplier's state decides the GST on our purchases.
- Delhi supplier → us (Delhi) = same state → CGST 9% + SGST 9%
- Haryana supplier → us (Delhi) = different states → IGST 18%

Search **Supplier → New**:

| Field | Delhi Steel Traders | National Steel Suppliers |
| --- | --- | --- |
| Supplier Name | Delhi Steel Traders | National Steel Suppliers |
| Supplier Type | Company | Company |
| Supplier Group | Raw Material | Raw Material |
| Country | India | India |
| Billing Currency | INR | INR |
| GSTIN / UIN (Tax tab) | `07DELCS1111C1ZM` | `06NATCS2222D1Z6` |
| GST Category | Registered Regular | Registered Regular |
| Address Line 1 | 45, Naraina Industrial Area | Plot 8, Sector 37 |
| City | New Delhi | Gurugram |
| State | Delhi | Haryana |
| Postal Code | 110028 | 122001 |

If the quick-entry popup has no address fields: save the supplier, then **Address & Contact** tab → **New Address** (Link Document Type = Supplier).

**Check:** on each supplier, the **Tax** tab shows the GSTIN and Registered Regular, and **Address & Contact** shows the address with the right state.

---

## 10. Selling flow overview

```
 Lead ──────► Opportunity ──────► Customer ──────► Quotation ──────► Sales Order
 "might buy"  "wants 100 bottles"  "real party"     "our offer"      "confirmed order"

 Money moved: ₹0 at every step (no General Ledger entries)
 Stock moved: 0  at every step (Sales Order only *reserves* qty)
```

Each arrow is the **Create** button on the previous document. It runs a Python **mapper** function that copies the data across, so you don't type it again.

---

## 11. Lead

**What it is:** a *possible* customer. Nothing has been bought yet. Example: Ramesh from XYZ Retail Store filled in our website form.

**Status path:** Lead → Opportunity → Converted (became a Customer).

Search **Lead → New** (Edit Full Form if a popup opens):

| Field | Value |
| --- | --- |
| Salutation | Mr |
| First Name | Ramesh |
| Last Name | Gupta |
| Status | Lead |
| Email | `ramesh@xyzretail.test` |
| Mobile No | 9876543210 |
| Organization Name | **XYZ Retail Store** |
| Source | Website |

**Save** → for example `CRM-LEAD-2026-00001`. Your number may differ.

**Why both a person and an organization?** A lead is usually a **person** (Ramesh) who works for an **organization** (XYZ Retail Store). On conversion, the organization becomes the **Customer** and the person becomes its **Contact**.

---

## 12. Opportunity

**What it is:** a specific deal. A Lead is **who** might buy; an Opportunity is **what** they might buy and how much it's worth.

**Steps:**
1. On the Lead → **Create → Opportunity**. (Mapper: `erpnext/crm/doctype/lead/lead.py`, `make_opportunity`.)
2. Already filled: Opportunity From = Lead, Lead = CRM-LEAD-…
3. Fill in:

| Field | Value |
| --- | --- |
| Opportunity Type | Sales |
| Sales Stage | Prospecting |
| Expected Closing Date | 20-12-2026 |
| **Items** tab → Item Code | FG-001 |
| Qty | 100 |
| Rate | 500 |

4. **Save** → Total = **₹50,000**, Status = **Open**.

**Check:** the Lead's status changed to **Opportunity** automatically.

---

## 13. Convert the Lead into a Customer

**What it is:** a **Customer** is a real party we sell to. Sales Orders and Invoices can only be made for Customers.

- **Customer Group:** category (Commercial, Individual…), used in pricing rules and reports.
- **Territory:** sales region, used in targets and reports.

### 13A. Create the customer
1. Open the Lead → **Create → Customer**.
2. Check or fill:

| Field | Value |
| --- | --- |
| Customer Name | XYZ Retail Store (copied from Organization Name) |
| Customer Type | Company (set because the lead has an organization) |
| Customer Group | Commercial |
| Territory | India |

3. **Save.**

### 13B. GST details (Tax tab)
- GSTIN / UIN = `07XYZCR5678B1ZQ`
- GST Category = Registered Regular
- **Save.** PAN (`XYZCR5678B`) fills itself from the GSTIN. The "Invalid" label may show again; ignore it (see step 6).

### 13C. Address (Address & Contact tab → + Address)

| Field | Value |
| --- | --- |
| Address Title | XYZ Retail Store |
| Address Type | Billing |
| Address Line 1 | Shop 21, Connaught Place |
| City | New Delhi |
| State | Delhi |
| Postal Code | 110001 |
| GSTIN | `07XYZCR5678B1ZQ` |
| Links | Customer → XYZ Retail Store |

**Save.**

### What ERPNext did automatically
| What | Where in code |
| --- | --- |
| Copied Organization Name → Customer Name and set Customer Type = Company | `erpnext/crm/doctype/lead/lead.py`, `_make_customer` |
| Set the Lead status to **Converted** | `erpnext/selling/doctype/customer/customer.py`, `update_lead_status` |
| Re-pointed the Opportunity (and any Quotation) from the Lead to the new Customer | `customer.py`, `link_lead_records` |
| Moved Ramesh's contact to the Customer (shown as **Primary** contact) | Customer insert links the lead's contacts and addresses |

**Check:**
- Lead list → status **Converted**
- Customer → Address & Contact shows the Delhi address (State Code 07) and Ramesh Gupta as Primary contact

---

## 14. Quotation

**What it is:** our formal price offer: "100 bottles at ₹500 + GST, valid till X."

**Terms:**
- **Place of Supply:** the state of the sale, taken from the customer's address (Delhi, 07).
- **Tax Category:** In-State (same state → CGST + SGST) or Out-State (different state → IGST).
- **Save vs Submit:**
  - **Save** = draft (docstatus 0), still editable.
  - **Submit** = final (docstatus 1), locked. To change it: **Cancel**, then **Amend**.

**Steps:**
1. Open the Opportunity → **Create → Quotation**. (Mapper: `erpnext/crm/doctype/opportunity/opportunity.py`, `make_quotation`.)
2. Check the filled values:

| Field | Expected |
| --- | --- |
| Quotation To | Customer |
| Customer | XYZ Retail Store |
| Order Type | Sales |
| Valid Till | set to 20-12-2026 |
| Items | FG-001 × 100 @ ₹500 = ₹50,000 |

3. Scroll to **Taxes and Charges**. India Compliance fills them by itself:

| # | Type | Account Head | Rate | Amount | Total (running) |
| --- | --- | --- | --- | --- | --- |
| 1 | On Net Total | Output Tax SGST - ABC | 9 | ₹4,500 | ₹54,500 |
| 2 | On Net Total | Output Tax CGST - ABC | 9 | ₹4,500 | ₹59,000 |

   - Sales Taxes and Charges Template = **Output GST In-state**
   - Total Taxes = ₹9,000, Grand Total = **₹59,000**

   The **Total** column is a running total: 50,000 + 4,500 = 54,500, then + 4,500 = 59,000.

4. **Save → Submit.**

**Check:** Quotation status = **Open** (sent, waiting for the customer's answer).

**If the taxes table stays empty:** select the template **Output GST In-state** by hand, then check that the company address has a GSTIN and that the company's GST Category isn't Unregistered (step 6).

> A Quotation creates **no** accounting entries and **no** stock entries. It's only an offer.

---

## 15. Sales Order

**What it is:** the customer accepted. A Sales Order is a confirmed promise on both sides: we deliver 100 bottles by a date, and they pay ₹59,000.

**Terms:**
- **Delivery Date:** required; when we promise to deliver.
- **Reserved Qty:** on submit, ERPNext reserves the ordered quantity in the warehouse. This is a planning number; nothing physically moves.

**Steps:**
1. Open the Quotation → **Create → Sales Order**. (Mapper: `erpnext/selling/doctype/quotation/quotation.py`, `make_sales_order`.)
2. Fill or check:

| Field | Value |
| --- | --- |
| Customer | XYZ Retail Store |
| Delivery Date | 27-12-2026 |
| Customer's Purchase Order | `XYZ-PO-001` (optional) |
| Set Source Warehouse | Finished Goods - ABC |
| Items | FG-001 × 100 @ ₹500 |
| Taxes | Output GST In-state: SGST 9% + CGST 9% |
| Grand Total | ₹59,000 (In Words: "INR Fifty Nine Thousand only") |

3. **Save → Submit.**

**What submit does** (`erpnext/selling/doctype/sales_order/sales_order.py`, `on_submit`):
1. `update_prevdoc_status`: Quotation → **Ordered**
2. `check_credit_limit`: blocks the order if the customer's credit limit would be crossed (none set here)
3. `update_reserved_qty`: +100 **Reserved Qty** for FG-001

It does **not** create General Ledger entries or Stock Ledger entries.

**Check:**
- Sales Order status = **To Deliver and Bill**, % Delivered = 0, % Billed = 0
- Quotation status = **Ordered**
- Optional: Stock → Reports → **Stock Projected Qty**, filter FG-001 → Reserved Qty = 100, Actual Qty = 0

---

## 16. End of Session 1: where we stand

```
 Lead ──────► Opportunity ──────► Customer ──────► Quotation ──────► Sales Order
 Converted    (linked to Customer)  XYZ Retail Store  Ordered          To Deliver and Bill
                                                                       ₹59,000
```

| What | State |
| --- | --- |
| Money moved | ₹0 (no GL entries yet) |
| Stock moved | 0 (100 bottles only *reserved*) |
| Bottles in stock | 0 |
| Raw materials in stock | 0 |

**The open problem:** we promised 100 bottles by 27 Dec, but we have no bottles and no raw materials. **Session 2 (Buying)** buys the materials, and **Session 3 (Manufacturing)** makes the bottles.

---

## 17. Common traps (summary)

| Trap | What to do |
| --- | --- |
| Creating warehouses or GST accounts by hand | Don't: they already exist after setup |
| Company left as GST "Unregistered" | No GST is added to invoices. Give the company a GSTIN and a company address |
| "Invalid" label under a test GSTIN | Only a label from the online lookup. Keep "Refresh and Validate GSTIN Status in Transactions" unticked on the test site |
| Item Defaults not on the Inventory tab | In v16 it's on the **Accounting** tab |
| Quotation rate shows ₹0 | No Item Price in Standard Selling: add it on the item's Pricing tab |
| Yellow "Not Saved" on a form you only viewed | Leave without saving |
| Expecting a Quotation or Sales Order to touch money or stock | They don't. Stock moves at Delivery Note; money is recorded at Sales Invoice and Payment Entry |
