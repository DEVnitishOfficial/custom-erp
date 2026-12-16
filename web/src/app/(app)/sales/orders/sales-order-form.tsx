"use client";

import { ArrowLeft, ReceiptText, Truck } from "lucide-react";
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
  ProgressSteps,
  StatusPill,
  Text,
  Textarea,
  toast,
} from "@/components/brand";
import { formatDate } from "@/lib/format";
import { useDocMethod } from "@/lib/queries";

import { useSession } from "../../app-frame";
import { useConfirm, useDocumentActions } from "../../_transaction/document-actions";
import { PartyCard, TransactionItems, TransactionSummary } from "../../_transaction/parts";
import { hasAnyRole, INVOICE_ROLES } from "../../_transaction/roles";
import { type TransactionDoc, type TransactionItem, useTransactionDraft } from "../../_transaction/use-transaction-draft";

/*
 * Sales Order (Lumen screen 14): new (empty, or made from a quotation), draft,
 * submitted (delivery and billing progress; create delivery, hold, close,
 * cancel) or cancelled.
 * Same pattern as the quotation form; the shared parts are in ../_transaction.
 */

export type SalesOrderDoc = TransactionDoc & {
  doctype: "Sales Order";
  customer: string | null;
  customer_name?: string;
  transaction_date: string;
  delivery_date?: string | null;
  po_no?: string | null;
  set_warehouse?: string | null;
  order_type?: string;
  terms?: string | null;
  per_delivered?: number;
  per_billed?: number;
  delivery_status?: string;
  billing_status?: string;
};

type FieldErrors = { customer?: string; delivery_date?: string; items?: string };

const UPDATE_STATUS = "erpnext.selling.doctype.sales_order.sales_order.update_status";

/** The quotations this order was made from (each row remembers its quotation). */
function sourceQuotations(items: TransactionItem[]): string[] {
  return [...new Set(items.map((r) => r.prevdoc_docname).filter((q): q is string => typeof q === "string" && !!q))];
}

/** Lumen's strip: Quoted → Confirmed → Delivered → Invoiced. The first step not done is the current one. */
function progressSteps(doc: SalesOrderDoc, quoted: boolean) {
  const steps = [
    ...(quoted ? [{ label: "Quoted", done: true }] : []),
    { label: "Confirmed", done: doc.docstatus === 1 },
    { label: "Delivered", done: (doc.per_delivered ?? 0) >= 100 },
    { label: "Invoiced", done: (doc.per_billed ?? 0) >= 100 },
  ];
  const current = steps.findIndex((s) => !s.done);
  return { labels: steps.map((s) => s.label), current: current === -1 ? steps.length : current };
}

