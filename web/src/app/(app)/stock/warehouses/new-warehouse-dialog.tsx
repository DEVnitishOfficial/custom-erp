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
  FormField,
  Input,
  LinkField,
  toast,
} from "@/components/brand";
import type { DocBase } from "@/lib/frappe-docs";
import { useDocList, useSaveDoc } from "@/lib/queries";

import { useSession } from "../../app-frame";

/*
 * Add a warehouse (Item Manager only, as in ERPNext). ERPNext adds the company's
 * abbreviation to the name ("Pune depot" → "Pune depot - TD") and gives it the
 * company's stock account.
 */

type WarehouseDoc = DocBase & {
  warehouse_name: string;
  company: string;
  parent_warehouse?: string;
};

export function NewWarehouseDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const session = useSession();
  const [name, setName] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const save = useSaveDoc<WarehouseDoc>("Warehouse");

  // ERPNext leaves a warehouse without a parent at the top of the tree, outside the
  // company's group, so the company's top group ("All Warehouses - TD") is the default.
  const top = useDocList<{ name: string }>(
    {
      doctype: "Warehouse",
      filters: [
        ["is_group", "=", 1],
        ["company", "=", session?.company ?? ""],
      ],
      orderBy: "lft asc",
      pageLength: 1,
    },
    { enabled: open && Boolean(session), withCount: false },
  );
  const parent = picked ?? top.rows[0]?.name ?? null;

  function close(next: boolean) {
    onOpenChange(next);
    if (!next) {
      setName("");
      setPicked(null);
      setError(undefined);
      save.reset();
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Enter the warehouse's name.");
      return;
    }
    setError(undefined);
    save.mutate(
      { warehouse_name: name.trim(), company: session?.company ?? "", parent_warehouse: parent ?? undefined },
      {
        onSuccess: (saved) => {
          toast.success(`Warehouse ${saved.name} added`);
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
            <DialogTitle>Add warehouse</DialogTitle>
            <DialogDescription>A place where {session?.company ?? "the company"} keeps stock.</DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-4">
            <ErrorAlert error={save.error} title="Could not add the warehouse" />
            <FormField label="Warehouse name" required error={error}>
              <Input autoFocus value={name} onChange={(e) => setName(e.currentTarget.value)} />
            </FormField>
            <FormField label="Under" hint="The warehouse group it belongs to.">
              <LinkField
                doctype="Warehouse"
                filters={{ is_group: 1, company: session?.company }}
                value={parent}
                onValueChange={setPicked}
                clearable={false}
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
              Add warehouse
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
