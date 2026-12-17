/*
 * The two sides of a payment, so Receivables and Payables share one form and one list:
 * money in from customers against sales invoices, money out to suppliers against
 * purchase bills.
 */

export type PaymentSide = {
  /** Payment Entry's payment_type. */
  paymentType: "Receive" | "Pay";
  partyType: "Customer" | "Supplier";
  /** The party field on the invoice, and its name field. */
  partyField: "customer" | "supplier";
  partyNameField: "customer_name" | "supplier_name";
  invoiceDoctype: "Sales Invoice" | "Purchase Invoice";
  /** Where an invoice opens. */
  invoicePath: string;
  /** The page with this side's payments. */
  path: string;
  words: {
    party: string;
    invoice: string;
    invoices: string;
    /** "Receive payment", "Pay supplier". */
    title: string;
    action: string;
    done: string;
  };
};

export const RECEIVE: PaymentSide = {
  paymentType: "Receive",
  partyType: "Customer",
  partyField: "customer",
  partyNameField: "customer_name",
  invoiceDoctype: "Sales Invoice",
  invoicePath: "/sales/invoices",
  path: "/payments/receivables",
  words: {
    party: "Customer",
    invoice: "invoice",
    invoices: "invoices",
    title: "Receive payment",
    action: "Save payment",
    done: "received",
  },
};

export const PAY: PaymentSide = {
  paymentType: "Pay",
  partyType: "Supplier",
  partyField: "supplier",
  partyNameField: "supplier_name",
  invoiceDoctype: "Purchase Invoice",
  invoicePath: "/buying/bills",
  path: "/payments/payables",
  words: {
    party: "Supplier",
    invoice: "bill",
    invoices: "bills",
    title: "Pay supplier",
    action: "Save payment",
    done: "paid",
  },
};

/** Roles that record payments: ERPNext gives Payment Entry to the accounts roles. */
export const PAYMENT_ROLES = ["Accounts User", "Accounts Manager"];
