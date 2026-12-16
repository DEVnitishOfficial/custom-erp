"use client";

import { ArrowLeft, ReceiptText } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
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
import { hasAnyRole, INVOICE_ROLES } from "../../_transaction/roles";
import { type TransactionDoc, type TransactionItem, useTransactionDraft } from "../../_transaction/use-transaction-draft";

/*
 * Delivery Note (Lumen screen 15, "Dispatch goods"): new (empty, or made from a
 * sales order), draft, submitted (stock has left the warehouse) or cancelled.
 * Each row shows the stock in its warehouse; ERPNext refuses to submit a
 * delivery of more than there is.
 */

export type DeliveryNoteDoc = TransactionDoc & {
  doctype: "Delivery Note";
  customer: string | null;
  customer_name?: string;
  posting_date: string;
  posting_time?: string;
  set_posting_time?: 0 | 1;
  set_warehouse?: string | null;
  transporter_name?: string | null;
  vehicle_no?: string | null;
  instructions?: string | null;
  per_billed?: number;
};

type FieldErrors = { customer?: string; items?: string };

/** The sales orders this delivery is for (each row remembers its order). */
function sourceOrders(items: TransactionItem[]): string[] {
  return [
    ...new Set(items.map((r) => r.against_sales_order).filter((o): o is string => typeof o === "string" && !!o)),
  ];
}

/** Rows asking for more than their warehouse holds (services have no actual_qty). */
function shortRows(items: TransactionItem[]): TransactionItem[] {
  return items.filter((r) => r.item_code && typeof r.actual_qty === "number" && (r.qty ?? 0) > r.actual_qty);
}

