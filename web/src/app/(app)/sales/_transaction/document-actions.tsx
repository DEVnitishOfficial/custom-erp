"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  DialogFooter,
  DialogHeader,
  toast,
} from "@/components/brand";
import { type ChangeOptions, useCancelDoc, useSaveDoc, useSubmitDoc } from "@/lib/queries";

import { toServer, type TransactionDoc } from "./use-transaction-draft";

/*
 * Save as draft, Save and submit, Cancel: the same in every sales document form.
 *
 *   const actions = useDocumentActions({ doctype: "Sales Order", path: "/sales/orders", doc, dirty, reset, check });
 *   <Button onClick={actions.save}>Save as draft</Button>
 *   <ErrorAlert error={actions.error} />
 */

type Options<D extends TransactionDoc> = {
  doctype: string;
  /** The list page; a new document moves to `${path}/NAME` after its first save. */
  path: string;
  doc: D;
  dirty: boolean;
  /** From useTransactionDraft: start again from what ERPNext saved. */
  reset: (saved: D) => void;
  /** The browser's own checks (customer, items); false stops the action. */
  check: () => boolean;
} & ChangeOptions;

export function useDocumentActions<D extends TransactionDoc>({
  doctype,
  path,
  doc,
  dirty,
  reset,
  check,
  related,
}: Options<D>) {
  const router = useRouter();
  const saveDoc = useSaveDoc<D>(doctype, { related });
  const submitDoc = useSubmitDoc<D>(doctype, { related });
  const cancelDoc = useCancelDoc<D>(doctype, { related });
  const isNew = !doc.name;

  function done(saved: D, message: string) {
    reset(saved);
    toast.success(message);
    if (isNew) router.replace(`${path}/${encodeURIComponent(saved.name)}`);
  }

  function save() {
    if (!check()) return;
    submitDoc.reset();
    saveDoc.mutate(toServer(doc), { onSuccess: (saved) => done(saved, `${saved.name} saved as draft`) });
  }

  /** Saves first when there are changes (or it was never saved), then submits what ERPNext saved. */
  function submit() {
    if (!check()) return;
    const run = (saved: D) => submitDoc.mutate(saved, { onSuccess: (sent) => done(sent, `${sent.name} submitted`) });
    if (isNew || dirty) saveDoc.mutate(toServer(doc), { onSuccess: run });
    else run(toServer(doc));
  }

  function cancel() {
    cancelDoc.mutate(doc.name, { onSuccess: (gone) => done(gone, `${gone.name} cancelled`) });
  }

  return {
    save,
    submit,
    cancel,
    saving: saveDoc.isPending && !submitDoc.isPending,
    submitting: submitDoc.isPending,
    cancelling: cancelDoc.isPending,
    busy: saveDoc.isPending || submitDoc.isPending || cancelDoc.isPending,
    error: saveDoc.error ?? submitDoc.error ?? cancelDoc.error,
  };
}

/* ── Confirm ────────────────────────────────────────────────────────────── */

export type Confirmation = {
  title: string;
  description: string;
  /** The button that goes ahead, e.g. "Submit", "Cancel order". */
  action: string;
  tone?: "primary" | "danger";
  run: () => void;
};

/** One confirm dialog per form; `ask(...)` opens it. */
export function useConfirm() {
  const [pending, setPending] = useState<Confirmation | null>(null);
  const dialog = (
    <AlertDialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
      <AlertDialogContent>
        <DialogHeader>
          <AlertDialogTitle>{pending?.title}</AlertDialogTitle>
          <AlertDialogDescription>{pending?.description}</AlertDialogDescription>
        </DialogHeader>
        <DialogFooter>
          <AlertDialogCancel>Go back</AlertDialogCancel>
          <AlertDialogAction
            tone={pending?.tone ?? "primary"}
            onClick={() => {
              const run = pending?.run;
              setPending(null);
              run?.();
            }}
          >
            {pending?.action}
          </AlertDialogAction>
        </DialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
  return { ask: setPending, dialog };
}
