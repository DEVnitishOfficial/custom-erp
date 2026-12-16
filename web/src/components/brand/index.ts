// ============================================================================
// Brand design system: the single entry point for every screen.
//
//   import { Button, Dialog, typography } from "@/components/brand";
//
// Layers (built step by step, see docs/05-frontend.md):
//   tokens/      class maps on top of the CSS tokens in src/app/globals.css   step 1
//   primitives/  Button, Input, Select, Dialog, Menu, Tabs, Toast...          step 2
//   fields/      FormField, LinkField, DateField, CurrencyField, GSTIN...    step 3
//   data/        DataTable, StatusPill, StatusTabs, ItemsTable, Totals...    step 4
//   layout/      AppShell, Sidebar, TopBar, PageHeader, Card, StatGrid...    step 5
//
// Screens import from "@/components/brand" only, never from a file inside it,
// and never use raw colours or pixel sizes.
// ============================================================================

/* Tokens */
export { controlSize, fieldState, floating, focusRing, layer, motion } from "./tokens/interaction";
export { type Tone, tones } from "./tokens/tones";
export { type TypographyVariant, typography } from "./tokens/typography";

/* Primitives */
export { Alert, ErrorAlert } from "./primitives/alert";
export { Avatar } from "./primitives/avatar";
export { Badge } from "./primitives/badge";
export { Button, type ButtonProps, buttonVariants } from "./primitives/button";
export { Calendar } from "./primitives/calendar";
export { Checkbox, RadioGroup, RadioGroupItem, Switch } from "./primitives/choice";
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
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "./primitives/dialog";
export {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "./primitives/dropdown-menu";
export { Input, type InputProps, Textarea } from "./primitives/input";
export { Label } from "./primitives/label";
export { Separator, Skeleton } from "./primitives/misc";
export { Popover, PopoverAnchor, PopoverClose, PopoverContent, PopoverTrigger } from "./primitives/popover";
export { BrandProvider } from "./primitives/provider";
export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "./primitives/select";
export { Spinner } from "./primitives/spinner";
export { Tabs, TabsContent, TabsList, TabsTrigger } from "./primitives/tabs";
export { Heading, Text } from "./primitives/text";
export { toast, Toaster } from "./primitives/toast";
export { Tooltip } from "./primitives/tooltip";

/* Fields */
export { Combobox, type ComboboxOption, type ComboboxProps } from "./fields/combobox";
export { DateField, type DateFieldProps } from "./fields/date-field";
export { FieldGrid, FormField, type FormFieldProps } from "./fields/form-field";
export { GstinField, type GstinFieldProps } from "./fields/gstin-field";
export { type LinkFilters, LinkField, type LinkFieldProps } from "./fields/link-field";
export { CurrencyField, NumberField, type NumberFieldProps } from "./fields/number-field";

/* Data */
export {
  type DataColumn,
  DataTable,
  DataTableFooterCell,
  type DataTableProps,
  type SortState,
} from "./data/data-table";
export { type ItemsCellContext, type ItemsColumn, ItemsTable, type ItemsTableProps } from "./data/items-table";
export {
  BulkActionBar,
  EmptyState,
  FilterBar,
  Pagination,
  SearchInput,
  type StatusTab,
  StatusTabs,
} from "./data/list-parts";
export { Amount, type TotalsRow, TotalsPanel } from "./data/money";
export { STATUS_TONES, StatusPill, statusTone } from "./data/status-pill";

/* Layout */
export { AppShell, SidebarTrigger, useAppShell } from "./layout/app-shell";
export {
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  CardList,
  CardListItem,
  DescriptionList,
} from "./layout/card";
export { FocusPanel, FocusShell, ProductMark, type WizardStep, WizardSteps } from "./layout/focus-shell";
export { Page, PageColumns, PageHeader, PageSection } from "./layout/page";
export {
  Sidebar,
  type SidebarGroup,
  type SidebarItem,
  type SidebarLink,
  SidebarOrgSwitcher,
  SidebarUser,
} from "./layout/sidebar";
export { ProgressSteps, Stat, StatGrid } from "./layout/stat";
export { Breadcrumb, type Crumb, TopBar, TopBarSearch } from "./layout/top-bar";