export function DeliveryNoteForm({ initial }: { initial: DeliveryNoteDoc }) {
  const session = useSession();
  const editable = (initial.docstatus ?? 0) === 0;
  const { doc, change, reset, preparing, prepareError, dirty } = useTransactionDraft(initial, {
    editable,
    prepareOnLoad: true,
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const confirm = useConfirm();
  const isNew = !doc.name;
  const orders = sourceOrders(doc.items);

  /** For saving: customer and items. For submitting, also enough stock. */
  function check(forSubmit = false): boolean {
    const short = forSubmit ? shortRows(doc.items) : [];
    const found: FieldErrors = {
      customer: doc.customer ? undefined : "Choose a customer.",
      items: !doc.items.some((r) => r.item_code)
        ? "Add at least one item."
        : doc.items.some((r) => r.item_code && !r.qty)
          ? "Every item needs a quantity above 0."
          : short.length > 0
            ? `Not enough stock for ${short.map((r) => r.item_name ?? r.item_code).join(", ")}. Lower the quantity or pick another warehouse.`
            : undefined,
    };
    setErrors(found);
    return !found.customer && !found.items;
  }

  // Submitting or cancelling a delivery changes its order's delivered quantity and status.
  const actions = useDocumentActions({
    doctype: "Delivery Note",
    path: "/sales/delivery",
    doc,
    dirty,
    reset,
    check: () => check(false),
    related: ["Sales Order"],
  });

  const title = isNew ? "New delivery" : doc.name;
  const description = [
    doc.customer_name,
    doc.posting_date && formatDate(doc.posting_date, "long"),
    orders.length > 0 && `against ${orders.join(", ")}`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Page>
      <PageHeader
        title={title}
        status={!isNew && doc.status ? <StatusPill status={doc.status} /> : undefined}
        description={description || "Goods leaving the warehouse for a customer."}
        actions={
          <>
            <Button asChild variant="secondary">
              <Link href="/sales/delivery">
                <ArrowLeft /> Delivery
              </Link>
            </Button>
            {doc.docstatus === 1 &&
              (doc.status === "To Bill" || doc.status === "Partially Billed") &&
              hasAnyRole(session, INVOICE_ROLES) && (
                <Button asChild>
                  <Link href={`/sales/invoices/new?delivery=${encodeURIComponent(doc.name)}`}>
                    <ReceiptText /> Create invoice
                  </Link>
                </Button>
              )}
          </>
        }
      />

      <ErrorAlert error={actions.error} title="ERPNext did not accept this" />
      {doc.docstatus === 2 && (
        <Alert tone="neutral" title="This delivery is cancelled">
          The stock went back to the warehouse, and the order is open for delivery again.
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
              note={
                editable && dirty && !isNew ? (
                  <Text variant="small">Unsaved changes</Text>
                ) : doc.docstatus === 1 ? (
                  <Text variant="small">Billed {Math.round(doc.per_billed ?? 0)}%</Text>
                ) : undefined
              }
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
                          title: "Submit this delivery?",
                          description:
                            "Submitting takes the goods out of stock and marks them delivered on the order. It can't be edited afterwards, only cancelled.",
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
                ) : doc.docstatus === 1 ? (
                  <Button
                    variant="secondary"
                    onClick={() =>
                      confirm.ask({
                        title: `Cancel ${doc.name}?`,
                        description:
                          "The goods go back into stock and the order expects them again. This can't be undone.",
                        action: "Cancel delivery",
                        tone: "danger",
                        run: actions.cancel,
                      })
                    }
                    loading={actions.cancelling}
                    disabled={actions.busy}
                  >
                    Cancel delivery
                  </Button>
                ) : undefined
              }
            />
            <PartyCard doc={doc} name={doc.customer} />
          </>
        }
      >
        <Card>
          <CardHeader title="Dispatch details" />
          <CardBody>
            <FieldGrid columns={2}>
              <FormField label="Customer" required error={errors.customer}>
                <LinkField
                  doctype="Customer"
                  filters={{ disabled: 0 }}
                  value={doc.customer}
                  valueLabel={doc.customer_name}
                  // Rows from an order stay tied to its customer.
                  disabled={!editable || orders.length > 0}
                  onValueChange={(v) => change((d) => ({ ...d, customer: v, customer_name: undefined }), { party: true })}
                  placeholder="Select customer"
                />
              </FormField>
              <FormField label="Dispatch date" required>
                <DateField
                  value={doc.posting_date}
                  disabled={!editable}
                  // Without set_posting_time ERPNext posts the delivery at the moment of saving.
                  onValueChange={(v) =>
                    v &&
                    change((d) => ({ ...d, posting_date: v, set_posting_time: v === session?.today ? 0 : 1 }), {
                      recalculate: false,
                    })
                  }
                />
              </FormField>
              <FormField label="Warehouse" hint="Where the goods leave from. Empty: each item's default.">
                <LinkField
                  doctype="Warehouse"
                  filters={{ company: doc.company, is_group: 0, disabled: 0 }}
                  value={doc.set_warehouse ?? null}
                  disabled={!editable}
                  // The warehouse goes on every row; ERPNext then reads the stock there.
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
              <FormField label="Transporter" hint="Optional: the transport company's name.">
                {/* The name as text: the Supplier link needs buying access, which sales users don't have. */}
                <Input
                  value={doc.transporter_name ?? ""}
                  disabled={!editable}
                  onChange={(e) => {
                    const transporter_name = e.currentTarget.value;
                    change((d) => ({ ...d, transporter_name }), { recalculate: false });
                  }}
                />
              </FormField>
              <FormField label="Vehicle number" hint="Optional, e.g. DL01AB1234.">
                <Input
                  value={doc.vehicle_no ?? ""}
                  disabled={!editable}
                  onChange={(e) => {
                    const vehicle_no = e.currentTarget.value.toUpperCase();
                    change((d) => ({ ...d, vehicle_no }), { recalculate: false });
                  }}
                />
              </FormField>
            </FieldGrid>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Items"
            description={errors.items ? undefined : "Lower a quantity to deliver part now and the rest later."}
          />
          <CardBody className="space-y-3">
            {errors.items && <Alert tone="danger" title={errors.items} />}
            <TransactionItems
              doc={doc}
              readOnly={!editable}
              showStock
              onRowsChange={(items) => change((d) => ({ ...d, items }))}
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Instructions" />
          <CardBody>
            <FormField label="Delivery instructions" hint="Optional: for the driver or the customer.">
              <Textarea
                rows={3}
                value={doc.instructions ?? ""}
                disabled={!editable}
                onChange={(e) => {
                  const instructions = e.currentTarget.value;
                  change((d) => ({ ...d, instructions }), { recalculate: false });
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
