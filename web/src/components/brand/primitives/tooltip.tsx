"use client";

import { Tooltip as TooltipPrimitive } from "radix-ui";
import type * as React from "react";

import { cn } from "@/lib/cn";

import { layer } from "../tokens/interaction";

/**
 * A short hint on hover or keyboard focus. Every icon-only button gets one.
 * Never put essential information only in a tooltip: touch screens can't hover.
 *
 *   <Tooltip content="Download PDF">
 *     <Button variant="ghost" size="icon-sm" aria-label="Download PDF"><Download /></Button>
 *   </Tooltip>
 *
 * Needs <BrandProvider> (in the root layout) for the shared delay.
 */
function Tooltip({
  content,
  children,
  side = "top",
  ...props
}: Omit<React.ComponentProps<typeof TooltipPrimitive.Root>, "children"> & {
  content: React.ReactNode;
  children: React.ReactElement;
  side?: React.ComponentProps<typeof TooltipPrimitive.Content>["side"];
}) {
  return (
    <TooltipPrimitive.Root {...props}>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          side={side}
          sideOffset={6}
          className={cn(
            "max-w-64 origin-(--radix-tooltip-content-transform-origin) rounded-input bg-ink-strong px-2.5 py-1.5 text-small text-white shadow-overlay",
            "data-[state=delayed-open]:animate-pop-in data-[state=instant-open]:animate-pop-in data-[state=closed]:animate-pop-out",
            layer.tooltip,
          )}
        >
          {content}
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}

export { Tooltip };
