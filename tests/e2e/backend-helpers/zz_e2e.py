"""End-to-end example helper. Copy it into the app folder only while you run the example, then delete it.

setup: masters for the example (raw materials, a finished Study Table, its BOM).
manufacture: Work Order -> Material Transfer for Manufacture -> Manufacture, as mfg.e2e.
report: what the whole cycle posted (GL by account, trial balance check, P&L, stock).
transfer, reorder, stock_balance: for the inventory check (stock.mjs).
unpaid, books: for the reports check (reports.mjs).
"""

import json

import frappe
from frappe.utils import add_days, flt, today

# The site's default company (made by the setup wizard), whatever it is called.
COMPANY = frappe.defaults.get_global_default("company")
ABBR = frappe.db.get_value("Company", COMPANY, "abbr") if COMPANY else None
FG = "STUDY-TABLE"
RAW = [
	# code, name, hsn, buying price, qty per table
	("WOOD-TOP", "Table top, engineered wood", "441299", 1200, 1),
	("STEEL-LEG", "Steel table leg", "732690", 250, 4),
	("SCREW-KIT", "Screw and bracket kit", "731829", 50, 1),
]
PRICE_FG = 6500
QTY = 10


def _item(code, name, group, hsn, include_in_mfg):
	if frappe.db.exists("Item", code):
		return
	frappe.get_doc(
		{
			"doctype": "Item",
			"item_code": code,
			"item_name": name,
			"item_group": group,
			"gst_hsn_code": hsn,
			"is_stock_item": 1,
			"stock_uom": "Nos",
			"include_item_in_manufacturing": include_in_mfg,
			"taxes": [{"item_tax_template": f"GST 18% - {ABBR}"}],
			"item_defaults": [{"company": COMPANY, "default_warehouse": f"Stores - {ABBR}"}],
		}
	).insert(ignore_permissions=True)


def _price(code, price_list, rate):
	if not frappe.db.exists("Item Price", {"item_code": code, "price_list": price_list}):
		frappe.get_doc(
			{"doctype": "Item Price", "item_code": code, "price_list": price_list, "price_list_rate": rate}
		).insert(ignore_permissions=True)


def setup():
	frappe.set_user("Administrator")
	for code, name, hsn, price, _ in RAW:
		_item(code, name, "Raw Material", hsn, 1)
		_price(code, "Standard Buying", price)
	_item(FG, "Study Table", "Products", "940320", 0)
	_price(FG, "Standard Selling", PRICE_FG)
	frappe.db.commit()

	frappe.set_user("mfg.e2e@example.com")
	bom = frappe.db.get_value("BOM", {"item": FG, "docstatus": 1, "is_default": 1})
	if not bom:
		doc = frappe.get_doc(
			{
				"doctype": "BOM",
				"item": FG,
				"company": COMPANY,
				"quantity": 1,
				"is_active": 1,
				"is_default": 1,
				"rm_cost_as_per": "Price List",
				"buying_price_list": "Standard Buying",
				"items": [{"item_code": c, "qty": q} for c, _, _, _, q in RAW],
			}
		).insert()
		doc.submit()
		bom = doc.name
	frappe.db.commit()
	print("setup ok, BOM", bom, "cost per table", frappe.db.get_value("BOM", bom, "total_cost"))


def manufacture():
	from erpnext.manufacturing.doctype.work_order.work_order import make_stock_entry

	frappe.set_user("mfg.e2e@example.com")
	bom = frappe.db.get_value("BOM", {"item": FG, "docstatus": 1, "is_default": 1})
	wo = frappe.get_doc(
		{
			"doctype": "Work Order",
			"production_item": FG,
			"bom_no": bom,
			"qty": QTY,
			"company": COMPANY,
			"source_warehouse": f"Stores - {ABBR}",
			"wip_warehouse": f"Work In Progress - {ABBR}",
			"fg_warehouse": f"Finished Goods - {ABBR}",
		}
	).insert()
	wo.submit()
	print("work order", wo.name, wo.status)

	for purpose in ("Material Transfer for Manufacture", "Manufacture"):
		se = frappe.get_doc(make_stock_entry(wo.name, purpose, QTY))
		se.insert()
		se.submit()
		print(
			purpose,
			"->",
			se.name,
			[(d.item_code, d.qty, d.s_warehouse, d.t_warehouse, flt(d.valuation_rate, 2)) for d in se.items],
		)
	frappe.db.commit()
	wo.reload()
	print("work order", wo.name, wo.status, "produced", wo.produced_qty)


