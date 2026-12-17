"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import {
  Alert,
  Amount,
  Button,
  Card,
  CardBody,
  CardHeader,
  DataTable,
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
  type TotalsRow,
} from "@/components/brand";
import { formatDate } from "@/lib/format";

import { useConfirm, useDocumentActions } from "../../_transaction/document-actions";
import { PartyCard, PURCHASE_ITEMS, TransactionItems, TransactionSummary } from "../../_transaction/parts";
import { BILL_ROLES, hasAnyRole } from "../../_transaction/roles";
import {
  type TransactionDoc,
  type TransactionItem,
  useTransactionDraft,
} from "../../_transaction/use-transaction-draft";
import { useSession } from "../../app-frame";

/*
 * Purchase bill (Purchase Invoice, Lumen screen 24): the supplier's invoice entered
 * in our books, with TDS shown while it is typed. ERPNext and India Compliance work
 * out the TDS: each item row carries the supplier's withholding category, and the
 * deduction appears as a "Deduct" tax row once the year's purchases from that
 * supplier pass the threshold. What is paid to the supplier is the net amount; the
 * TDS goes to the TDS Payable account until it is paid to the government.
 */

export type WithholdingEntry = {
  tax_withholding_category?: string;
  tax_rate?: number;
  taxable_amount?: number;
  withholding_amount?: number;
};

export type PurchaseInvoiceDoc = TransactionDoc & {
  doctype: "Purchase Invoice";
  supplier: string | null;
  supplier_name?: string;
  posting_date: string;
  set_posting_time?: 0 | 1;
  bill_no?: string | null;
  bill_date?: string | null;
  due_date?: string | null;
  outstanding_amount?: number;
  taxes_and_charges_added?: number;
  taxes_and_charges_deducted?: number;
  tax_withholding_entries?: WithholdingEntry[];
};

type FieldErrors = { supplier?: string; bill_no?: string; bill_date?: string; due_date?: string; items?: string };

/** The orders and receipts this bill is for (each row remembers them). */
function sources(items: TransactionItem[], field: "purchase_order" | "purchase_receipt"): string[] {
  return [...new Set(items.map((r) => r[field]).filter((v): v is string => typeof v === "string" && !!v))];
}

/** Invoice value → GST → gross → TDS → net payable, as on Lumen's bill. */
function billRows(doc: PurchaseInvoiceDoc): TotalsRow[] {
  const added = (doc.taxes ?? []).filter((t) => t.add_deduct_tax !== "Deduct");
  const deducted = (doc.taxes ?? []).filter((t) => t.add_deduct_tax === "Deduct");
  const gross = (doc.net_total ?? 0) + (doc.taxes_and_charges_added ?? 0);
  return [
    { label: "Invoice value", value: doc.net_total ?? 0 },
    ...added.map((t) => ({
      label: `${t.description ?? t.account_head}${t.rate ? ` ${t.rate}%` : ""}`,
      value: t.tax_amount ?? 0,
      muted: true,
    })),
    { label: "Gross invoice", value: gross },
    ...(deducted.length > 0
      ? deducted.map((t) => ({ label: "TDS", value: -(t.tax_amount ?? 0), muted: true }))
      : [{ label: "TDS", text: "None", muted: true }]),
    ...(doc.rounding_adjustment ? [{ label: "Rounding", value: doc.rounding_adjustment, muted: true }] : []),
    { label: "Net payable", value: doc.rounded_total || doc.grand_total || 0, emphasis: true },
  ];
}

