"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";

import {
  Alert,
  Amount,
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  CurrencyField,
  DataTable,
  DateField,
  ErrorAlert,
  FieldGrid,
  FormField,
  Input,
  LinkField,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  StatusPill,
  Text,
  toast,
} from "@/components/brand";
import { formatCurrency, formatDate, roundTo } from "@/lib/format";
import { type DocBase, preparePayment, saveDoc, submitDoc } from "@/lib/frappe-docs";
import { docKeys, useDocList } from "@/lib/queries";

import { useSession } from "../../app-frame";
import { useConfirm } from "../../sales/_transaction/document-actions";
import type { PaymentSide } from "./sides";

/*
 * Receive a payment from a customer, or pay a supplier (Lumen screens 18 and 25):
 * the party, the amount, the mode and reference, and how the money settles their open
 * invoices. Typing an amount allocates it to the oldest due invoices first; each
 * allocation can be changed. ERPNext builds the Payment Entry (our prepare_payment),
 * then it is saved and submitted; ERPNext validates it again on save.
 */

export type PaymentEntryDoc = DocBase & {
  payment_type: "Receive" | "Pay";
  party_type: string;
  party: string;
  party_name?: string;
  posting_date: string;
  mode_of_payment?: string | null;
  paid_from: string;
  paid_to: string;
  paid_amount: number;
  received_amount: number;
  total_allocated_amount?: number;
  unallocated_amount?: number;
  reference_no?: string | null;
  reference_date?: string | null;
  status?: string;
  remarks?: string;
  references: {
    name?: string;
    reference_doctype: string;
    reference_name: string;
    due_date?: string | null;
    total_amount?: number;
    outstanding_amount?: number;
    allocated_amount: number;
  }[];
};

type OpenInvoice = DocBase & {
  posting_date: string;
  due_date: string | null;
  grand_total: number;
  rounded_total: number;
  outstanding_amount: number;
  status: string;
  currency: string;
  bill_no?: string | null;
};

type Allocations = Record<string, number>;
type Errors = { party?: string; amount?: string; reference?: string; allocations?: string };

/** The amount spread over the invoices in order (oldest due first), each up to what it still owes. */
function spread(invoices: OpenInvoice[], amount: number): Allocations {
  let left = amount;
  const result: Allocations = {};
  for (const inv of invoices) {
    const part = roundTo(Math.min(left, inv.outstanding_amount));
    if (part <= 0) break;
    result[inv.name] = part;
    left = roundTo(left - part);
  }
  return result;
}

const sum = (a: Allocations) => roundTo(Object.values(a).reduce((t, v) => t + (v || 0), 0));