def report():
	frappe.set_user("Administrator")
	print("== documents")
	for dt in (
		"Quotation", "Sales Order", "Delivery Note", "Sales Invoice", "Purchase Order", "Purchase Receipt",
		"Purchase Invoice", "Payment Entry", "BOM", "Work Order", "Stock Entry",
	):
		rows = frappe.get_all(dt, filters={"docstatus": 1}, fields=["name", "status" if dt not in ("BOM", "Stock Entry") else "name as s"], order_by="creation")
		print(f"{dt}: {[r.name + (' ' + r.status if r.get('status') else '') for r in rows]}")

	print("== GL by account (submitted, not cancelled)")
	gl = frappe.db.sql(
		"""select account, sum(debit) d, sum(credit) c from `tabGL Entry`
		where company=%s and is_cancelled=0 group by account order by account""",
		COMPANY,
		as_dict=True,
	)
	td = tc = 0
	for r in gl:
		td += r.d
		tc += r.c
		print(f"  {r.account:<40} Dr {r.d:>12,.2f}  Cr {r.c:>12,.2f}  net {r.d - r.c:>12,.2f}")
	print(f"  TOTAL Dr {td:,.2f} Cr {tc:,.2f} balanced={abs(td - tc) < 0.01}")

	print("== GL per voucher type")
	for r in frappe.db.sql(
		"""select voucher_type, voucher_no, sum(debit) d, sum(credit) c from `tabGL Entry`
		where company=%s and is_cancelled=0 group by voucher_type, voucher_no order by min(creation)""",
		COMPANY,
		as_dict=True,
	):
		print(f"  {r.voucher_type:<18} {r.voucher_no:<22} Dr=Cr {r.d:>12,.2f} {'OK' if abs(r.d - r.c) < 0.01 else 'UNBALANCED'}")

	from frappe.desk.query_report import run as run_report

	fy = frappe.db.get_value("Fiscal Year", {"year_start_date": ("<=", frappe.utils.today()), "year_end_date": (">=", frappe.utils.today())})
	filters = {
		"company": COMPANY, "from_fiscal_year": fy, "to_fiscal_year": fy, "fiscal_year": fy,
		"period_start_date": frappe.db.get_value("Fiscal Year", fy, "year_start_date"),
		"period_end_date": frappe.db.get_value("Fiscal Year", fy, "year_end_date"),
		"from_date": frappe.db.get_value("Fiscal Year", fy, "year_start_date"),
		"to_date": frappe.db.get_value("Fiscal Year", fy, "year_end_date"),
		"periodicity": "Yearly", "filter_based_on": "Fiscal Year", "presentation_currency": "INR",
		"accumulated_values": 1, "selected_view": "Report",
	}
	print("== Profit and Loss Statement (ERPNext report)")
	pl = run_report("Profit and Loss Statement", filters=json.dumps(filters, default=str))
	for row in pl["result"]:
		if isinstance(row, dict) and row.get("account_name") and flt(row.get("total")):
			print(f"  {'  ' * int(row.get('indent') or 0)}{row['account_name']:<40} {flt(row['total']):>12,.2f}")
	print("== Balance Sheet (ERPNext report)")
	bs = run_report("Balance Sheet", filters=json.dumps(filters, default=str))
	for row in bs["result"]:
		if isinstance(row, dict) and row.get("account_name") and flt(row.get("total")) and int(row.get("indent") or 0) <= 1:
			print(f"  {'  ' * int(row.get('indent') or 0)}{row['account_name']:<40} {flt(row['total']):>12,.2f}")
	print("== Trial Balance (ERPNext report)")
	tb = run_report("Trial Balance", filters=json.dumps({**filters, "show_zero_values": 0}, default=str))
	for row in tb["result"]:
		if isinstance(row, dict) and row.get("account") and not row.get("indent") and (row.get("debit") or row.get("credit")):
			pass
	total = [r for r in tb["result"] if isinstance(r, dict) and str(r.get("account", "")).strip("'") in ("Total",)]
	last = tb["result"][-1]
	print("  last row:", {k: last.get(k) for k in ("account", "opening_debit", "opening_credit", "debit", "credit", "closing_debit", "closing_credit")} if isinstance(last, dict) else last)

	print("== Stock: ledger moves and balances")
	for r in frappe.db.sql(
		"""select voucher_type, voucher_no, item_code, warehouse, actual_qty, valuation_rate, stock_value_difference
		from `tabStock Ledger Entry` where is_cancelled=0 order by creation, name""",
		as_dict=True,
	):
		print(f"  {r.voucher_type:<15} {r.voucher_no:<18} {r.item_code:<11} {r.warehouse:<22} {r.actual_qty:>6} @ {r.valuation_rate:>9,.2f}  value {r.stock_value_difference:>11,.2f}")
	for r in frappe.db.sql("select item_code, warehouse, actual_qty, stock_value from tabBin where actual_qty!=0 order by item_code", as_dict=True):
		print(f"  BIN {r.item_code:<11} {r.warehouse:<22} qty {r.actual_qty:>6}  value {r.stock_value:>12,.2f}")
	sv = frappe.db.sql("select sum(stock_value_difference) from `tabStock Ledger Entry` where is_cancelled=0")[0][0]
	gl_stock = frappe.db.sql(
		"""select sum(debit-credit) from `tabGL Entry` g join tabAccount a on a.name=g.account
		where a.account_type='Stock' and g.is_cancelled=0 and g.company=%s""",
		COMPANY,
	)[0][0]
	print(f"  stock value (ledger) {flt(sv):,.2f} vs stock accounts (GL) {flt(gl_stock):,.2f} match={abs(flt(sv) - flt(gl_stock)) < 0.01}")


