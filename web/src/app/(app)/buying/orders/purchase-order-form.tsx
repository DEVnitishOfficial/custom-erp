"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useState } from "react";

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

import { useConfirm, useDocumentActions } from "../../_transaction/document-actions";
import { PartyCard, PURCHASE_ITEMS, TransactionItems, TransactionSummary } from "../../_transaction/parts";
import { hasAnyRole, PURCHASE_ROLES } from "../../_transaction/roles";
import { type TransactionDoc, useTransactionDraft } from "../../_transaction/use-transaction-draft";
import { useSession } from "../../app-frame";

/*
 * Purchase Order (Lumen screen 22): new, draft, submitted (receipt and billing
 * progress; hold, close, cancel) or cancelled. The same pattern as the sales order;
 * prices come from the buying price list and input GST from the supplier's GSTIN.
 * `nextSteps` adds the buttons for the documents that follow (goods receipt, bill).
 */

export type PurchaseOrderDoc = TransactionDoc & {
  doctype: "Purchase Order";
  supplier: string | null;
  supplier_name?: string;
  transaction_date: string;
  schedule_date?: string | null;
  set_warehouse?: string | null;
  terms?: string | null;
  per_received?: number;
  per_billed?: number;
};

type FieldErrors = { supplier?: string; schedule_date?: string; items?: string };

const UPDATE_STATUS = "erpnext.buying.doctype.purchase_order.purchase_order.update_status";

/** Ordered → Received → Billed. The first step not done is the current one. */
function progressSteps(doc: PurchaseOrderDoc) {
  const steps = [
    { label: "Ordered", done: doc.docstatus === 1 },
    { label: "Received", done: (doc.per_received ?? 0) >= 100 },
    { label: "Billed", done: (doc.per_billed ?? 0) >= 100 },
  ];
  const current = steps.findIndex((s) => !s.done);
  return { labels: steps.map((s) => s.label), current: current === -1 ? steps.length : current };
}

