"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  Checkbox,
  DateField,
  ErrorAlert,
  FieldGrid,
  FormField,
  Input,
  LinkField,
  Page,
  PageColumns,
  PageHeader,
  StatusPill,
  Text,
  Textarea,
} from "@/components/brand";
import { formatDate } from "@/lib/format";

import { useSession } from "../../app-frame";
import { useConfirm, useDocumentActions } from "../../_transaction/document-actions";
import { PartyCard, TransactionItems, TransactionSummary } from "../../_transaction/parts";
import { hasAnyRole, INVOICE_CANCEL_ROLES, INVOICE_ROLES } from "../../_transaction/roles";
import { type TransactionDoc, type TransactionItem, useTransactionDraft } from "../../_transaction/use-transaction-draft";
import { BalanceCard, ComplianceCard, DownloadPdfButton, InvoicePaper } from "./invoice-view";

/*
 * Sales Invoice (Lumen screens 16–17). A draft is a form like the other sales
 * documents (accounts users only: sales users can read invoices, not make
 * them). A submitted invoice shows as the tax invoice itself, with the balance
 * due, the GST compliance status and the PDF.
 */

export type SalesInvoiceDoc = TransactionDoc & {
  doctype: "Sales Invoice";
  customer: string | null;
  customer_name?: string;
  posting_date: string;
  set_posting_time?: 0 | 1;
  due_date?: string | null;
  po_no?: string | null;
  update_stock?: 0 | 1;
  set_warehouse?: string | null;
  terms?: string | null;
  outstanding_amount?: number;
  is_return?: 0 | 1;
  company_address_display?: string | null;
  irn?: string | null;
  einvoice_status?: string | null;
  e_waybill_status?: string | null;
};

type FieldErrors = { customer?: string; due_date?: string; items?: string };

/** The orders and deliveries this invoice bills (each row remembers them). */
function sources(items: TransactionItem[], field: "sales_order" | "delivery_note"): string[] {
  return [...new Set(items.map((r) => r[field]).filter((v): v is string => typeof v === "string" && !!v))];
}