def transfer(item, qty, source, target):
	"""Inventory check: move stock between two warehouses (Stock Entry, Material Transfer), as stock.e2e,
	so zz_mkuser.drop removes it again. Example:
	bench --site dev.localhost execute custom_erp_backend.zz_e2e.transfer --args '["CHAIR-ERGO", 5, "Stores - TD", "ZZ Pune depot - TD"]'
	"""
	frappe.set_user("stock.e2e@example.com")
	se = frappe.get_doc(
		{
			"doctype": "Stock Entry",
			"stock_entry_type": "Material Transfer",
			"company": COMPANY,
			"items": [{"item_code": item, "qty": flt(qty), "s_warehouse": source, "t_warehouse": target}],
		}
	)
	se.insert()
	se.submit()
	frappe.db.commit()
	print(se.name)


def reorder(item, warehouse, level, qty=0):
	"""Inventory check: set (or, with level 0, remove) an item's reorder level in a warehouse."""
	doc = frappe.get_doc("Item", item)
	doc.reorder_levels = [r for r in doc.reorder_levels if r.warehouse != warehouse]
	if flt(level):
		doc.append(
			"reorder_levels",
			{"warehouse": warehouse, "warehouse_reorder_level": flt(level), "warehouse_reorder_qty": flt(qty) or flt(level), "material_request_type": "Purchase"},
		)
	doc.save()
	frappe.db.commit()
	print(item, warehouse, [(r.warehouse, r.warehouse_reorder_level) for r in doc.reorder_levels])