export function PurchaseInvoiceForm({ initial }: { initial: PurchaseInvoiceDoc }) {
  const session = useSession();
  const canBill = hasAnyRole(session, BILL_ROLES);
  const editable = (initial.docstatus ?? 0) === 0 && canBill;
  // Payment Entry belongs to the same accounts roles as bills.
  const canPay = canBill && initial.docstatus === 1 && (initial.outstanding_amount ?? 0) > 0;
  const { doc, change, reset, preparing, prepareError, dirty } = useTransactionDraft(initial, {
    editable,
    // Mapped from an order or receipt: show the TDS before the first change.
    prepareOnLoad: true,
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const confirm = useConfirm();
  const isNew = !doc.name;
  const orders = sources(doc.items, "purchase_order");
  const receipts = sources(doc.items, "purchase_receipt");
  const from = [...orders, ...receipts];

  function check(): boolean {
    const found: FieldErrors = {
      supplier: doc.supplier ? undefined : "Choose a supplier.",
      bill_no: doc.bill_no?.trim() ? undefined : "Enter the number on the supplier's invoice.",
      bill_date: !doc.bill_date
        ? "Enter the date on the supplier's invoice."
        : doc.bill_date > doc.posting_date
          ? "The supplier's invoice date can't be after the posting date."
          : undefined,
      due_date:
        doc.due_date && doc.due_date < doc.posting_date ? "The due date can't be before the posting date." : undefined,
      items: !doc.items.some((r) => r.item_code)
        ? "Add at least one item."
        : doc.items.some((r) => r.item_code && !r.qty)
          ? "Every item needs a quantity above 0."
          : undefined,
    };
    setErrors(found);
    return Object.values(found).every((v) => !v);
  }

  // Submitting or cancelling a bill changes what its orders and receipts have billed.
  const actions = useDocumentActions({
    doctype: "Purchase Invoice",
    path: "/buying/bills",
    doc,
    dirty,
    reset,
    check,
    related: ["Purchase Order", "Purchase Receipt"],
  });

  const description = [
    doc.supplier_name,
    doc.bill_no && `bill ${doc.bill_no}`,
    doc.posting_date && formatDate(doc.posting_date, "long"),
    from.length > 0 && `for ${from.join(", ")}`,
  ]
    .filter(Boolean)
    .join(" · ");
  const total = doc.rounded_total || doc.grand_total || 0;
  const outstanding = doc.outstanding_amount ?? 0;
  const currency = doc.currency ?? "INR";

  return (
    <Page>
      <PageHeader
        title={isNew ? "New purchase bill" : doc.name}
        status={!isNew && doc.status ? <StatusPill status={doc.status} /> : undefined}
        description={description || "A supplier's invoice. TDS shows while you enter it."}
        actions={
          <Button asChild variant="secondary">
            <Link href="/buying/bills">
              <ArrowLeft /> Bills
            </Link>
          </Button>
        }
      />

      <ErrorAlert error={actions.error} title="ERPNext did not accept this" />
      {doc.docstatus === 2 && (
        <Alert tone="neutral" title="This bill is cancelled">
          Its accounting entries, TDS included, are reversed, and what it billed is open for billing again.
        </Alert>
      )}
      {!canBill && doc.docstatus === 0 && (
        <Alert tone="neutral" title="Only accounts users can change bills">
          You can read this draft; ask someone with the Accounts User role to submit it.
        </Alert>
      )}

      <PageColumns
        stickyAside
        aside={
          <>
            {doc.docstatus === 1 && (
              <Card>
                <CardHeader title="To pay" actions={doc.status ? <StatusPill status={doc.status} /> : undefined} />
                <CardBody className="space-y-2">
                  <Amount value={outstanding} currency={currency} className="block text-stat font-bold tracking-stat" />
                  <Text variant="small">
                    <Amount value={total - outstanding} currency={currency} /> paid of{" "}
                    <Amount value={total} currency={currency} />
                    {doc.due_date && ` · due ${formatDate(doc.due_date, "short")}`}
                  </Text>
                  {canBill && (
                    <div className="flex flex-wrap gap-2.5 pt-2 [&>*]:flex-1">
                      {canPay && (
                        <Button asChild>
                          <Link href={`/payments/payables?bill=${encodeURIComponent(doc.name)}`}>Pay supplier</Link>
                        </Button>
                      )}
                      <Button
                        variant="secondary"
                        onClick={() =>
                          confirm.ask({
                            title: `Cancel ${doc.name}?`,
                            description:
                              "Its accounting entries and TDS are reversed and what it billed can be billed again. A bill with payments against it can't be cancelled. This can't be undone.",
                            action: "Cancel bill",
                            tone: "danger",
                            run: actions.cancel,
                          })
                        }
                        loading={actions.cancelling}
                        disabled={actions.busy}
                      >
                        Cancel bill
                      </Button>
                    </div>
                  )}
                </CardBody>
              </Card>
            )}
            <TransactionSummary
              doc={doc}
              rows={billRows(doc)}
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
                        check() &&
                        confirm.ask({
                          title: "Submit this bill?",
                          description:
                            "Submitting posts the purchase and the TDS to the accounts and marks it billed on its order or receipt. It can't be edited afterwards, only cancelled.",
                          action: "Submit bill",
                          run: actions.submit,
                        })
                      }
                      loading={actions.submitting}
                      disabled={actions.busy}
                    >
                      Submit bill
                    </Button>
                  </>
                ) : undefined
              }
            />
            <PartyCard doc={doc} name={doc.supplier} kind="supplier" />
          </>
        }
      >
        <Card>
          <CardHeader title="Bill details" />
          <CardBody>
            <FieldGrid columns={2}>
              <FormField label="Supplier" required error={errors.supplier}>
                <LinkField
                  doctype="Supplier"
                  filters={{ disabled: 0 }}
                  value={doc.supplier}
                  valueLabel={doc.supplier_name}
                  // Rows from an order or receipt stay tied to its supplier.
                  disabled={!editable || from.length > 0}
                  onValueChange={(v) =>
                    change((d) => ({ ...d, supplier: v, supplier_name: undefined }), { party: true })
                  }
                  placeholder="Select supplier"
                />
              </FormField>
              <FormField label="Supplier invoice no." required error={errors.bill_no}>
                <Input
                  value={doc.bill_no ?? ""}
                  disabled={!editable}
                  onChange={(e) => {
                    const bill_no = e.currentTarget.value;
                    change((d) => ({ ...d, bill_no }), { recalculate: false });
                  }}
                />
              </FormField>
              <FormField label="Bill date" required error={errors.bill_date} hint="The date on the supplier's invoice.">
                <DateField
                  value={doc.bill_date ?? null}
                  max={doc.posting_date}
                  disabled={!editable}
                  onValueChange={(v) => change((d) => ({ ...d, bill_date: v }), { recalculate: false })}
                />
              </FormField>
              <FormField label="Posting date" required hint="When it enters the books.">
                <DateField
                  value={doc.posting_date}
                  disabled={!editable}
                  // Without set_posting_time ERPNext dates the bill at the moment of saving.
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
              <FormField label="Due date" error={errors.due_date} hint="When the supplier should be paid.">
                <DateField
                  value={doc.due_date ?? null}
                  min={doc.posting_date}
                  disabled={!editable}
                  onValueChange={(v) => change((d) => ({ ...d, due_date: v }), { recalculate: false })}
                />
              </FormField>
            </FieldGrid>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Items"
            description={
              errors.items
                ? undefined
                : "Prices come from the order or the buying price list; match them to the supplier's invoice."
            }
          />
          <CardBody className="space-y-3">
            {errors.items && <Alert tone="danger" title={errors.items} />}
            <TransactionItems
              doc={doc}
              readOnly={!editable}
              itemFilters={PURCHASE_ITEMS}
              onRowsChange={(items) => change((d) => ({ ...d, items }))}
            />
          </CardBody>
        </Card>

        <TdsCard doc={doc} preparing={preparing} />
      </PageColumns>

      {confirm.dialog}
    </Page>
  );
}