export function SalesOrderForm({ initial }: { initial: SalesOrderDoc }) {
  const session = useSession();
  const editable = (initial.docstatus ?? 0) === 0;
  const { doc, change, reset, preparing, prepareError, dirty } = useTransactionDraft(initial, { editable });
  const [errors, setErrors] = useState<FieldErrors>({});
  const confirm = useConfirm();
  const isNew = !doc.name;
  const quotations = sourceQuotations(doc.items);

  function check(): boolean {
    const found: FieldErrors = {
      customer: doc.customer ? undefined : "Choose a customer.",
      delivery_date: !doc.delivery_date
        ? "Choose a delivery date."
        : doc.delivery_date < doc.transaction_date
          ? "The delivery date can't be before the order date."
          : undefined,
      items: !doc.items.some((r) => r.item_code)
        ? "Add at least one item."
        : doc.items.some((r) => r.item_code && !r.qty)
          ? "Every item needs a quantity above 0."
          : undefined,
    };
    setErrors(found);
    return !found.customer && !found.delivery_date && !found.items;
  }

  // Submitting or cancelling an order changes its quotation's status (Ordered / Open).
  const actions = useDocumentActions({
    doctype: "Sales Order",
    path: "/sales/orders",
    doc,
    dirty,
    reset,
    check,
    related: ["Quotation"],
  });
  const status = useDocMethod<SalesOrderDoc>("Sales Order", UPDATE_STATUS);

  function setStatus(next: "On Hold" | "Closed" | "Draft", message: string) {
    status.mutate(
      { name: doc.name, status: next },
      {
        onSuccess: (saved) => {
          reset(saved);
          toast.success(message);
        },
      },
    );
  }

  const busy = actions.busy || status.isPending;
  const title = isNew ? "New sales order" : doc.name;
  const description = [
    doc.customer_name,
    doc.transaction_date && formatDate(doc.transaction_date, "long"),
    quotations.length > 0 && `from ${quotations.join(", ")}`,
  ]
    .filter(Boolean)
    .join(" · ");
  const steps = progressSteps(doc, quotations.length > 0);
  // ERPNext delivers only submitted orders that still have goods to deliver (not on hold or closed).
  const canDeliver = doc.docstatus === 1 && (doc.status === "To Deliver and Bill" || doc.status === "To Deliver");
  // Billing needs an accounts role; ERPNext bills what is not billed yet, delivered or not.
  const canBill =
    doc.docstatus === 1 &&
    (doc.status === "To Deliver and Bill" || doc.status === "To Bill") &&
    hasAnyRole(session, INVOICE_ROLES);

  const submittedActions =
    doc.status === "On Hold" ? (
      <Button onClick={() => setStatus("Draft", `${doc.name} resumed`)} loading={status.isPending} disabled={busy}>
        Resume order
      </Button>
    ) : doc.status === "Closed" ? (
      <Button onClick={() => setStatus("Draft", `${doc.name} re-opened`)} loading={status.isPending} disabled={busy}>
        Re-open order
      </Button>
    ) : doc.status === "Completed" ? undefined : (
      <>
        <Button
          variant="secondary"
          onClick={() => setStatus("On Hold", `${doc.name} put on hold`)}
          loading={status.isPending && status.variables?.status === "On Hold"}
          disabled={busy}
        >
          Put on hold
        </Button>
        <Button
          variant="secondary"
          onClick={() =>
            confirm.ask({
              title: `Close ${doc.name}?`,
              description:
                "A closed order needs no more delivery or billing; what is left is dropped. It can be re-opened later.",
              action: "Close order",
              run: () => setStatus("Closed", `${doc.name} closed`),
            })
          }
          disabled={busy}
        >
          Close
        </Button>
        <Button
          variant="secondary"
          onClick={() =>
            confirm.ask({
              title: `Cancel ${doc.name}?`,
              description:
                "A cancelled order stays in the records but can't be delivered or billed, and its quotation opens again. This can't be undone.",
              action: "Cancel order",
              tone: "danger",
              run: actions.cancel,
            })
          }
          loading={actions.cancelling}
          disabled={busy}
        >
          Cancel order
        </Button>
      </>
    );

  return (
    <Page>
      <PageHeader
        title={title}
        status={!isNew && doc.status ? <StatusPill status={doc.status} /> : undefined}
        description={description || "An order the customer confirmed. Submit it to deliver and bill it."}
        actions={
          <>
            <Button asChild variant="secondary">
              <Link href="/sales/orders">
                <ArrowLeft /> Orders
              </Link>
            </Button>
            {canDeliver && (
              <Button asChild>
                <Link href={`/sales/delivery/new?order=${encodeURIComponent(doc.name)}`}>
                  <Truck /> Create delivery
                </Link>
              </Button>
            )}
            {canBill && (
              <Button asChild variant={canDeliver ? "secondary" : "primary"}>
                <Link href={`/sales/invoices/new?order=${encodeURIComponent(doc.name)}`}>
                  <ReceiptText /> Create invoice
                </Link>
              </Button>
            )}
          </>
        }
      />

      <ErrorAlert error={actions.error ?? status.error} title="ERPNext did not accept this" />
      {doc.docstatus === 2 && (
        <Alert tone="neutral" title="This order is cancelled">
          It can no longer be changed, delivered or billed.
        </Alert>
      )}
      {doc.status === "On Hold" && (
        <Alert tone="warning" title="This order is on hold">
          {"It can't be delivered or billed until it is resumed."}
        </Alert>
      )}
      {doc.status === "Closed" && (
        <Alert tone="neutral" title="This order is closed">
          What was not delivered or billed is no longer expected. Re-open it to continue.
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
                    <Button variant="secondary" onClick={actions.save} loading={actions.saving} disabled={busy}>
                      Save as draft
                    </Button>
                    <Button
                      onClick={() =>
                        check() &&
                        confirm.ask({
                          title: "Submit this order?",
                          description:
                            "After submitting, the order can't be edited. Deliveries and invoices are made from it; it can still be put on hold, closed or cancelled.",
                          action: "Submit",
                          run: actions.submit,
                        })
                      }
                      loading={actions.submitting}
                      disabled={busy}
                    >
                      Save and submit
                    </Button>
                  </>
                ) : doc.docstatus === 1 ? (
                  submittedActions
                ) : undefined
              }
            />
            <PartyCard doc={doc} name={doc.customer} />
          </>
        }
      >
        {doc.docstatus === 1 && (
          <Card>
            <CardBody className="space-y-3">
              <ProgressSteps label="Order progress" steps={steps.labels} current={steps.current} />
              <Text variant="small">
                Delivered {Math.round(doc.per_delivered ?? 0)}% · Billed {Math.round(doc.per_billed ?? 0)}%
              </Text>
            </CardBody>
          </Card>
        )}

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
                  disabled={!editable}
                  onValueChange={(v) => change((d) => ({ ...d, customer: v, customer_name: undefined }), { party: true })}
                  placeholder="Select customer"
                />
              </FormField>
              <FormField label="Customer's PO number" hint="Optional: the customer's own order reference.">
                <Input
                  value={doc.po_no ?? ""}
                  disabled={!editable}
                  onChange={(e) => {
                    const po_no = e.currentTarget.value;
                    change((d) => ({ ...d, po_no }), { recalculate: false });
                  }}
                />
              </FormField>
              <FormField label="Order date" required>
                <DateField
                  value={doc.transaction_date}
                  disabled={!editable}
                  onValueChange={(v) => v && change((d) => ({ ...d, transaction_date: v }))}
                />
              </FormField>
              <FormField label="Deliver by" required error={errors.delivery_date}>
                <DateField
                  value={doc.delivery_date ?? null}
                  min={doc.transaction_date}
                  disabled={!editable}
                  // Every row gets the same date: ERPNext sets the order's date to the latest row date on save.
                  onValueChange={(v) =>
                    change(
                      (d) => ({ ...d, delivery_date: v, items: d.items.map((r) => ({ ...r, delivery_date: v })) }),
                      { recalculate: false },
                    )
                  }
                />
              </FormField>
              <FormField label="Deliver from" hint="Optional: else each item's or the company's default warehouse.">
                <LinkField
                  doctype="Warehouse"
                  filters={{ company: doc.company, is_group: 0, disabled: 0 }}
                  value={doc.set_warehouse ?? null}
                  disabled={!editable}
                  // Desk does the same: the order's warehouse goes on every row.
                  onValueChange={(v) =>
                    change(
                      (d) => ({
                        ...d,
                        set_warehouse: v,
                        items: d.items.map((r) => (v ? { ...r, warehouse: v } : r)),
                      }),
                      { recalculate: false },
                    )
                  }
                  placeholder="Default warehouse"
                />
              </FormField>
            </FieldGrid>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Items"
            description={
              errors.items ? undefined : "Prices come from the Standard Selling price list; you can change them."
            }
          />
          <CardBody className="space-y-3">
            {errors.items && <Alert tone="danger" title={errors.items} />}
            <TransactionItems
              doc={doc}
              readOnly={!editable}
              onRowsChange={(items) => change((d) => ({ ...d, items }))}
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Notes and terms" />
          <CardBody>
            <FormField label="Terms" hint="Printed on the order confirmation.">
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
