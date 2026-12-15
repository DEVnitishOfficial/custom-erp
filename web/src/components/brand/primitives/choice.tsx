"use client";

import { Check, Minus } from "lucide-react";
import { Checkbox as CheckboxPrimitive, RadioGroup as RadioPrimitive, Switch as SwitchPrimitive } from "radix-ui";
import type * as React from "react";

import { cn } from "@/lib/cn";

import { focusRing, motion } from "../tokens/interaction";

const boxBase = cn(
  "peer shrink-0 cursor-pointer border border-line bg-surface shadow-control",
  "hover:border-lilac-400 disabled:cursor-not-allowed disabled:opacity-50",
  "aria-invalid:border-danger",
  focusRing.default,
  motion.fast,
);

/**
 * A tick box. `checked="indeterminate"` shows a dash, used by a table's
 * "select all" when only some rows are selected.
 */
function Checkbox({ className, ...props }: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        boxBase,
        "size-4 rounded-check",
        "data-[state=checked]:border-brand data-[state=checked]:bg-brand data-[state=indeterminate]:border-brand data-[state=indeterminate]:bg-brand",
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator className="group flex items-center justify-center text-white">
        <Check className="size-3 group-data-[state=indeterminate]:hidden" strokeWidth={3} />
        <Minus className="hidden size-3 group-data-[state=indeterminate]:block" strokeWidth={3} />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

/** One choice out of a few, all visible: e.g. "Payment type: Receive / Pay". */
function RadioGroup({ className, ...props }: React.ComponentProps<typeof RadioPrimitive.Root>) {
  return <RadioPrimitive.Root data-slot="radio-group" className={cn("grid gap-2.5", className)} {...props} />;
}

function RadioGroupItem({ className, ...props }: React.ComponentProps<typeof RadioPrimitive.Item>) {
  return (
    <RadioPrimitive.Item
      data-slot="radio-group-item"
      className={cn(boxBase, "size-4 rounded-full data-[state=checked]:border-brand", className)}
      {...props}
    >
      <RadioPrimitive.Indicator className="flex items-center justify-center">
        <span className="size-2 rounded-full bg-brand" />
      </RadioPrimitive.Indicator>
    </RadioPrimitive.Item>
  );
}

/** On/off for a setting that applies at once: e.g. "Send invoice on WhatsApp". */
function Switch({ className, ...props }: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-pill border border-transparent bg-line p-0.5",
        "data-[state=checked]:bg-brand disabled:cursor-not-allowed disabled:opacity-50",
        focusRing.default,
        motion.fast,
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        className={cn(
          "block size-4 rounded-full bg-white shadow-control",
          "translate-x-0 data-[state=checked]:translate-x-4",
          motion.base,
        )}
      />
    </SwitchPrimitive.Root>
  );
}

export { Checkbox, RadioGroup, RadioGroupItem, Switch };