/** The TDS section, rate and base India Compliance applied, or why there is none. */
function TdsCard({ doc, preparing }: { doc: PurchaseInvoiceDoc; preparing: boolean }) {
  const entries = (doc.tax_withholding_entries ?? []).filter((e) => (e.withholding_amount ?? 0) > 0);
  const categories = [
    ...new Set(
      doc.items.map((r) => r.tax_withholding_category).filter((v): v is string => typeof v === "string" && !!v),
    ),
  ];
  const currency = doc.currency ?? "INR";
  return (
    <Card>
      <CardHeader
        title="TDS"
        description={
          preparing ? "Recalculating…" : "Deducted from what is paid to the supplier, paid to the government later"
        }
      />
      <CardBody>
        {entries.length > 0 ? (
          <DataTable
            label="TDS"
            rows={entries}
            getRowId={(e) => e.tax_withholding_category ?? ""}
            columns={[
              { key: "section", header: "TDS section", cell: (e) => e.tax_withholding_category },
              { key: "rate", header: "TDS rate", align: "right", cell: (e) => `${e.tax_rate ?? 0}%` },
              {
                key: "base",
                header: "Tax base",
                align: "right",
                cell: (e) => <Amount value={e.taxable_amount ?? 0} currency={currency} />,
              },
              {
                key: "amount",
                header: "TDS",
                align: "right",
                cell: (e) => <Amount value={e.withholding_amount ?? 0} currency={currency} />,
              },
            ]}
          />
        ) : categories.length > 0 ? (
          <Text variant="small">
            {`${categories.join(", ")}: no TDS yet, as this year's bills from this supplier are still below the threshold.`}
          </Text>
        ) : (
          <Text variant="small">No TDS: the supplier has no TDS section.</Text>
        )}
      </CardBody>
    </Card>
  );
}
