"use client";

import { Download } from "lucide-react";

import {
  Amount,
  Button,
  Card,
  CardBody,
  CardHeader,
  DescriptionList,
  StatusPill,
  Text,
  TotalsPanel,
} from "@/components/brand";
import { formatDate } from "@/lib/format";

import { htmlToLines, totalsRows } from "../../_transaction/parts";
import type { SalesInvoiceDoc } from "./sales-invoice-form";

/*
 * A submitted invoice as Lumen shows it (screen 17): the tax invoice itself,
 * with the balance due and the GST compliance beside it. Everything comes from
 * ERPNext; nothing here can be edited.
 */

/** India Compliance's GST invoice layout, used for the PDF. */
const PRINT_FORMAT = "GST Tax Invoice";

export function invoicePdfUrl(name: string): string {
  const query = new URLSearchParams({ doctype: "Sales Invoice", name, format: PRINT_FORMAT, no_letterhead: "0" });
  return `/api/method/frappe.utils.print_format.download_pdf?${query}`;
}

export function DownloadPdfButton({ name }: { name: string }) {
  return (
    <Button asChild variant="secondary">
      {/* A plain link: Frappe makes the PDF and the browser downloads it with the session cookie. */}
      <a href={invoicePdfUrl(name)} target="_blank" rel="noopener">
        <Download /> Download PDF
      </a>
    </Button>
  );
}

/** The paper: seller, buyer, dates, items with HSN and GST rate, totals. */
export function InvoicePaper({ doc }: { doc: SalesInvoiceDoc }) {
  const buyer = typeof doc.address_display === "string" ? htmlToLines(doc.address_display) : "";
  const seller = typeof doc.company_address_display === "string" ? htmlToLines(doc.company_address_display) : "";
  const currency = doc.currency ?? "INR";

  return (
    <Card>
      <CardBody className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <Text as="div" variant="body-strong">
              {doc.company}
            </Text>
            {seller && (
              <Text as="div" variant="small" className="whitespace-pre-line">
                {seller}
              </Text>
            )}
            {doc.company_gstin && (
              <Text as="div" variant="small">
                GSTIN {doc.company_gstin}
              </Text>
            )}
          </div>
          <div className="text-right">
            <Text as="div" variant="caps">
              {doc.is_return ? "Credit note" : "Tax invoice"}
            </Text>
            <Text as="div" variant="body-strong">
              {doc.name}
            </Text>
          </div>
        </div>

        <DescriptionList
          items={[
            {
              label: "Billed to",
              value: (
                <span className="whitespace-pre-line font-normal">
                  <strong className="font-semibold">{doc.customer_name}</strong>
                  {buyer && `\n${buyer}`}
                  {doc.billing_address_gstin ? `\nGSTIN ${doc.billing_address_gstin}` : "\nUnregistered"}
                </span>
              ),
            },
            { label: "Invoice date", value: formatDate(doc.posting_date, "long") },
            { label: "Due date", value: doc.due_date ? formatDate(doc.due_date, "long") : "–" },
            { label: "Place of supply", value: doc.place_of_supply ?? "–" },
          ]}
        />

        <div className="overflow-x-auto rounded-card border border-line-soft">
          <table aria-label="Invoice items" className="w-full border-collapse text-body">
            <thead className="bg-surface-raised text-small font-semibold text-subtle">
              <tr className="border-b border-line-soft">
                <th scope="col" className="h-10 px-3 text-left">
                  Item
                </th>
                <th scope="col" className="px-3 text-right">
                  Qty
                </th>
                <th scope="col" className="px-3 text-right">
                  Rate
                </th>
                <th scope="col" className="px-3 text-right">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody>
              {doc.items.map((row) => (
                <tr key={row.__key} className="border-b border-line-soft align-top last:border-0">
                  <td className="px-3 py-2.5">
                    <Text as="div" variant="body-strong">
                      {row.item_name ?? row.item_code}
                    </Text>
                    <Text as="div" variant="small">
                      {[row.gst_hsn_code && `HSN ${row.gst_hsn_code}`, row.item_tax_template && taxRate(row.item_tax_template)]
                        .filter(Boolean)
                        .join(" · ")}
                    </Text>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right">
                    {row.qty} {row.uom}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <Amount value={row.rate} currency={currency} />
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <Amount value={row.amount} currency={currency} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end">
          <TotalsPanel rows={totalsRows(doc, "Taxable value")} currency={currency} />
        </div>

        {typeof doc.irn === "string" && doc.irn && (
          <Text variant="small" className="break-all">
            IRN {doc.irn}
          </Text>
        )}
      </CardBody>
    </Card>
  );
}

/** "GST 18% - TS" → "GST 18%". */
function taxRate(template: string): string {
  return template.replace(/\s+-\s+[^-]+$/, "");
}

/** Lumen's "Balance due": what is still to be paid, and what came in. */
export function BalanceCard({ doc, actions }: { doc: SalesInvoiceDoc; actions?: React.ReactNode }) {
  const total = doc.rounded_total || doc.grand_total || 0;
  const outstanding = doc.outstanding_amount ?? 0;
  const currency = doc.currency ?? "INR";
  return (
    <Card>
      <CardHeader title="Balance due" actions={doc.status ? <StatusPill status={doc.status} /> : undefined} />
      <CardBody className="space-y-2">
        <Amount value={doc.docstatus === 2 ? 0 : outstanding} currency={currency} className="block text-stat font-bold tracking-stat" />
        <Text variant="small">
          {doc.docstatus === 2 ? (
            "Cancelled: nothing is due."
          ) : (
            <>
              <Amount value={total - outstanding} currency={currency} /> received of{" "}
              <Amount value={total} currency={currency} />
            </>
          )}
        </Text>
        {actions && <div className="flex flex-wrap gap-2.5 pt-2 [&>*]:flex-1">{actions}</div>}
      </CardBody>
    </Card>
  );
}

/** India Compliance's e-invoice and e-way bill status. Generating them comes with the GST screens. */
export function ComplianceCard({ doc }: { doc: SalesInvoiceDoc }) {
  const einvoice = typeof doc.einvoice_status === "string" && doc.einvoice_status ? doc.einvoice_status : null;
  const ewaybill = typeof doc.e_waybill_status === "string" && doc.e_waybill_status ? doc.e_waybill_status : null;
  return (
    <Card>
      <CardHeader title="Compliance" />
      <CardBody>
        <DescriptionList
          className="grid-cols-1"
          items={[
            { label: "E-invoice (IRN)", value: einvoice ? <StatusPill status={einvoice} /> : "Not applicable" },
            { label: "E-way bill", value: ewaybill ? <StatusPill status={ewaybill} /> : "Not applicable" },
          ]}
        />
      </CardBody>
    </Card>
  );
}
