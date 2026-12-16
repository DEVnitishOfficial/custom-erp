import type * as React from "react";

import { Badge } from "../primitives/badge";
import type { Tone } from "../tokens/tones";

/**
 * Every document status in ERPNext v16 and India Compliance, mapped to a tone
 * by meaning, so a status looks the same on every screen:
 *
 *   success  done                          Paid, Completed, Ordered, Generated
 *   warning  partly done, or waiting       Partly Paid, Partially Ordered, Pending, On Hold
 *   danger   late or failed                Overdue, Failed, Stopped
 *   brand    open work in the flow         Open, To Deliver and Bill, To Bill, Submitted
 *   neutral  not active                    Draft, Cancelled, Closed, Lost, Return
 *
 * Sources: the `status` Select options of Quotation, Sales Order, Delivery
 * Note, Sales Invoice, Purchase Order, Purchase Receipt, Purchase Invoice,
 * Payment Entry, Material Request, Request for Quotation, Supplier Quotation,
 * Work Order, Lead and Opportunity; Sales Order's delivery_status and
 * billing_status; India Compliance's einvoice_status and
 * e_waybill_status (gst_india/constants/custom_fields.py).
 *
 * Lumen decides where it shows a status (an Unpaid invoice is neutral: it is
 * not late yet). Desk's own colours are not consistent (Closed is green on a
 * Sales Order), so we don't copy them.
 */
const STATUS_TONES: Record<string, Tone> = {
  // done
  Completed: "success",
  Paid: "success",
  Ordered: "success",
  Delivered: "success",
  "Fully Delivered": "success",
  "Fully Billed": "success",
  Received: "success",
  Transferred: "success",
  Issued: "success",
  Converted: "success",
  Generated: "success",
  "Manually Generated": "success",

  // partly done, or waiting on someone
  "Partly Paid": "warning",
  "Partly Paid and Discounted": "warning",
  "Unpaid and Discounted": "warning",
  "Partially Ordered": "warning",
  "Partially Billed": "warning",
  "Partly Billed": "warning",
  "Partly Delivered": "warning",
  // a submitted order still waiting for delivery or billing (Lumen: "Pending")
  "Not Delivered": "warning",
  "Not Billed": "warning",
  "Partially Received": "warning",
  "Stock Partially Reserved": "warning",
  "On Hold": "warning",
  Pending: "warning",
  "Pending Cancellation": "warning",
  "Auto-Retry": "warning",

  // late or failed
  Overdue: "danger",
  "Overdue and Discounted": "danger",
  Failed: "danger",
  Stopped: "danger",
  "Do Not Contact": "danger",

  // open work in the flow
  Open: "brand",
  Replied: "brand",
  Submitted: "brand",
  "To Deliver and Bill": "brand",
  "To Deliver": "brand",
  "To Bill": "brand",
  "To Receive and Bill": "brand",
  "To Receive": "brand",
  "To Pay": "brand",
  "Not Started": "brand",
  "In Process": "brand",
  "Stock Reserved": "brand",
  Lead: "brand",
  Opportunity: "brand",
  Quotation: "brand",
  Interested: "brand",

  // not active
  Draft: "neutral",
  Unpaid: "neutral",
  Cancelled: "neutral",
  "Manually Cancelled": "neutral",
  Closed: "neutral",
  Lost: "neutral",
  "Lost Quotation": "neutral",
  Expired: "neutral",
  Return: "neutral",
  "Return Issued": "neutral",
  "Credit Note Issued": "neutral",
  "Debit Note Issued": "neutral",
  "Internal Transfer": "neutral",
  "Not Applicable": "neutral",
};

/** The tone for an ERPNext status. Unknown statuses are neutral. */
function statusTone(status: string | null | undefined): Tone {
  return (status && STATUS_TONES[status]) || "neutral";
}

/**
 * An ERPNext document status as a pill, coloured by meaning.
 *   <StatusPill status={doc.status} />
 *   <StatusPill status={doc.einvoice_status} label="IRN" />   → "IRN: Generated"
 */
function StatusPill({
  status,
  label,
  tone,
  ...props
}: Omit<React.ComponentProps<typeof Badge>, "tone" | "children" | "dot"> & {
  status: string | null | undefined;
  /** Text in front of the status, e.g. "e-Invoice". */
  label?: string;
  /** Override the tone, for a status with a special meaning on one screen. */
  tone?: Tone;
}) {
  if (!status) return null;
  return (
    <Badge tone={tone ?? statusTone(status)} dot {...props}>
      {label ? `${label}: ${status}` : status}
    </Badge>
  );
}

export { STATUS_TONES, StatusPill, statusTone };
