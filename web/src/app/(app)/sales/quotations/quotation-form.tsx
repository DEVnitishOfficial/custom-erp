"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  Alert,
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  Button,
  Card,
  CardBody,
  CardHeader,
  DateField,
  DialogFooter,
  DialogHeader,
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
  toast,
} from "@/components/brand";
import { formatDate } from "@/lib/format";
import { useCancelDoc, useSaveDoc, useSubmitDoc } from "@/lib/queries";

import { PartyCard, TransactionItems, TransactionSummary } from "../_transaction/parts";
import { toServer, type TransactionDoc, useTransactionDraft } from "../_transaction/use-transaction-draft";

/*
 * Quotation: new, draft (editable), open (submitted) or cancelled (read-only).
 * Lumen screen 13. The pattern for every sales document form:
 * - fields change at once; ERPNext fills item details, taxes and totals after a pause
 * - the browser checks only what the user must fill (customer, items, qty)
 * - Save as draft / Save and submit; a submitted quotation can be cancelled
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

export function QuotationForm({ initial }: { initial: QuotationDoc }) {
  const router = useRouter();
  const editable = (initial.docstatus ?? 0) === 0;
  const { doc, change, reset, preparing, prepareError, dirty } = useTransactionDraft(initial, { editable });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [confirm, setConfirm] = useState<"submit" | "cancel" | null>(null);

  const save = useSaveDoc<QuotationDoc>("Quotation");
  const submit = useSubmitDoc<QuotationDoc>("Quotation");
  const cancel = useCancelDoc<QuotationDoc>("Quotation");
  const busy = save.isPending || submit.isPending || cancel.isPending;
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

  function afterSave(saved: QuotationDoc, message: string) {
    reset(saved);
    toast.success(message);
    if (isNew) router.replace(`/sales/quotations/${encodeURIComponent(saved.name)}`);
  }

  function handleSave() {
    if (!check()) return;
    submit.reset();
    save.mutate(toServer(doc), {
      onSuccess: (saved) => afterSave(saved, `${saved.name} saved as draft`),
    });
  }

  function handleSubmit() {
    setConfirm(null);
    if (!check()) return;
    const doSubmit = (saved: QuotationDoc) =>
      submit.mutate(saved, {
        onSuccess: (done) => afterSave(done, `${done.name} submitted`),
      });
    // Save first when there are changes (or it was never saved), then submit what ERPNext saved.
    if (isNew || dirty) save.mutate(toServer(doc), { onSuccess: doSubmit });
    else doSubmit(toServer(doc));
  }

  function handleCancel() {
    setConfirm(null);
    cancel.mutate(doc.name, {
      onSuccess: (done) => afterSave(done, `${done.name} cancelled`),
    });
  }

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

      <ErrorAlert error={save.error ?? submit.error ?? cancel.error} title="ERPNext did not accept this" />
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
                    <Button
                      variant="secondary"
                      onClick={handleSave}
                      loading={save.isPending && !submit.isPending}
                      disabled={busy}
                    >
                      Save as draft
                    </Button>
                    <Button onClick={() => check() && setConfirm("submit")} loading={submit.isPending} disabled={busy}>
                      Save and submit
                    </Button>
                  </>
                ) : doc.docstatus === 1 ? (
                  <Button
                    variant="secondary"
                    onClick={() => setConfirm("cancel")}
                    loading={cancel.isPending}
                    disabled={busy}
                  >
                    Cancel quotation
                  </Button>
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

      <AlertDialog open={confirm !== null} onOpenChange={(open) => !open && setConfirm(null)}>
        <AlertDialogContent>
          <DialogHeader>
            <AlertDialogTitle>
              {confirm === "cancel" ? `Cancel ${doc.name}?` : "Submit this quotation?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirm === "cancel"
                ? "A cancelled quotation stays in the records but can't be ordered. This can't be undone."
                : "After submitting, the quotation can't be edited. It can still be cancelled, and orders can be made from it."}
            </AlertDialogDescription>
          </DialogHeader>
          <DialogFooter>
            <AlertDialogCancel>Go back</AlertDialogCancel>
            <AlertDialogAction
              tone={confirm === "cancel" ? "danger" : "primary"}
              onClick={confirm === "cancel" ? handleCancel : handleSubmit}
            >
              {confirm === "cancel" ? "Cancel quotation" : "Submit"}
            </AlertDialogAction>
          </DialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Page>
  );
}