export function SalesInvoiceForm({ initial }: { initial: SalesInvoiceDoc }) {
  const session = useSession();
  const canInvoice = hasAnyRole(session, INVOICE_ROLES);
  const canCancel = hasAnyRole(session, INVOICE_CANCEL_ROLES);
  const editable = (initial.docstatus ?? 0) === 0 && canInvoice;
  // Payment Entry belongs to the same accounts roles as invoices.
  const canPay = canInvoice && initial.docstatus === 1 && (initial.outstanding_amount ?? 0) > 0;
  const { doc, change, reset, preparing, prepareError, dirty } = useTransactionDraft(initial, {
    editable,
    prepareOnLoad: true,
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const confirm = useConfirm();
  const isNew = !doc.name;
  const orders = sources(doc.items, "sales_order");
  const deliveries = sources(doc.items, "delivery_note");
  // Goods billed from a delivery note already left stock; otherwise the invoice may take them out.
  const canUpdateStock = deliveries.length === 0;
  const updatesStock = canUpdateStock && !!doc.update_stock;

  function check(forSubmit = false): boolean {
    const short = forSubmit && updatesStock ? doc.items.filter((r) => r.item_code && typeof r.actual_qty === "number" && (r.qty ?? 0) > r.actual_qty) : [];
    const found: FieldErrors = {
      customer: doc.customer ? undefined : "Choose a customer.",
      due_date: doc.due_date && doc.due_date < doc.posting_date ? "The due date can't be before the invoice date." : undefined,
      items: !doc.items.some((r) => r.item_code)
        ? "Add at least one item."
        : doc.items.some((r) => r.item_code && !r.qty)
          ? "Every item needs a quantity above 0."
          : short.length > 0
            ? `Not enough stock for ${short.map((r) => r.item_name ?? r.item_code).join(", ")}.`
            : undefined,
    };
    setErrors(found);
    return !found.customer && !found.due_date && !found.items;
  }

  // Submitting or cancelling an invoice changes what its orders and deliveries have billed.
  const actions = useDocumentActions({
    doctype: "Sales Invoice",
    path: "/sales/invoices",
    doc,
    dirty,
    reset,
    check: () => check(false),
    related: ["Sales Order", "Delivery Note"],
  });

  const title = isNew ? "New invoice" : doc.name;
  const from = [...orders, ...deliveries];
  const description = [
    doc.customer_name,
    doc.posting_date && formatDate(doc.posting_date, "long"),
    from.length > 0 && `for ${from.join(", ")}`,
  ]
    .filter(Boolean)
    .join(" · ");

  const header = (
    <PageHeader
      title={title}
      status={!isNew && doc.status ? <StatusPill status={doc.status} /> : undefined}
      description={description || "A tax invoice to a customer. Submit it to post it to the accounts."}
      actions={
        <>
          <Button asChild variant="secondary">
            <Link href="/sales/invoices">
              <ArrowLeft /> Invoices
            </Link>
          </Button>
          {doc.docstatus !== 0 && <DownloadPdfButton name={doc.name} />}
        </>
      }
    />
  );

  /* ── Submitted or cancelled: the invoice itself ── */
  if (doc.docstatus !== 0) {
    return (
      <Page>
        {header}
        <ErrorAlert error={actions.error} title="ERPNext did not accept this" />
        {doc.docstatus === 2 && (
          <Alert tone="neutral" title="This invoice is cancelled">
            Its accounting entries are reversed, and what it billed is open for billing again.
          </Alert>
        )}
        <PageColumns
          stickyAside
          aside={
            <>
              <BalanceCard
                doc={doc}
                actions={
                  doc.docstatus === 1 && (canCancel || canPay) ? (
                    <>
                      {canPay && (
                        <Button asChild>
                          <Link href={`/payments/receivables?invoice=${encodeURIComponent(doc.name)}`}>Record payment</Link>
                        </Button>
                      )}
                      {canCancel && (
                        <Button
                          variant="secondary"
                          onClick={() =>
                            confirm.ask({
                              title: `Cancel ${doc.name}?`,
                              description:
                                "Its accounting entries are reversed and what it billed can be billed again. An invoice with payments against it can't be cancelled. This can't be undone.",
                              action: "Cancel invoice",
                              tone: "danger",
                              run: actions.cancel,
                            })
                          }
                          loading={actions.cancelling}
                          disabled={actions.busy}
                        >
                          Cancel invoice
                        </Button>
                      )}
                    </>
                  ) : undefined
                }
              />
              <ComplianceCard doc={doc} />
            </>
          }
        >
          <InvoicePaper doc={doc} />
        </PageColumns>
        {confirm.dialog}
      </Page>
    );
  }

  /* ── Draft: the form ── */
  return (
    <Page>
      {header}
      <ErrorAlert error={actions.error} title="ERPNext did not accept this" />
      {!canInvoice && (
        <Alert tone="neutral" title="Only accounts users can change invoices">
          You can read this draft; ask someone with the Accounts User role to submit it.
        </Alert>
      )}

      <PageColumns
        stickyAside
        aside={
          <>
            <TransactionSummary
              doc={doc}
              preparing={preparing}
              prepareError={prepareError}
              note={editable && dirty && !isNew ? <Text variant="small">Unsaved changes</Text> : undefined}
              actions={
                editable ? (
                  <>
                    <Button variant="secondary" onClick={actions.save} loading={actions.saving} disabled={actions.busy}>
                      Save as draft
                    </Button>
                    <Button
                      onClick={() =>
                        check(true) &&
                        confirm.ask({
                          title: "Submit this invoice?",
                          description: updatesStock
                            ? "Submitting posts the sale to the accounts and takes the goods out of stock. It can't be edited afterwards, only cancelled."
                            : "Submitting posts the sale to the accounts and marks it billed on its order or delivery. It can't be edited afterwards, only cancelled.",
                          action: "Submit",
                          run: actions.submit,
                        })
                      }
                      loading={actions.submitting}
                      disabled={actions.busy}
                    >
                      Save and submit
                    </Button>
                  </>
                ) : undefined
              }
            />
            <PartyCard doc={doc} name={doc.customer} />
          </>
        }
      >
        <Card>
          <CardHeader title="Details" />
          <CardBody>
            <FieldGrid columns={2}>
              <FormField label="Customer" required error={errors.customer}>
                <LinkField
                  doctype="Customer"
                  filters={{ disabled: 0 }}
                  value={doc.customer}
                  valueLabel={doc.customer_name}
                  // Rows from an order or delivery stay tied to its customer.
                  disabled={!editable || from.length > 0}
                  onValueChange={(v) => change((d) => ({ ...d, customer: v, customer_name: undefined }), { party: true })}
                  placeholder="Select customer"
                />
              </FormField>
              <FormField label="Customer's PO number" hint="Optional: printed on the invoice.">
                <Input
                  value={doc.po_no ?? ""}
                  disabled={!editable}
                  onChange={(e) => {
                    const po_no = e.currentTarget.value;
                    change((d) => ({ ...d, po_no }), { recalculate: false });
                  }}
                />
              </FormField>
              <FormField label="Invoice date" required>
                <DateField
                  value={doc.posting_date}
                  disabled={!editable}
                  // Without set_posting_time ERPNext dates the invoice at the moment of saving.
                  onValueChange={(v) =>
                    v &&
                    change((d) => ({
                      ...d,
                      posting_date: v,
                      set_posting_time: v === session?.today ? 0 : 1,
                      due_date: d.due_date && d.due_date < v ? v : d.due_date,
                    }))
                  }
                />
              </FormField>
              <FormField label="Due date" error={errors.due_date} hint="When the customer should pay.">
                <DateField
                  value={doc.due_date ?? null}
                  min={doc.posting_date}
                  disabled={!editable}
                  onValueChange={(v) => change((d) => ({ ...d, due_date: v }), { recalculate: false })}
                />
              </FormField>
            </FieldGrid>

            {canUpdateStock && (
              <div className="mt-5 space-y-4 border-t border-line-soft pt-5">
                <label className="flex items-start gap-2.5">
                  <Checkbox
                    checked={updatesStock}
                    disabled={!editable}
                    onCheckedChange={(v) => change((d) => ({ ...d, update_stock: v === true ? 1 : 0 }))}
                  />
                  <span>
                    <Text as="span" variant="body-strong">
                      Goods leave stock with this invoice
                    </Text>
                    <Text as="span" variant="small" className="block">
                      Turn on when the goods go out without a delivery note.
                    </Text>
                  </span>
                </label>
                {updatesStock && (
                  <FieldGrid columns={2}>
                    <FormField label="Warehouse" hint="Empty: each item's default.">
                      <LinkField
                        doctype="Warehouse"
                        filters={{ company: doc.company, is_group: 0, disabled: 0 }}
                        value={doc.set_warehouse ?? null}
                        disabled={!editable}
                        onValueChange={(v) =>
                          change((d) => ({
                            ...d,
                            set_warehouse: v,
                            items: d.items.map((r) => (v ? { ...r, warehouse: v } : r)),
                          }))
                        }
                        placeholder="Default warehouse"
                      />
                    </FormField>
                  </FieldGrid>
                )}
              </div>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Items"
            description={errors.items ? undefined : "Lower a quantity to bill part now and the rest later."}
          />
          <CardBody className="space-y-3">
            {errors.items && <Alert tone="danger" title={errors.items} />}
            <TransactionItems
              doc={doc}
              readOnly={!editable}
              showStock={updatesStock}
              onRowsChange={(items) => change((d) => ({ ...d, items }))}
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Notes and terms" />
          <CardBody>
            <FormField label="Terms" hint="Printed on the invoice.">
              <Textarea
                rows={4}
                value={doc.terms ?? ""}
                disabled={!editable}
                onChange={(e) => {
                  const terms = e.currentTarget.value;
                  change((d) => ({ ...d, terms }), { recalculate: false });
                }}
              />
            </FormField>
          </CardBody>
        </Card>
      </PageColumns>

      {confirm.dialog}
    </Page>
  );
}
