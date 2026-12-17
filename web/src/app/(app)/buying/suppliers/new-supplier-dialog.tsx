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
 * Add a supplier: the quick form, like Add customer. PAN and the TDS category decide
 * the TDS ERPNext deducts on their bills; the GSTIN decides in-state (CGST + SGST)
 * or out-of-state (IGST) input tax. India Compliance validates them on save.
 */

type SupplierDoc = DocBase & {
  supplier_name: string;
  supplier_type: string;
  supplier_group?: string;
  gstin?: string;
  gst_category: string;
  pan?: string;
  tax_withholding_category?: string;
};

const SUPPLIER_TYPES = ["Company", "Individual", "Partnership"];
const PAN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

type Form = {
  supplier_name: string;
  supplier_type: string;
  supplier_group: string | null;
  gstin: string;
  pan: string;
  tax_withholding_category: string | null;
};

const EMPTY: Form = {
  supplier_name: "",
  supplier_type: "Company",
  supplier_group: null,
  gstin: "",
  pan: "",
  tax_withholding_category: null,
};

export function NewSupplierDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [form, setForm] = useState<Form>(EMPTY);
  const [gstinCheck, setGstinCheck] = useState<GstinCheck | null>(null);
  const [errors, setErrors] = useState<{ supplier_name?: string; gstin?: string; pan?: string }>({});
  const save = useSaveDoc<SupplierDoc>("Supplier");

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));
  // A GSTIN holds the PAN (characters 3 to 12).
  const gstinPan = gstinCheck?.valid ? gstinCheck.gstin.slice(2, 12) : "";
  const pan = (form.pan.trim() || gstinPan).toUpperCase();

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
      supplier_name: form.supplier_name.trim() ? undefined : "Enter the supplier's name.",
      gstin: gstinCheck && !gstinCheck.valid ? gstinCheck.reason : undefined,
      pan: pan && !PAN.test(pan) ? "A PAN has 10 characters, like AAFCA4321P." : undefined,
    };
    setErrors(found);
    if (found.supplier_name || found.gstin || found.pan) return;

    save.mutate(
      {
        supplier_name: form.supplier_name.trim(),
        supplier_type: form.supplier_type,
        supplier_group: form.supplier_group ?? undefined,
        gstin: gstinCheck?.valid ? gstinCheck.gstin : undefined,
        gst_category: gstinCheck?.valid ? gstinCheck.category : "Unregistered",
        pan: pan || undefined,
        tax_withholding_category: form.tax_withholding_category ?? undefined,
      },
      {
        onSuccess: (saved) => {
          toast.success(`Supplier ${saved.name} added`);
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
            <DialogTitle>Add supplier</DialogTitle>
            <DialogDescription>Addresses, contacts and bank details can be added later.</DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-4">
            <ErrorAlert error={save.error} title="Could not add the supplier" />
            <FormField label="Supplier name" required error={errors.supplier_name}>
              <Input
                autoFocus
                value={form.supplier_name}
                onChange={(e) => set("supplier_name", e.currentTarget.value)}
              />
            </FormField>
            <FieldGrid>
              <FormField label="Type">
                <Select value={form.supplier_type} onValueChange={(v) => set("supplier_type", v)}>
                  <SelectTrigger aria-label="Type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SUPPLIER_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
              <FormField label="Supplier group">
                <LinkField
                  doctype="Supplier Group"
                  filters={{ is_group: 0 }}
                  value={form.supplier_group}
                  onValueChange={(v) => set("supplier_group", v)}
                />
              </FormField>
              <FormField
                label="GSTIN"
                error={errors.gstin}
                hint={
                  gstinCheck?.valid
                    ? `${gstinCheck.category}${gstinCheck.stateName ? ` · ${gstinCheck.stateName}` : ""}`
                    : "Leave empty if unregistered."
                }
              >
                <GstinField value={form.gstin} onValueChange={(v) => set("gstin", v)} onCheck={setGstinCheck} />
              </FormField>
              <FormField label="PAN" error={errors.pan} hint={gstinPan ? "Taken from the GSTIN." : "Needed for TDS."}>
                <Input
                  value={form.pan || gstinPan}
                  onChange={(e) => set("pan", e.currentTarget.value.toUpperCase())}
                  maxLength={10}
                />
              </FormField>
            </FieldGrid>
            <FormField label="TDS category" hint="The section ERPNext deducts TDS under on their bills. Empty: no TDS.">
              <LinkField
                doctype="Tax Withholding Category"
                value={form.tax_withholding_category}
                onValueChange={(v) => set("tax_withholding_category", v)}
                placeholder="No TDS"
              />
            </FormField>
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="secondary">
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" loading={save.isPending}>
              Add supplier
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
