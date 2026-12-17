"use client";

import { useQueries } from "@tanstack/react-query";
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
  Input,
  ItemsTable,
  LinkField,
  NumberField,
  Page,
  PageColumns,
  PageHeader,
  StatusPill,
  Text,
} from "@/components/brand";
import { type DocBase, getDoc } from "@/lib/frappe-docs";
import { formatDate } from "@/lib/format";
import { docKeys } from "@/lib/queries";

import { useConfirm, useDocumentActions } from "../../_transaction/document-actions";
import { ItemLabel, PartyCard, PURCHASE_ITEMS, TransactionSummary } from "../../_transaction/parts";
import { hasAnyRole, ORDER_READ_ROLES, RECEIPT_ROLES } from "../../_transaction/roles";
import {
  newRowKey,
  type TransactionDoc,
  type TransactionItem,
  useTransactionDraft,
} from "../../_transaction/use-transaction-draft";
import { useSession } from "../../app-frame";

/*
 * Goods receipt (Purchase Receipt, Lumen screen 23): what arrived from the supplier,
 * usually against a purchase order. Each row has the quantity accepted into the
 * warehouse and the quantity rejected (into the rejected-goods warehouse); ERPNext
 * requires received = accepted + rejected, so the form keeps received_qty in step.
 * Submitting puts the accepted goods into stock and updates the order's Received %.
 */

export type PurchaseReceiptDoc = TransactionDoc & {
  doctype: "Purchase Receipt";
  supplier: string | null;
  supplier_name?: string;
  posting_date: string;
  set_posting_time?: 0 | 1;
  supplier_delivery_note?: string | null;
  set_warehouse?: string | null;
  rejected_warehouse?: string | null;
  per_billed?: number;
};

type OrderDoc = DocBase & { items: { name: string; qty: number; received_qty: number }[] };
type FieldErrors = { supplier?: string; rejected_warehouse?: string; items?: string };

/** The purchase orders this receipt is against (each row remembers its order). */
function sourceOrders(items: TransactionItem[]): string[] {
  return [...new Set(items.map((r) => r.purchase_order).filter((o): o is string => typeof o === "string" && !!o))];
}

/** Accepted and rejected decide what was received; ERPNext checks received = accepted + rejected. */
function withReceived(row: TransactionItem): TransactionItem {
  const rejected = Number(row.rejected_qty ?? 0);
  return { ...row, received_qty: (row.qty ?? 0) + rejected, rejected_qty: rejected };
}