def stock_balance():
	"""Inventory check: ERPNext's Stock Balance report (as Desk shows it) next to the Bin totals our screens read."""
	from erpnext.stock.report.stock_balance.stock_balance import execute

	fy = frappe.get_all("Fiscal Year", fields=["year_start_date"], order_by="year_start_date desc", limit=1)[0]
	_, rows = execute(frappe._dict(company=COMPANY, from_date=fy.year_start_date, to_date=frappe.utils.today()))[:2]
	for r in rows:
		bin_qty, bin_val = frappe.db.get_value("Bin", {"item_code": r["item_code"], "warehouse": r["warehouse"]}, ["actual_qty", "stock_value"]) or (0, 0)
		ok = abs(flt(r["bal_qty"]) - flt(bin_qty)) < 0.001 and abs(flt(r["bal_val"]) - flt(bin_val)) < 0.01
		print(f"  {r['item_code']:<11} {r['warehouse']:<22} report {flt(r['bal_qty']):>6} {flt(r['bal_val']):>12,.2f}   bin {flt(bin_qty):>6} {flt(bin_val):>12,.2f}   match={ok}")


def unpaid():
	"""Reports check: unpaid invoices and bills of different ages, as acct.e2e (zz_mkuser.drop removes them).
	Days past due: -10 (not due yet), 20, 75 and 200; the 20 days late invoice is partly paid."""
	from erpnext.accounts.doctype.payment_entry.payment_entry import get_payment_entry

	frappe.set_user("acct.e2e@example.com")
	customer = frappe.get_all("Sales Invoice", filters={"docstatus": 1}, pluck="customer", limit=1)[0]
	supplier = frappe.get_all("Purchase Receipt", filters={"docstatus": 1}, pluck="supplier", limit=1)[0]
	for late, rate in ((-10, 1000), (20, 2000), (75, 3000), (200, 4000)):
		due = add_days(today(), -late)
		posted = add_days(due, -15)
		for doctype, party, item in (("Sales Invoice", customer, FG), ("Purchase Invoice", supplier, "WOOD-TOP")):
			doc = frappe.get_doc(
				{
					"doctype": doctype,
					"company": COMPANY,
					"customer" if doctype == "Sales Invoice" else "supplier": party,
					"set_posting_time": 1,
					"posting_date": posted,
					"due_date": due,
					"bill_no": f"ZZ-{late}",
					"bill_date": posted,
					"items": [{"item_code": item, "qty": 1, "rate": rate}],
				}
			)
			doc.insert()
			doc.submit()
			print(doctype, doc.name, "posted", posted, "due", due, "outstanding", doc.outstanding_amount)
			if late == 20 and doctype == "Sales Invoice":
				pe = get_payment_entry(doctype, doc.name, party_amount=500)
				pe.reference_no, pe.reference_date = "ZZ-PART", today()
				pe.insert()
				pe.submit()
				print("  part payment", pe.name, pe.paid_amount)
	frappe.db.commit()


def books():
	"""Reports check: the same figures straight from the GL Entry and invoice tables, without ERPNext's
	reports, as one line of JSON for reports.mjs to compare the screens with."""
	balances = frappe.db.sql(
		"""select a.account_name, a.root_type, round(sum(g.debit - g.credit), 2) as net
		from `tabGL Entry` g join `tabAccount` a on a.name = g.account
		where g.company = %s and g.is_cancelled = 0 group by a.name having net != 0""",
		COMPANY,
		as_dict=True,
	)
	totals = frappe._dict()
	for b in balances:
		totals[b.root_type] = flt(totals.get(b.root_type, 0) + b.net, 2)
	out = {
		"accounts": {b.account_name: b.net for b in balances},
		"roots": totals,
		"debit": flt(frappe.db.sql("select sum(debit) from `tabGL Entry` where company = %s and is_cancelled = 0", COMPANY)[0][0], 2),
		"profit": flt(-(totals.get("Income") or 0) - (totals.get("Expense") or 0), 2),
	}
	for doctype in ("Sales Invoice", "Purchase Invoice"):
		out[doctype] = dict(
			frappe.get_all(
				doctype, filters={"docstatus": 1, "outstanding_amount": ["!=", 0]}, fields=["name", "outstanding_amount"], as_list=True
			)
		)
	print("BOOKS " + json.dumps(out))
