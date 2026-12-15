"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import type * as React from "react";
import { DayPicker } from "react-day-picker";

import { cn } from "@/lib/cn";

import { buttonVariants } from "./button";

/**
 * A month calendar (react-day-picker) in the Lumen look. Weeks start on
 * Monday, as on Indian calendars. Used inside DateField; use it directly only
 * for a calendar that is always visible.
 */
function Calendar({ className, classNames, showOutsideDays = true, ...props }: React.ComponentProps<typeof DayPicker>) {
  const dayButton = cn(
    buttonVariants({ variant: "ghost", size: "icon-sm" }),
    "font-normal text-ink aria-selected:opacity-100",
  );

  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      weekStartsOn={1}
      className={cn("relative w-fit p-3", className)}
      classNames={{
        months: "flex flex-col gap-4 sm:flex-row",
        month: "space-y-3",
        month_caption: "flex h-7.5 items-center justify-center",
        caption_label: "text-body font-semibold text-ink",
        nav: "absolute inset-x-3 top-3 flex items-center justify-between",
        button_previous: buttonVariants({ variant: "ghost", size: "icon-sm" }),
        button_next: buttonVariants({ variant: "ghost", size: "icon-sm" }),
        month_grid: "border-collapse",
        weekdays: "flex",
        weekday: "w-7.5 text-center text-caption font-semibold uppercase text-subtle",
        week: "mt-1 flex",
        day: "size-7.5 p-0 text-center text-body",
        day_button: dayButton,
        selected: "[&>button]:bg-brand [&>button]:font-semibold [&>button]:text-white [&>button]:hover:bg-brand-dark [&>button]:hover:text-white",
        today: "[&>button]:font-bold [&>button]:text-brand-dark",
        outside: "[&>button]:text-placeholder",
        disabled: "[&>button]:pointer-events-none [&>button]:opacity-40",
        hidden: "invisible",
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation, className: chevronClass }) =>
          orientation === "left" ? (
            <ChevronLeft className={cn("size-4", chevronClass)} />
          ) : (
            <ChevronRight className={cn("size-4", chevronClass)} />
          ),
      }}
      {...props}
    />
  );
}

export { Calendar };
