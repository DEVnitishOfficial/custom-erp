import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * tailwind-merge must know our custom token names (globals.css @theme).
 * Without this it would read `text-body` (a font size) and `text-ink`
 * (a colour) as the same kind of class, and drop one of them.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["caption", "small", "label", "body", "nav", "section", "lead", "title", "stat"],
      radius: ["check", "input", "nav", "card", "pill"],
      shadow: ["card", "control", "primary", "popover", "overlay"],
      tracking: ["caps", "title", "stat"],
      ease: ["standard"],
      animate: [
        "overlay-in",
        "overlay-out",
        "content-in",
        "content-out",
        "pop-in",
        "pop-out",
        "sheet-in",
        "sheet-out",
        "drawer-in",
        "drawer-out",
      ],
      container: ["page", "focus"],
    },
  },
});

/**
 * Joins class names and resolves Tailwind conflicts, so a caller's
 * className wins over a component's default:
 *   cn("h-10 bg-brand", isSmall && "h-7.5", className)
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
