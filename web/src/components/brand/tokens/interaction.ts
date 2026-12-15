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
  dropdown: "z-30", // menus, popovers, selects, date pickers
  overlay: "z-40", // dialog and side-panel backdrops
  modal: "z-50",
  toast: "z-[60]",
  tooltip: "z-[70]",
} as const;

/** States shared by every form control. */
export const fieldState = {
  base: "border border-line bg-surface text-ink placeholder:text-placeholder shadow-control",
  hover: "hover:border-lilac-400",
  invalid: "aria-invalid:border-danger aria-invalid:focus-visible:ring-danger/20",
  disabled: "disabled:cursor-not-allowed disabled:bg-surface-raised disabled:text-subtle",
} as const;
