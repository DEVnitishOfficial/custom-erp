"use client";

import { Tabs as TabsPrimitive } from "radix-ui";
import type * as React from "react";

import { cn } from "@/lib/cn";

import { focusRing, motion } from "../tokens/interaction";

/**
 * Lumen tabs: text with a rose underline on the active one, and an optional
 * count. Used for the status tabs on list pages (All · Unpaid · Overdue · Paid)
 * and for sections of a document.
 *
 *   <Tabs value={tab} onValueChange={setTab}>
 *     <TabsList>
 *       <TabsTrigger value="all" count={8}>All</TabsTrigger>
 *       <TabsTrigger value="unpaid" count={3}>Unpaid</TabsTrigger>
 *     </TabsList>
 *     <TabsContent value="all">...</TabsContent>
 *   </Tabs>
 */
const Tabs = TabsPrimitive.Root;

function TabsList({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn("flex items-end gap-6 overflow-x-auto border-b border-line-soft", className)}
      {...props}
    />
  );
}

function TabsTrigger({
  className,
  count,
  children,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger> & { count?: number }) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "group -mb-px inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap border-b-2 border-transparent text-body font-semibold text-subtle",
        "hover:text-ink data-[state=active]:border-brand data-[state=active]:text-ink",
        "disabled:pointer-events-none disabled:opacity-50",
        focusRing.default,
        motion.fast,
        className,
      )}
      {...props}
    >
      {children}
      {count != null && (
        <span className="rounded-pill bg-surface-muted px-1.5 text-caption font-bold text-ink-soft group-data-[state=active]:bg-brand-tint group-data-[state=active]:text-brand-darker">
          {count}
        </span>
      )}
    </TabsPrimitive.Trigger>
  );
}

function TabsContent({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content data-slot="tabs-content" className={cn("pt-4 outline-none", className)} {...props} />
  );
}

export { Tabs, TabsContent, TabsList, TabsTrigger };
