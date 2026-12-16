"use client";

import { ArrowLeft, ShoppingCart } from "lucide-react";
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
  LinkField,
  Page,
  PageColumns,
  PageHeader,
  StatusPill,
  Text,
  Textarea,
} from "@/components/brand";
import { formatDate } from "@/lib/format";

import { useConfirm, useDocumentActions } from "../../_transaction/document-actions";
import { PartyCard, TransactionItems, TransactionSummary } from "../../_transaction/parts";
import { type TransactionDoc, useTransactionDraft } from "../../_transaction/use-transaction-draft";

/*
 * Quotation: new, draft (editable), open (submitted) or cancelled (read-only).
 * Lumen screen 13. The pattern for every sales document form:
 * - fields change at once; ERPNext fills item details, taxes and totals after a pause
 * - the browser checks only what the user must fill (customer, items, qty)
 * - Save as draft / Save and submit; a submitted quotation can be cancelled
 * - an open quotation makes a sales order (/sales/orders/new?quotation=NAME)
 */

export type QuotationDoc = TransactionDoc & {
  doctype: "Quotation";
  quotation_to: string;
  party_name: string | null;
  customer_name?: string;
  transaction_date: string;
  valid_till?: string | null;
  order_type?: string;
  terms?: string | null;
};

type FieldErrors = { party_name?: string; items?: string };

/** Statuses from which ERPNext makes a sales order (quotation.py, make_sales_order). */
const ORDERABLE = ["Open", "Replied", "Partially Ordered"];

export function QuotationForm({ initial }: { initial: QuotationDoc }) {
  const editable = (initial.docstatus ?? 0) === 0;
  const { doc, change, reset, preparing, prepareError, dirty } = useTransactionDraft(initial, { editable });
  const [errors, setErrors] = useState<FieldErrors>({});
  const confirm = useConfirm();
  const isNew = !doc.name;

  function check(): boolean {
    const found: FieldErrors = {
      party_name: doc.party_name ? undefined : "Choose a customer.",
      items: !doc.items.some((r) => r.item_code)
        ? "Add at least one item."
        : doc.items.some((r) => r.item_code && !r.qty)
          ? "Every item needs a quantity above 0."
          : undefined,
    };
    setErrors(found);
    return !found.party_name && !found.items;
  }

  const actions = useDocumentActions({ doctype: "Quotation", path: "/sales/quotations", doc, dirty, reset, check });

  const title = isNew ? "New quotation" : doc.name;
  const description = [doc.customer_name, doc.transaction_date && formatDate(doc.transaction_date, "long")]
    .filter(Boolean)
    .join(" · ");

  return (
    <Page>
      <PageHeader
        title={title}
        status={!isNew && doc.status ? <StatusPill status={doc.status} /> : undefined}
        description={description || "A price offer to a customer. Submit it when it is sent."}
        actions={
          <Button asChild variant="secondary">
            <Link href="/sales/quotations">
              <ArrowLeft /> Quotations
            </Link>
          </Button>
        }
      />

      <ErrorAlert error={actions.error} title="ERPNext did not accept this" />
      {doc.docstatus === 2 && (
        <Alert tone="neutral" title="This quotation is cancelled">
          It can no longer be changed or ordered.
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
                        check() &&
                        confirm.ask({
                          title: "Submit this quotation?",
                          description:
                            "After submitting, the quotation can't be edited. It can still be cancelled, and orders can be made from it.",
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
                  <>
                    <Button
                      variant="secondary"
                      onClick={() =>
                        confirm.ask({
                          title: `Cancel ${doc.name}?`,
                          description:
                            "A cancelled quotation stays in the records but can't be ordered. This can't be undone.",
                          action: "Cancel quotation",
                          tone: "danger",
                          run: actions.cancel,
                        })
                      }
                      loading={actions.cancelling}
                      disabled={actions.busy}
                    >
                      Cancel quotation
                    </Button>
                    {ORDERABLE.includes(doc.status ?? "") && (
                      <Button asChild>
                        <Link href={`/sales/orders/new?quotation=${encodeURIComponent(doc.name)}`}>
                          <ShoppingCart /> Make sales order
                        </Link>
                      </Button>
                    )}
                  </>
                ) : undefined
              }
            />
            <PartyCard doc={doc} name={doc.party_name} />
          </>
        }
      >
        <Card>
          <CardHeader title="Details" />
          <CardBody>
            <FieldGrid columns={3}>
              <FormField label="Customer" required error={errors.party_name}>
                <LinkField
                  doctype="Customer"
                  filters={{ disabled: 0 }}
                  value={doc.party_name}
                  valueLabel={doc.customer_name}
                  disabled={!editable}
                  onValueChange={(v) =>
                    change(
                      (d) => ({
                        ...d,
                        party_name: v,
                        customer_name: undefined,
                      }),
                      { party: true },
                    )
                  }
                  placeholder="Select customer"
                />
              </FormField>
              <FormField label="Quotation date" required>
                <DateField
                  value={doc.transaction_date}
                  disabled={!editable}
                  onValueChange={(v) => v && change((d) => ({ ...d, transaction_date: v }))}
                />
              </FormField>
              <FormField label="Valid till" hint="Optional.">
                <DateField
                  value={doc.valid_till ?? null}
                  min={doc.transaction_date}
                  disabled={!editable}
                  onValueChange={(v) =>
                    change((d) => ({ ...d, valid_till: v }), {
                      recalculate: false,
                    })
                  }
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
            <FormField label="Terms" hint="Printed on the quotation.">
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
