/**
 * Interaction tokens: focus, motion, sizes and layers. Lumen's screens are
 * static, so these behaviours are defined here once and reused by every
 * component, so hover, focus and open/close feel the same everywhere.
 */

/**
 * Keyboard focus ring. Shown only for keyboard focus (focus-visible), never
 * on mouse click. Every interactive component must include one of these.
 */
export const focusRing = {
  /** Buttons, tabs, checkboxes, links. */
  default:
    "outline-none focus-visible:ring-[3px] focus-visible:ring-brand/30 focus-visible:ring-offset-0",
  /** Inputs and selects: the border turns rose as well. */
  field:
    "outline-none focus-visible:border-brand focus-visible:ring-[3px] focus-visible:ring-brand/20",
  /** Inside the dark sidebar. */
  inverse: "outline-none focus-visible:ring-2 focus-visible:ring-brand-light",
} as const;

/** Hover/press/open timing. `duration-*` and the Lumen easing curve. */
export const motion = {
  /** Colour and border changes on hover and focus. */
  fast: "transition-[color,background-color,border-color,box-shadow,opacity] duration-150 ease-standard",
  /** Panels, menus and dialogs opening and closing. */
  base: "transition-all duration-200 ease-standard",
} as const;

/** Heights of controls, so a button and an input in one row always line up. */
export const controlSize = {
  /** 30px: toolbar buttons, table actions, small selects. */
  sm: "h-7.5 px-2.5 text-small",
  /** 40px: the default for inputs and buttons. */
  md: "h-10 px-3 text-body",
} as const;

/** Stacking order. Anything that floats uses one of these, never a raw z-index. */
export const layer = {
  sticky: "z-10", // sticky table headers, the action bar under a form
  sidebar: "z-20",
  overlay: "z-40", // dialog and side-panel backdrops
  modal: "z-50",
  // Menus, popovers, selects, date pickers: above dialogs, because they also open from
  // fields inside a dialog (a search field in "Add supplier"). They close on any click outside.
  dropdown: "z-[55]",
  toast: "z-[60]",
  tooltip: "z-[70]",
} as const;

/** Look shared by everything that floats: menus, selects, popovers. */
export const floating = {
  panel: "rounded-card border border-line-soft bg-surface text-ink shadow-overlay",
  /**
   * A row inside a menu or select list. Radix marks a disabled row with
   * data-disabled; cmdk writes data-disabled="false" on every row, so "false"
   * must not count as disabled (else no row can be clicked).
   */
  item:
    "relative flex min-h-9 cursor-pointer select-none items-center gap-2 rounded-input px-2.5 text-body text-ink outline-none data-[highlighted]:bg-surface-muted data-[disabled]:not-data-[disabled=false]:pointer-events-none data-[disabled]:not-data-[disabled=false]:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-subtle",
  /** Open/close animation, grown from the trigger. */
  motion: "data-[state=open]:animate-pop-in data-[state=closed]:animate-pop-out",
} as const;

/** States shared by every form control. */
export const fieldState = {
  base: "border border-line bg-surface text-ink placeholder:text-placeholder shadow-control",
  hover: "hover:border-lilac-400",
  invalid: "aria-invalid:border-danger aria-invalid:focus-visible:ring-danger/20",
  disabled: "disabled:cursor-not-allowed disabled:bg-surface-raised disabled:text-subtle",
} as const;
