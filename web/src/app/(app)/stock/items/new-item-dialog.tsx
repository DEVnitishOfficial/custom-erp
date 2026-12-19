"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

import {
  Button,
  CurrencyField,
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
  Input,
  LinkField,
  Switch,
  Text,
  toast,
} from "@/components/brand";
import type { DocBase } from "@/lib/frappe-docs";
import { useSaveDoc } from "@/lib/queries";

import { hasAnyRole, ITEM_PRICE_ROLES, ITEM_TAX_READ_ROLES } from "../../_transaction/roles";
import { useSession } from "../../app-frame";

/*
 * Add an item: the quick form (Item Manager only, as in ERPNext). The rest of the
 * Item (reorder levels, defaults per company, barcodes) keeps ERPNext's defaults
 * and can be changed in Desk for now.
 *
 * - HSN/SAC: India Compliance checks it on save (GST Settings → validate HSN code,
 *   at least 6 digits) and, when the HSN record has taxes, copies them to the item.
 * - GST rate (Item Tax Template): only for users who may read the templates
 *   (accounts roles). Without it, the HSN code's taxes or the transaction's tax
 *   template decide the rate.
 * - Selling rate: ERPNext turns it into an Item Price on the default selling price
 *   list (Item.after_insert), with the user's permissions, so only Sales Master
 *   Managers get the field.
 */

type ItemDoc = DocBase & {
  item_code: string;
  item_name: string;
  item_group: string;
  stock_uom: string;
  is_stock_item: 0 | 1;
  gst_hsn_code?: string;
  standard_rate?: number;
  taxes?: { item_tax_template: string }[];
};

type Form = {
  item_code: string;
  item_name: string;
  item_group: string | null;
  stock_uom: string | null;
  is_stock_item: boolean;
  gst_hsn_code: string | null;
  item_tax_template: string | null;
  standard_rate: number | null;
};

const EMPTY: Form = {
  item_code: "",
  item_name: "",
  item_group: null,
  stock_uom: "Nos",
  is_stock_item: true,
  gst_hsn_code: null,
  item_tax_template: null,
  standard_rate: null,
};

type Errors = Partial<Record<"item_code" | "item_name" | "item_group" | "stock_uom", string>>;

export function NewItemDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const session = useSession();
  const canPickTax = hasAnyRole(session, ITEM_TAX_READ_ROLES);
  const canPrice = hasAnyRole(session, ITEM_PRICE_ROLES);

  const [form, setForm] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const save = useSaveDoc<ItemDoc>("Item");

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));

  function close(next: boolean) {
    onOpenChange(next);
    if (!next) {
      setForm(EMPTY);
      setErrors({});
      save.reset();
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const found: Errors = {
      item_code: form.item_code.trim() ? undefined : "Enter a code for the item.",
      item_name: form.item_name.trim() ? undefined : "Enter the item's name.",
      item_group: form.item_group ? undefined : "Pick an item group.",
      stock_uom: form.stock_uom ? undefined : "Pick a unit.",
    };
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;

    save.mutate(
      {
        item_code: form.item_code.trim(),
        item_name: form.item_name.trim(),
        item_group: form.item_group!,
        stock_uom: form.stock_uom!,
        is_stock_item: form.is_stock_item ? 1 : 0,
        gst_hsn_code: form.gst_hsn_code ?? undefined,
        taxes: canPickTax && form.item_tax_template ? [{ item_tax_template: form.item_tax_template }] : undefined,
        standard_rate: canPrice && form.standard_rate ? form.standard_rate : undefined,
      },
      {
        onSuccess: (saved) => {
          toast.success(`Item ${saved.name} added`);
          close(false);
          router.push(`/stock/items/${encodeURIComponent(saved.name)}`);
        },
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent>
        <form noValidate onSubmit={handleSubmit} className="contents">
          <DialogHeader>
            <DialogTitle>Add item</DialogTitle>
            <DialogDescription>A product you keep in stock, or a service you sell or buy.</DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-4">
            <ErrorAlert error={save.error} title="Could not add the item" />
            <FieldGrid>
              <FormField label="Item code" required error={errors.item_code} hint="Can't be changed later.">
                <Input autoFocus value={form.item_code} onChange={(e) => set("item_code", e.currentTarget.value)} />
              </FormField>
              <FormField label="Item name" required error={errors.item_name}>
                <Input value={form.item_name} onChange={(e) => set("item_name", e.currentTarget.value)} />
              </FormField>
              <FormField label="Item group" required error={errors.item_group}>
                <LinkField
                  doctype="Item Group"
                  filters={{ is_group: 0 }}
                  value={form.item_group}
                  onValueChange={(v) => set("item_group", v)}
                />
              </FormField>
              <FormField label="Unit" required error={errors.stock_uom}>
                <LinkField doctype="UOM" value={form.stock_uom} onValueChange={(v) => set("stock_uom", v)} />
              </FormField>
              <FormField label="HSN/SAC" hint="HSN for goods, SAC for services.">
                <LinkField
                  doctype="GST HSN Code"
                  value={form.gst_hsn_code}
                  onValueChange={(v) => set("gst_hsn_code", v)}
                  searchPlaceholder="Code or description"
                />
              </FormField>
              {canPickTax && (
                <FormField label="GST rate" hint="Leave empty to use the HSN code's rate.">
                  <LinkField
                    doctype="Item Tax Template"
                    filters={{ company: session?.company, disabled: 0 }}
                    value={form.item_tax_template}
                    onValueChange={(v) => set("item_tax_template", v)}
                  />
                </FormField>
              )}
              {canPrice && (
                <FormField label="Selling rate" hint="Saved on the standard selling price list.">
                  <CurrencyField
                    value={form.standard_rate}
                    onValueChange={(v) => set("standard_rate", v)}
                    min={0}
                    currency={session?.currency ?? undefined}
                  />
                </FormField>
              )}
            </FieldGrid>
            <label className="flex items-center justify-between gap-4">
              <span>
                <Text as="span" variant="body-strong">
                  Keep stock of this item
                </Text>
                <Text as="span" variant="small" className="block">
                  Turn off for services and anything you don&apos;t count in a warehouse.
                </Text>
              </span>
              <Switch checked={form.is_stock_item} onCheckedChange={(v) => set("is_stock_item", v)} />
            </label>
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="secondary">
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" loading={save.isPending}>
              Add item
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
