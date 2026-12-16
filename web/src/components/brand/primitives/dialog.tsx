"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { X } from "lucide-react";
import { AlertDialog as AlertPrimitive, Dialog as DialogPrimitive } from "radix-ui";
import type * as React from "react";

import { cn } from "@/lib/cn";

import { layer } from "../tokens/interaction";
import { typography } from "../tokens/typography";
import { Button, buttonVariants } from "./button";

/*
 * Three kinds of popup, one look:
 *   Dialog       a task on top of the page: "Generate e-Way Bill", "Add address"
 *   AlertDialog  a yes/no question that must be answered: "Cancel this invoice?"
 *   Sheet        a side panel from the right: filters, a record preview
 * All of them trap keyboard focus, close on Escape and return focus to the
 * button that opened them (Radix).
 */

const overlayClasses = cn(
  "fixed inset-0 bg-ink-strong/40",
  "data-[state=open]:animate-overlay-in data-[state=closed]:animate-overlay-out",
  layer.overlay,
);

const dialogContentVariants = cva(
  [
    "fixed left-1/2 top-1/2 flex max-h-[calc(100dvh-4rem)] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col",
    "rounded-card bg-surface text-ink shadow-overlay outline-none",
    "data-[state=open]:animate-content-in data-[state=closed]:animate-content-out",
    layer.modal,
  ],
  {
    variants: {
      size: {
        sm: "max-w-sm", // confirmations
        md: "max-w-lg", // small forms
        lg: "max-w-3xl", // tables, long forms
      },
    },
    defaultVariants: { size: "md" },
  },
);

/* ── Dialog ─────────────────────────────────────────────────────────────── */

const Dialog = DialogPrimitive.Root;
const DialogTrigger = DialogPrimitive.Trigger;
const DialogClose = DialogPrimitive.Close;

function DialogContent({
  className,
  size,
  children,
  hideClose = false,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> &
  VariantProps<typeof dialogContentVariants> & { hideClose?: boolean }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className={overlayClasses} />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={cn(dialogContentVariants({ size }), className)}
        {...props}
      >
        {children}
        {!hideClose && (
          <DialogPrimitive.Close asChild>
            <Button variant="ghost" size="icon-sm" aria-label="Close" className="absolute right-4 top-4">
              <X />
            </Button>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

/** Title and description. Always give a DialogTitle: screen readers announce it. */
function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("space-y-1 px-6 pb-2 pr-14 pt-6", className)} {...props} />;
}

/** The scrolling middle part. */
function DialogBody({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("min-h-0 flex-1 overflow-y-auto px-6 py-4", className)} {...props} />;
}

/** Actions, right-aligned: secondary first, primary last. */
function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "flex flex-col-reverse gap-2 rounded-b-card border-t border-line-soft bg-surface-raised px-6 py-4 sm:flex-row sm:justify-end",
        className,
      )}
      {...props}
    />
  );
}

function DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title className={cn(typography.lead, className)} {...props} />;
}

function DialogDescription({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return <DialogPrimitive.Description className={cn(typography["body-muted"], className)} {...props} />;
}

/* ── AlertDialog ────────────────────────────────────────────────────────── */

/**
 *   <AlertDialog>
 *     <AlertDialogTrigger asChild><Button variant="danger">Cancel invoice</Button></AlertDialogTrigger>
 *     <AlertDialogContent>
 *       <DialogHeader><AlertDialogTitle>Cancel SINV-26-00001?</AlertDialogTitle>
 *         <AlertDialogDescription>Its ledger entries are reversed.</AlertDialogDescription></DialogHeader>
 *       <DialogFooter><AlertDialogCancel>Keep</AlertDialogCancel>
 *         <AlertDialogAction tone="danger" onClick={cancel}>Cancel invoice</AlertDialogAction></DialogFooter>
 *     </AlertDialogContent>
 *   </AlertDialog>
 * It can't be closed by clicking outside: the user must choose.
 */
const AlertDialog = AlertPrimitive.Root;
const AlertDialogTrigger = AlertPrimitive.Trigger;

function AlertDialogContent({
  className,
  size = "sm",
  ...props
}: React.ComponentProps<typeof AlertPrimitive.Content> & VariantProps<typeof dialogContentVariants>) {
  return (
    <AlertPrimitive.Portal>
      <AlertPrimitive.Overlay className={overlayClasses} />
      <AlertPrimitive.Content className={cn(dialogContentVariants({ size }), className)} {...props} />
    </AlertPrimitive.Portal>
  );
}

function AlertDialogTitle({ className, ...props }: React.ComponentProps<typeof AlertPrimitive.Title>) {
  return <AlertPrimitive.Title className={cn(typography.lead, className)} {...props} />;
}

function AlertDialogDescription({ className, ...props }: React.ComponentProps<typeof AlertPrimitive.Description>) {
  return <AlertPrimitive.Description className={cn(typography["body-muted"], className)} {...props} />;
}

function AlertDialogAction({
  className,
  tone = "primary",
  ...props
}: React.ComponentProps<typeof AlertPrimitive.Action> & { tone?: "primary" | "danger" }) {
  return <AlertPrimitive.Action className={cn(buttonVariants({ variant: tone }), className)} {...props} />;
}

function AlertDialogCancel({ className, ...props }: React.ComponentProps<typeof AlertPrimitive.Cancel>) {
  return <AlertPrimitive.Cancel className={cn(buttonVariants({ variant: "secondary" }), className)} {...props} />;
}

/* ── Sheet (side panel) ─────────────────────────────────────────────────── */

const Sheet = DialogPrimitive.Root;
const SheetTrigger = DialogPrimitive.Trigger;
const SheetClose = DialogPrimitive.Close;

function SheetContent({
  className,
  size = "md",
  children,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & { size?: "md" | "lg" }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className={overlayClasses} />
      <DialogPrimitive.Content
        data-slot="sheet-content"
        className={cn(
          "fixed inset-y-0 right-0 flex w-full flex-col bg-surface text-ink shadow-overlay outline-none",
          "data-[state=open]:animate-sheet-in data-[state=closed]:animate-sheet-out",
          size === "md" ? "max-w-md" : "max-w-2xl",
          layer.modal,
          className,
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close asChild>
          <Button variant="ghost" size="icon-sm" aria-label="Close" className="absolute right-4 top-4">
            <X />
          </Button>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  overlayClasses,
  Sheet,
  SheetClose,
  SheetContent,
  DialogBody as SheetBody,
  DialogDescription as SheetDescription,
  DialogFooter as SheetFooter,
  DialogHeader as SheetHeader,
  DialogTitle as SheetTitle,
  SheetTrigger,
};