export function PaymentCard({
  side,
  preset,
}: {
  side: PaymentSide;
  /** Start with this party and these invoices allocated in full (e.g. "Record payment" on an invoice). */
  preset?: { party: string; invoices: string[] } | null;
}) {
  const session = useSession();
  const client = useQueryClient();
  const confirm = useConfirm();

  const [party, setParty] = useState<string | null>(preset?.party ?? null);
  const [partyLabel, setPartyLabel] = useState<string | undefined>(undefined);
  /** What the user typed as the amount; null means "the sum of the allocations". */
  const [amount, setAmount] = useState<number | null>(null);
  /** Allocations the user changed by hand; null means "worked out" (preset or spread). */
  const [edited, setEdited] = useState<Allocations | null>(null);
  const [presetInvoices, setPresetInvoices] = useState<string[]>(preset?.invoices ?? []);
  const [mode, setMode] = useState("Wire Transfer");
  const [reference, setReference] = useState("");
  const [date, setDate] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});

  const invoices = useDocList<OpenInvoice>(
    {
      doctype: side.invoiceDoctype,
      fields: [
        "name",
        "posting_date",
        "due_date",
        "grand_total",
        "rounded_total",
        "outstanding_amount",
        "status",
        "currency",
        ...(side.invoiceDoctype === "Purchase Invoice" ? ["bill_no"] : []),
      ],
      filters: [
        [side.partyField, "=", party],
        ["docstatus", "=", 1],
        ["outstanding_amount", ">", 0],
      ],
      orderBy: "due_date asc, posting_date asc",
      pageLength: 100,
    },
    { enabled: Boolean(party), withCount: false },
  );
  const modes = useDocList<DocBase & { type: string }>(
    {
      doctype: "Mode of Payment",
      fields: ["name", "type"],
      filters: [["enabled", "=", 1]],
      orderBy: "name asc",
      pageLength: 50,
    },
    { withCount: false },
  );

  const rows = party ? invoices.rows : [];
  const presetAllocations: Allocations = Object.fromEntries(
    rows.filter((r) => presetInvoices.includes(r.name)).map((r) => [r.name, r.outstanding_amount]),
  );
  const allocations: Allocations = edited ?? (amount !== null ? spread(rows, amount) : presetAllocations);
  const allocated = sum(allocations);
  const paid = amount ?? allocated;
  const today = session?.today ?? "";
  const postingDate = date ?? today;
  const isBank = (modes.rows.find((m) => m.name === mode)?.type ?? "Bank") === "Bank";

  function choose(next: string | null) {
    setParty(next);
    setPartyLabel(undefined);
    setAmount(null);
    setEdited(null);
    setPresetInvoices([]);
    setErrors({});
    record.reset();
  }

  function check(): boolean {
    const over = rows.find((r) => (allocations[r.name] ?? 0) > r.outstanding_amount);
    const found: Errors = {
      party: party ? undefined : `Choose a ${side.words.party.toLowerCase()}.`,
      amount: paid > 0 ? undefined : "Enter the amount.",
      allocations:
        allocated <= 0
          ? `Allocate the payment to at least one ${side.words.invoice}.`
          : allocated > paid
            ? `The allocations (${formatCurrency(allocated)}) are more than the amount (${formatCurrency(paid)}).`
            : over
              ? `${over.name} owes only ${formatCurrency(over.outstanding_amount)}.`
              : undefined,
      reference: isBank && !reference.trim() ? "Bank payments need a reference (UTR or cheque number)." : undefined,
    };
    setErrors(found);
    return !Object.values(found).some(Boolean);
  }

  const record = useMutation({
    mutationFn: async () => {
      const prepared = await preparePayment<PaymentEntryDoc>({
        allocations: Object.entries(allocations)
          .filter(([, v]) => v > 0)
          .map(([name, v]) => ({ reference_doctype: side.invoiceDoctype, reference_name: name, allocated_amount: v })),
        paidAmount: paid,
        modeOfPayment: mode,
        postingDate,
      });
      const saved = await saveDoc<PaymentEntryDoc>({
        ...prepared,
        doctype: "Payment Entry",
        reference_no: reference.trim() || null,
        reference_date: reference.trim() ? postingDate : null,
      });
      return submitDoc<PaymentEntryDoc>({ ...saved, doctype: "Payment Entry" });
    },
    onSuccess: (pe) => {
      toast.success(`${pe.name}: ${formatCurrency(pe.paid_amount)} ${side.words.done}`);
      for (const doctype of ["Payment Entry", side.invoiceDoctype]) {
        void client.invalidateQueries({ queryKey: docKeys.all(doctype) });
      }
      setAmount(null);
      setEdited(null);
      setPresetInvoices([]);
      setReference("");
    },
  });

  const unallocated = roundTo(paid - allocated);

  return (
    <Card>
      <CardHeader title={side.words.title} description={`Allocate money against ${side.words.invoices}`} />
      <CardBody className="space-y-5">
        <ErrorAlert error={record.error} title="ERPNext did not accept this payment" />
        <FieldGrid columns={2}>
          <FormField label={side.words.party} required error={errors.party}>
            <LinkField
              doctype={side.partyType}
              filters={{ disabled: 0 }}
              value={party}
              valueLabel={partyLabel}
              onValueChange={choose}
              placeholder={`Select ${side.words.party.toLowerCase()}`}
            />
          </FormField>
          <FormField
            label="Amount"
            required
            error={errors.amount}
            hint={amount === null && allocated > 0 ? "The allocations below." : undefined}
          >
            <CurrencyField
              currency="INR"
              value={party ? paid || null : null}
              disabled={!party}
              min={0}
              onValueChange={(v) => {
                setAmount(v ?? 0);
                setEdited(null);
              }}
            />
          </FormField>
          <FormField label="Mode">
            <Select value={mode} onValueChange={setMode}>
              <SelectTrigger aria-label="Mode">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(modes.rows.length ? modes.rows : [{ name: mode, type: "Bank" }]).map((m) => (
                  <SelectItem key={m.name} value={m.name}>
                    {m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField
            label="Reference"
            error={errors.reference}
            hint={isBank ? "UTR or cheque number." : "Optional for cash."}
          >
            <Input value={reference} onChange={(e) => setReference(e.currentTarget.value)} />
          </FormField>
          <FormField label="Payment date">
            <DateField value={postingDate} onValueChange={(v) => setDate(v)} max={today || undefined} />
          </FormField>
        </FieldGrid>

        {errors.allocations && <Alert tone="danger" title={errors.allocations} />}

        {!party ? (
          <Text variant="small">
            Choose a {side.words.party.toLowerCase()} to see their open {side.words.invoices}.
          </Text>
        ) : !invoices.isLoading && rows.length === 0 ? (
          <Alert tone="neutral" title={`Nothing is due`}>
            This {side.words.party.toLowerCase()} has no open {side.words.invoices}.
          </Alert>
        ) : (
          <DataTable<OpenInvoice>
            label="Allocation"
            rows={rows}
            loading={invoices.isFetching}
            columns={[
              {
                key: "name",
                header: side.words.invoice === "bill" ? "Bill" : "Invoice",
                cell: (r) => (
                  <div className="min-w-0">
                    <Link
                      href={`${side.invoicePath}/${encodeURIComponent(r.name)}`}
                      className="font-semibold hover:underline"
                    >
                      {r.name}
                    </Link>
                    <Text as="div" variant="small">
                      {r.bill_no ? `${r.bill_no} · ` : ""}due {formatDate(r.due_date, "short")}
                    </Text>
                  </div>
                ),
              },
              {
                key: "total",
                header: "Total",
                align: "right",
                hideOnMobile: true,
                cell: (r) => <Amount value={r.rounded_total || r.grand_total} />,
              },
              {
                key: "outstanding_amount",
                header: "Outstanding",
                align: "right",
                cell: (r) => <Amount value={r.outstanding_amount} />,
              },
              {
                key: "allocate",
                header: "Allocate",
                align: "right",
                width: "w-40",
                cell: (r) => (
                  <CurrencyField
                    aria-label={`Allocate, ${r.name}`}
                    currency="INR"
                    min={0}
                    value={allocations[r.name] ?? null}
                    onValueChange={(v) => setEdited({ ...allocations, [r.name]: v ?? 0 })}
                  />
                ),
              },
              {
                key: "state",
                header: "Status",
                hideOnMobile: true,
                cell: (r) => {
                  const part = allocations[r.name] ?? 0;
                  if (part <= 0) return <Text variant="small">–</Text>;
                  return part >= r.outstanding_amount ? (
                    <StatusPill status="Settled" tone="success" />
                  ) : (
                    <StatusPill status="Partial" tone="warning" />
                  );
                },
              },
            ]}
          />
        )}

        {party && rows.length > 0 && (
          <Text variant="small">
            Allocated <Amount value={allocated} />
            {unallocated > 0 && (
              <>
                {" "}
                · <Amount value={unallocated} /> stays unallocated, as an advance
              </>
            )}
          </Text>
        )}
      </CardBody>
      <CardFooter className="justify-end">
        <Button
          disabled={!party || rows.length === 0 || record.isPending}
          loading={record.isPending}
          onClick={() =>
            check() &&
            confirm.ask({
              title: `Save this payment of ${formatCurrency(paid)}?`,
              description: `It is posted to the accounts at once and settles the allocated ${side.words.invoices}. To undo it, cancel the payment.`,
              action: side.words.action,
              run: () => record.mutate(),
            })
          }
        >
          {side.words.action}
        </Button>
      </CardFooter>
      {confirm.dialog}
    </Card>
  );
}
