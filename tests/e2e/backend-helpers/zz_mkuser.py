"""E2E helper: local test users (make) and removing them with everything they created (drop). Dev sites only."""

import frappe
from frappe.utils.password import update_password

USERS = {
	"sales.e2e@example.com": ("Sales", "Tester", ["Sales User"]),
	"acct.e2e@example.com": ("Accounts", "Tester", ["Accounts User"]),
	"mgr.e2e@example.com": ("Accounts", "Manager", ["Accounts Manager"]),
	"buy.e2e@example.com": ("Purchase", "Tester", ["Purchase User"]),
	"pmaster.e2e@example.com": ("Purchase", "Master", ["Purchase User", "Purchase Master Manager"]),
	"stock.e2e@example.com": ("Stock", "Tester", ["Stock User"]),
	"buyacct.e2e@example.com": ("Purchase", "Accounts", ["Purchase User", "Accounts User"]),
	"mfg.e2e@example.com": ("Factory", "Tester", ["Manufacturing Manager", "Manufacturing User", "Stock User"]),
	"item.e2e@example.com": ("Item", "Manager", ["Item Manager"]),
	"stockmgr.e2e@example.com": ("Stock", "Manager", ["Stock Manager"]),
	"audit.e2e@example.com": ("Books", "Auditor", ["Auditor"]),
	"itemplus.e2e@example.com": ("Item", "Pricing", ["Item Manager", "Sales Master Manager", "Accounts User"]),
}
PASSWORD = "Sales-Test-2026!"
# Newest links first: payments before invoices, invoices before deliveries and receipts...
DOCTYPES = (
	"Payment Entry",
	"Sales Invoice",
	"Purchase Invoice",
	"Delivery Note",
	"Stock Entry",
	"Work Order",
	"Purchase Receipt",
	"Sales Order",
	"Purchase Order",
	"Material Request",
	"Quotation",
	"BOM",
	"Supplier",
	# Masters last: an item or warehouse can only go once nothing refers to it.
	"Item Price",
	"Item",
	"Warehouse",
)


def make():
	for email, (first, last, roles) in USERS.items():
		if not frappe.db.exists("User", email):
			user = frappe.get_doc(
				{"doctype": "User", "email": email, "first_name": first, "last_name": last, "send_welcome_email": 0}
			).insert(ignore_permissions=True)
			user.add_roles(*roles)
		update_password(email, PASSWORD)
	frappe.db.commit()
	print("users ready")


def drop():
	owners = list(USERS)
	for doctype in DOCTYPES:
		for name in frappe.get_all(doctype, filters={"owner": ["in", owners]}, pluck="name", order_by="creation desc"):
			doc = frappe.get_doc(doctype, name)
			if doc.docstatus == 1:
				doc.flags.ignore_links = True
				doc.cancel()
			if doctype == "Warehouse":
				# ERPNext keeps a warehouse while even a cancelled ledger row names it.
				frappe.db.delete("Stock Ledger Entry", {"warehouse": name, "is_cancelled": 1})
			frappe.delete_doc(doctype, name, force=True, ignore_permissions=True)
			print("deleted", doctype, name)
	for email in owners:
		if frappe.db.exists("User", email):
			frappe.delete_doc("User", email, force=True, ignore_permissions=True)
			print("deleted user", email)
	frappe.db.commit()