export function PurchaseOrderForm({
  initial,
  nextSteps,
}: {
  initial: PurchaseOrderDoc;
  /** Buttons for a submitted order, e.g. "Receive goods" and "Create bill". */
  nextSteps?: (order: PurchaseOrderDoc) => ReactNode;
}) {
  const session = useSession();
  const canOrder = hasAnyRole(session, PURCHASE_ROLES);
  const editable = (initial.docstatus ?? 0) === 0 && canOrder;
  const { doc, change, reset, preparing, prepareError, dirty } = useTransactionDraft(initial, { editable });
  const [errors, setErrors] = useState<FieldErrors>({});
  const confirm = useConfirm();
  const isNew = !doc.name;

  function check(): boolean {
    const found: FieldErrors = {
      supplier: doc.supplier ? undefined : "Choose a supplier.",
      schedule_date: !doc.schedule_date
        ? "Choose the date the goods are needed by."
        : doc.schedule_date < doc.transaction_date
          ? "The required-by date can't be before the order date."
          : undefined,
      items: !doc.items.some((r) => r.item_code)
        ? "Add at least one item."
        : doc.items.some((r) => r.item_code && !r.qty)
          ? "Every item needs a quantity above 0."
          : undefined,
    };
    setErrors(found);
    return !found.supplier && !found.schedule_date && !found.items;
  }

  const actions = useDocumentActions({ doctype: "Purchase Order", path: "/buying/orders", doc, dirty, reset, check });
  const status = useDocMethod<PurchaseOrderDoc>("Purchase Order", UPDATE_STATUS);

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
  const steps = progressSteps(doc);
  const description = [doc.supplier_name, doc.transaction_date && formatDate(doc.transaction_date, "long")]
    .filter(Boolean)
    .join(" · ");

  const submittedActions = !canOrder ? undefined : doc.status === "On Hold" ? (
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
            description: "A closed order expects no more goods or bills; what is left is dropped. It can be re-opened.",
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
              "A cancelled order stays in the records but can't be received or billed. An order with receipts or bills against it can't be cancelled. This can't be undone.",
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
        title={isNew ? "New purchase order" : doc.name}
        status={!isNew && doc.status ? <StatusPill status={doc.status} /> : undefined}
        description={description || "An order placed with a supplier. Submit it to receive and bill against it."}
        actions={
          <>
            <Button asChild variant="secondary">
              <Link href="/buying/orders">
                <ArrowLeft /> Orders
              </Link>
            </Button>
            {doc.docstatus === 1 && nextSteps?.(doc)}
          </>
        }
      />

      <ErrorAlert error={actions.error ?? status.error} title="ERPNext did not accept this" />
      {doc.docstatus === 2 && (
        <Alert tone="neutral" title="This order is cancelled">
          It can no longer be changed, received or billed.
        </Alert>
      )}
      {doc.status === "On Hold" && (
        <Alert tone="warning" title="This order is on hold">
          {"Goods can't be received or billed until it is resumed."}
        </Alert>
      )}
      {doc.status === "Closed" && (
        <Alert tone="neutral" title="This order is closed">
          What was not received or billed is no longer expected. Re-open it to continue.
        </Alert>
      )}
      {!canOrder && doc.docstatus === 0 && (
        <Alert tone="neutral" title="Only purchase users can change orders">
          You can read this draft.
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
                            "After submitting, the order can't be edited. Goods receipts and bills are made from it; it can still be put on hold, closed or cancelled.",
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
            <PartyCard doc={doc} name={doc.supplier} kind="supplier" />
          </>
        }
      >
        {doc.docstatus === 1 && (
          <Card>
            <CardBody className="space-y-3">
              <ProgressSteps label="Order progress" steps={steps.labels} current={steps.current} />
              <Text variant="small">
                Received {Math.round(doc.per_received ?? 0)}% · Billed {Math.round(doc.per_billed ?? 0)}%
              </Text>
            </CardBody>
          </Card>
        )}

        <Card>
          <CardHeader title="Details" />
          <CardBody>
            <FieldGrid columns={2}>
              <FormField label="Supplier" required error={errors.supplier}>
                <LinkField
                  doctype="Supplier"
                  filters={{ disabled: 0 }}
                  value={doc.supplier}
                  valueLabel={doc.supplier_name}
                  disabled={!editable}
                  onValueChange={(v) => change((d) => ({ ...d, supplier: v, supplier_name: undefined }), { party: true })}
                  placeholder="Select supplier"
                />
              </FormField>
              <FormField label="Order date" required>
                <DateField
                  value={doc.transaction_date}
                  disabled={!editable}
                  onValueChange={(v) => v && change((d) => ({ ...d, transaction_date: v }))}
                />
              </FormField>
              <FormField label="Required by" required error={errors.schedule_date} hint="When the goods are expected.">
                <DateField
                  value={doc.schedule_date ?? null}
                  min={doc.transaction_date}
                  disabled={!editable}
                  // Every row gets the same date, as Desk does with the order's "Required By".
                  onValueChange={(v) =>
                    change(
                      (d) => ({ ...d, schedule_date: v, items: d.items.map((r) => ({ ...r, schedule_date: v })) }),
                      { recalculate: false },
                    )
                  }
                />
              </FormField>
              <FormField label="Receive into" hint="Optional: else each item's or the company's default warehouse.">
                <LinkField
                  doctype="Warehouse"
                  filters={{ company: doc.company, is_group: 0, disabled: 0 }}
                  value={doc.set_warehouse ?? null}
                  disabled={!editable}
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
              errors.items ? undefined : "Prices come from the Standard Buying price list; you can change them."
            }
          />
          <CardBody className="space-y-3">
            {errors.items && <Alert tone="danger" title={errors.items} />}
            <TransactionItems
              doc={doc}
              readOnly={!editable}
              itemFilters={PURCHASE_ITEMS}
              onRowsChange={(items) =>
                // New rows get the order's required-by date and warehouse.
                change((d) => ({
                  ...d,
                  items: items.map((r) => ({
                    ...r,
                    schedule_date: r.schedule_date ?? d.schedule_date,
                    ...(d.set_warehouse && !r.warehouse ? { warehouse: d.set_warehouse } : {}),
                  })),
                }))
              }
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Notes and terms" />
          <CardBody>
            <FormField label="Terms" hint="Printed on the purchase order.">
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
