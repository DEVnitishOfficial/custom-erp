"use client";

import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import type * as React from "react";
import { Toaster as Sonner } from "sonner";

import { Spinner } from "./spinner";

/**
 * Short messages after an action, bottom right, gone after a few seconds:
 *   toast.success("Sales Invoice SINV-26-00001 submitted")
 *   toast.error(err.message)          // Frappe's own message text
 *   toast.promise(save(), { loading: "Saving…", success: "Saved", error: (e) => e.message })
 * Errors that block the user belong in the form (FormField, step 3), not a toast.
 *
 * <Toaster> is mounted once, by <BrandProvider>.
 */
function Toaster(props: React.ComponentProps<typeof Sonner>) {
  return (
    <Sonner
      position="bottom-right"
      closeButton
      icons={{
        success: <CircleCheck className="size-4 text-success" />,
        error: <CircleAlert className="size-4 text-danger" />,
        warning: <TriangleAlert className="size-4 text-warning" />,
        info: <Info className="size-4 text-brand" />,
        loading: <Spinner className="text-subtle" />,
      }}
      style={
        {
          "--normal-bg": "var(--color-surface)",
          "--normal-text": "var(--color-ink)",
          "--normal-border": "var(--color-line-soft)",
          "--border-radius": "var(--radius-card)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "font-sans text-body shadow-overlay! gap-2.5!",
          title: "font-semibold",
          description: "text-subtle! text-small!",
          actionButton: "bg-brand! text-white! rounded-input! font-semibold!",
          cancelButton: "bg-surface-muted! text-ink! rounded-input!",
        },
      }}
      {...props}
    />
  );
}

export { toast } from "sonner";
export { Toaster };