export function PurchaseReceiptForm({
  initial,
  nextSteps,
}: {
  initial: PurchaseReceiptDoc;
  /** Buttons for a submitted receipt, e.g. "Create bill". */
  nextSteps?: (receipt: PurchaseReceiptDoc) => ReactNode;
}) {
  const session = useSession();
  const canReceive = hasAnyRole(session, RECEIPT_ROLES);
  const editable = (initial.docstatus ?? 0) === 0 && canReceive;
  const { doc, change, reset, preparing, prepareError, dirty } = useTransactionDraft(
    { ...initial, items: initial.items.map(withReceived) },
    { editable },
  );
  const [errors, setErrors] = useState<FieldErrors>({});
  const confirm = useConfirm();
  const isNew = !doc.name;
  const orders = sourceOrders(doc.items);

  // The orders' rows: how much was ordered and received before, for "Ordered" and the row status.
  // Accounts users can open receipts (to bill them) but not orders: they see no "Ordered".
  const canReadOrders = hasAnyRole(session, ORDER_READ_ROLES);
  const orderDocs = useQueries({
    queries: orders.map((name) => ({
      queryKey: docKeys.one("Purchase Order", name),
      queryFn: ({ signal }: { signal: AbortSignal }) => getDoc<OrderDoc>("Purchase Order", name, signal),
      enabled: canReadOrders,
    })),
    combine: (results) => results.flatMap((r) => r.data?.items ?? []),
  });
  const orderRows = new Map(orderDocs.map((r) => [r.name, r]));

  /** Still expected for this row: ordered minus received on other receipts. */
  function expected(row: TransactionItem): number | null {
    const po = typeof row.purchase_order_item === "string" ? orderRows.get(row.purchase_order_item) : undefined;
    if (!po) return null;
    const thisReceipt = doc.docstatus === 1 ? Number(row.received_qty ?? 0) : 0;
    return po.qty - (po.received_qty - thisReceipt);
  }

  function check(): boolean {
    const rejected = doc.items.some((r) => r.item_code && Number(r.rejected_qty ?? 0) > 0);
    const found: FieldErrors = {
      supplier: doc.supplier ? undefined : "Choose a supplier.",
      rejected_warehouse: rejected && !doc.rejected_warehouse ? "Rejected goods need a warehouse to go to." : undefined,
      items: !doc.items.some((r) => r.item_code)
        ? "Add at least one item."
        : doc.items.some((r) => r.item_code && !Number(r.received_qty ?? 0))
          ? "Every item needs an accepted or rejected quantity above 0."
          : undefined,
    };
    setErrors(found);
    return !found.supplier && !found.rejected_warehouse && !found.items;
  }

  // Submitting or cancelling a receipt changes its order's received quantity and status.
  const actions = useDocumentActions({
    doctype: "Purchase Receipt",
    path: "/buying/receipts",
    doc,
    dirty,
    reset,
    check,
    related: ["Purchase Order"],
  });

  const description = [
    doc.supplier_name,
    doc.posting_date && formatDate(doc.posting_date, "long"),
    orders.length > 0 && `against ${orders.join(", ")}`,
  ]
    .filter(Boolean)
    .join(" · ");

  const setRows = (items: TransactionItem[]) =>
    change((d) => ({
      ...d,
      items: items.map((r) =>
        withReceived({
          ...r,
          warehouse: r.warehouse ?? d.set_warehouse ?? undefined,
          ...(d.rejected_warehouse && !r.rejected_warehouse ? { rejected_warehouse: d.rejected_warehouse } : {}),
        }),
      ),
    }));

  return (
    <Page>
      <PageHeader
        title={isNew ? "New goods receipt" : doc.name}
        status={!isNew && doc.status ? <StatusPill status={doc.status} /> : undefined}
        description={description || "Goods received from a supplier."}
        actions={
          <>
            <Button asChild variant="secondary">
              <Link href="/buying/receipts">
                <ArrowLeft /> Goods receipt
              </Link>
            </Button>
            {doc.docstatus === 1 && nextSteps?.(doc)}
          </>
        }
      />

      <ErrorAlert error={actions.error} title="ERPNext did not accept this" />
      {doc.docstatus === 2 && (
        <Alert tone="neutral" title="This receipt is cancelled">
          Its goods are out of stock again, and its order expects them again.
        </Alert>
      )}
      {!canReceive && doc.docstatus === 0 && (
        <Alert tone="neutral" title="Only purchase and stock users can change receipts">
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
              note={
                doc.docstatus === 1 ? (
                  <Text variant="small">Billed {Math.round(doc.per_billed ?? 0)}%</Text>
                ) : editable && dirty && !isNew ? (
                  <Text variant="small">Unsaved changes</Text>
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
                        check() &&
                        confirm.ask({
                          title: "Confirm this receipt?",
                          description:
                            "Submitting puts the accepted goods into stock and the rejected ones into the rejected warehouse, and updates the order. It can't be edited afterwards, only cancelled.",
                          action: "Confirm receipt",
                          run: actions.submit,
                        })
                      }
                      loading={actions.submitting}
                      disabled={actions.busy}
                    >
                      Confirm receipt
                    </Button>
                  </>
                ) : doc.docstatus === 1 && canReceive ? (
                  <Button
                    variant="secondary"
                    onClick={() =>
                      confirm.ask({
                        title: `Cancel ${doc.name}?`,
                        description:
                          "Its goods are taken out of stock again and its order expects them again. A receipt with a bill against it can't be cancelled. This can't be undone.",
                        action: "Cancel receipt",
                        tone: "danger",
                        run: actions.cancel,
                      })
                    }
                    loading={actions.cancelling}
                    disabled={actions.busy}
                  >
                    Cancel receipt
                  </Button>
                ) : undefined
              }
            />
            <PartyCard doc={doc} name={doc.supplier} kind="supplier" />
          </>
        }
      >
        <Card>
          <CardHeader title="Receipt details" />
          <CardBody>
            <FieldGrid columns={2}>
              <FormField label="Supplier" required error={errors.supplier}>
                <LinkField
                  doctype="Supplier"
                  filters={{ disabled: 0 }}
                  value={doc.supplier}
                  valueLabel={doc.supplier_name}
                  // Rows from an order stay tied to its supplier.
                  disabled={!editable || orders.length > 0}
                  onValueChange={(v) =>
                    change((d) => ({ ...d, supplier: v, supplier_name: undefined }), { party: true })
                  }
                  placeholder="Select supplier"
                />
              </FormField>
              <FormField label="Supplier challan" hint="The supplier's delivery note number.">
                <Input
                  value={doc.supplier_delivery_note ?? ""}
                  disabled={!editable}
                  onChange={(e) => {
                    const supplier_delivery_note = e.currentTarget.value;
                    change((d) => ({ ...d, supplier_delivery_note }), { recalculate: false });
                  }}
                />
              </FormField>
              <FormField label="Receipt date" required>
                <DateField
                  value={doc.posting_date}
                  max={session?.today}
                  disabled={!editable}
                  // Without set_posting_time ERPNext posts the receipt at the moment of saving.
                  onValueChange={(v) =>
                    v &&
                    change((d) => ({ ...d, posting_date: v, set_posting_time: v === session?.today ? 0 : 1 }), {
                      recalculate: false,
                    })
                  }
                />
              </FormField>
              <FormField label="Warehouse" hint="Where accepted goods go. Empty: each item's default.">
                <LinkField
                  doctype="Warehouse"
                  filters={{ company: doc.company, is_group: 0, disabled: 0 }}
                  value={doc.set_warehouse ?? null}
                  disabled={!editable}
                  onValueChange={(v) =>
                    change(
                      (d) => ({ ...d, set_warehouse: v, items: d.items.map((r) => (v ? { ...r, warehouse: v } : r)) }),
                      {
                        recalculate: false,
                      },
                    )
                  }
                  placeholder="Default warehouse"
                />
              </FormField>
              <FormField
                label="Rejected goods go to"
                error={errors.rejected_warehouse}
                hint="Needed when anything is rejected."
              >
                <LinkField
                  doctype="Warehouse"
                  filters={{ company: doc.company, is_group: 0, disabled: 0 }}
                  value={doc.rejected_warehouse ?? null}
                  disabled={!editable}
                  onValueChange={(v) =>
                    change(
                      (d) => ({
                        ...d,
                        rejected_warehouse: v,
                        items: d.items.map((r) => ({ ...r, rejected_warehouse: v })),
                      }),
                      { recalculate: false },
                    )
                  }
                  placeholder="Rejected warehouse"
                />
              </FormField>
            </FieldGrid>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Items"
            description={
              errors.items ? undefined : "Prices come from the order; amounts are in the summary. Rejected goods go to the rejected warehouse."
            }
          />
          <CardBody className="space-y-3">
            {errors.items && <Alert tone="danger" title={errors.items} />}
            <ItemsTable<TransactionItem>
              label="Items"
              rows={doc.items}
              onRowsChange={setRows}
              readOnly={!editable}
              minRows={1}
              addLabel="Add line"
              newRow={() => ({ __key: newRowKey(), item_code: null, qty: 1, rate: null, rejected_qty: 0 })}
              getRowKey={(r) => r.__key}
              columns={[
                {
                  key: "item_code",
                  header: "Item",
                  required: true,
                  width: "w-full min-w-44 max-w-0",
                  cell: (r, c) =>
                    c.readOnly || r.purchase_order_item ? (
                      <ItemLabel row={r} />
                    ) : (
                      <LinkField
                        doctype="Item"
                        filters={PURCHASE_ITEMS}
                        aria-label={c.label}
                        value={r.item_code}
                        valueLabel={r.item_name ? `${r.item_name} (${r.item_code})` : undefined}
                        onValueChange={(v) =>
                          c.update({
                            item_code: v,
                            rate: null,
                            item_name: undefined,
                            amount: undefined,
                            uom: undefined,
                          })
                        }
                        placeholder="Select item"
                      />
                    ),
                },
                {
                  key: "ordered",
                  header: "Ordered",
                  align: "right",
                  width: "min-w-20",
                  cell: (r) => {
                    const want = expected(r);
                    return want === null ? <Text variant="small">–</Text> : <span>{want}</span>;
                  },
                },
                {
                  key: "qty",
                  header: "Accepted",
                  align: "right",
                  width: "min-w-28",
                  cell: (r, c) =>
                    c.readOnly ? (
                      <span>
                        {r.qty} {r.uom}
                      </span>
                    ) : (
                      <NumberField
                        aria-label={c.label}
                        value={r.qty}
                        min={0}
                        unit={r.uom}
                        onValueChange={(v) => c.update({ qty: v })}
                      />
                    ),
                },
                {
                  key: "rejected_qty",
                  header: "Rejected",
                  align: "right",
                  width: "min-w-24",
                  cell: (r, c) =>
                    c.readOnly ? (
                      <span>{Number(r.rejected_qty ?? 0)}</span>
                    ) : (
                      <NumberField
                        aria-label={c.label}
                        value={Number(r.rejected_qty ?? 0)}
                        min={0}
                        onValueChange={(v) => c.update({ rejected_qty: v ?? 0 })}
                      />
                    ),
                },
                {
                  key: "state",
                  header: "Status",
                  width: "w-28",
                  cell: (r) => {
                    const want = expected(r);
                    if (want === null || !r.item_code) return null;
                    return (r.qty ?? 0) >= want && !Number(r.rejected_qty ?? 0) ? (
                      <StatusPill status="Complete" tone="success" />
                    ) : (
                      <StatusPill status="Partial" tone="warning" />
                    );
                  },
                },
              ]}
            />
          </CardBody>
        </Card>
      </PageColumns>

      {confirm.dialog}
    </Page>
  );
}
