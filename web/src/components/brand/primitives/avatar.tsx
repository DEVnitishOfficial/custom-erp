"use client";

import { Avatar as AvatarPrimitive } from "radix-ui";
import type * as React from "react";

import { cn } from "@/lib/cn";

const sizes = {
  sm: "size-6 text-caption",
  md: "size-7.5 text-caption",
  lg: "size-10 text-body",
} as const;

/** "XYZ Retail Store" → "XR", "ramesh@xyz.test" → "R". */
function initials(name: string): string {
  const words = name.replace(/@.*/, "").split(/[\s._-]+/).filter(Boolean);
  return ((words[0]?.[0] ?? "") + (words[1]?.[0] ?? "")).toUpperCase() || "?";
}

/**
 * A person (round) or an organisation (square, like Lumen's workspace badge).
 * Shows the picture if there is one, else the initials.
 *   <Avatar name="Ramesh Gupta" src={user.user_image} />
 *   <Avatar name="ABC Manufacturing" shape="square" />
 */
function Avatar({
  name,
  src,
  size = "md",
  shape = "circle",
  className,
  ...props
}: Omit<React.ComponentProps<typeof AvatarPrimitive.Root>, "children"> & {
  name: string;
  src?: string | null;
  size?: keyof typeof sizes;
  shape?: "circle" | "square";
}) {
  return (
    <AvatarPrimitive.Root
      data-slot="avatar"
      className={cn(
        "relative inline-flex shrink-0 select-none overflow-hidden",
        shape === "circle" ? "rounded-full" : "rounded-input",
        sizes[size],
        className,
      )}
      {...props}
    >
      {src && <AvatarPrimitive.Image src={src} alt={name} className="size-full object-cover" />}
      <AvatarPrimitive.Fallback
        aria-label={name}
        className={cn(
          "flex size-full items-center justify-center font-bold",
          shape === "square" ? "bg-brand text-white" : "bg-brand-soft text-brand-darker",
        )}
      >
        {initials(name)}
      </AvatarPrimitive.Fallback>
    </AvatarPrimitive.Root>
  );
}

export { Avatar };
