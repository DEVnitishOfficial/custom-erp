"use client";

import { type FormEvent, useState } from "react";

import {
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  ErrorAlert,
  FieldGrid,
  FormField,
  GstinField,
  Input,
  LinkField,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  toast,
} from "@/components/brand";
import type { DocBase } from "@/lib/frappe-docs";
import type { GstinCheck } from "@/lib/gstin";
import { useSaveDoc } from "@/lib/queries";

/*
 * Add a customer: the quick form. The full customer page (addresses,
 * contacts, credit limits) comes later; ERPNext fills the rest with defaults.
 *
 * Checks in the browser only what the user can fix here (a name, a valid
 * GSTIN). Everything else is validated by ERPNext and India Compliance on
 * save, and their message is shown above the fields.
 */

/** The Customer fields this form sends. */
type CustomerDoc = DocBase & {
  customer_name: string;
  customer_type: string;
  customer_group?: string;
  territory?: string;
  gstin?: string;
  gst_category: string;
};

const CUSTOMER_TYPES = ["Company", "Individual", "Partnership"];

type Form = {
  customer_name: string;
  customer_type: string;
  gstin: string;
  customer_group: string | null;
  territory: string | null;
};

const EMPTY: Form = { customer_name: "", customer_type: "Company", gstin: "", customer_group: null, territory: null };

export function NewCustomerDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [form, setForm] = useState<Form>(EMPTY);
  const [gstinCheck, setGstinCheck] = useState<GstinCheck | null>(null);
  const [errors, setErrors] = useState<{ customer_name?: string; gstin?: string }>({});
  const save = useSaveDoc<CustomerDoc>("Customer");

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));

  function close(next: boolean) {
    onOpenChange(next);
    if (!next) {
      setForm(EMPTY);
      setGstinCheck(null);
      setErrors({});
      save.reset();
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const found = {
      customer_name: form.customer_name.trim() ? undefined : "Enter the customer's name.",
      gstin: gstinCheck && !gstinCheck.valid ? gstinCheck.reason : undefined,
    };
    setErrors(found);
    if (found.customer_name || found.gstin) return;

    save.mutate(
      {
        customer_name: form.customer_name.trim(),
        customer_type: form.customer_type,
        customer_group: form.customer_group ?? undefined,
        territory: form.territory ?? undefined,
        // India Compliance needs the category to match the GSTIN.
        gstin: gstinCheck?.valid ? gstinCheck.gstin : undefined,
        gst_category: gstinCheck?.valid ? gstinCheck.category : "Unregistered",
      },
      {
        onSuccess: (saved) => {
          toast.success(`Customer ${saved.name} added`);
          close(false);
        },
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent>
        <form noValidate onSubmit={handleSubmit} className="contents">
          <DialogHeader>
            <DialogTitle>Add customer</DialogTitle>
            <DialogDescription>Addresses and contacts can be added later.</DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-4">
            <ErrorAlert error={save.error} title="Could not add the customer" />
            <FormField label="Customer name" required error={errors.customer_name}>
              <Input
                autoFocus
                value={form.customer_name}
                onChange={(e) => set("customer_name", e.currentTarget.value)}
              />
            </FormField>
            <FieldGrid>
              <FormField label="Type">
                <Select value={form.customer_type} onValueChange={(v) => set("customer_type", v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CUSTOMER_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
              <FormField
                label="GSTIN"
                error={errors.gstin}
                hint={gstinCheck?.valid ? `${gstinCheck.category}${gstinCheck.stateName ? ` · ${gstinCheck.stateName}` : ""}` : "Leave empty if unregistered."}
              >
                <GstinField value={form.gstin} onValueChange={(v) => set("gstin", v)} onCheck={setGstinCheck} />
              </FormField>
              <FormField label="Customer group">
                <LinkField
                  doctype="Customer Group"
                  filters={{ is_group: 0 }}
                  value={form.customer_group}
                  onValueChange={(v) => set("customer_group", v)}
                />
              </FormField>
              <FormField label="Territory">
                <LinkField
                  doctype="Territory"
                  filters={{ is_group: 0 }}
                  value={form.territory}
                  onValueChange={(v) => set("territory", v)}
                />
              </FormField>
            </FieldGrid>
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="secondary">
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" loading={save.isPending}>
              Add customer
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
