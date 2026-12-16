"use client";

import {
  ChevronDown,
  Download,
  Ellipsis,
  FileText,
  Filter,
  Plus,
  ReceiptIndianRupee,
  Search,
  Trash2,
  Truck,
} from "lucide-react";
import { type ReactNode, useState } from "react";

import {
  Alert,
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
  Avatar,
  Badge,
  Button,
  Checkbox,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
  ErrorAlert,
  Heading,
  Input,
  Label,
  Popover,
  PopoverContent,
  PopoverTrigger,
  RadioGroup,
  RadioGroupItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  Skeleton,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Text,
  Textarea,
  toast,
  Tooltip,
} from "@/components/brand";
import { FrappeError } from "@/lib/frappe";
import { cn } from "@/lib/cn";

/** Live examples of every primitive, in every state. */
export function PrimitivesDemo() {
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState([true, false, true]);
  const [showRejected, setShowRejected] = useState(true);
  const all = rows.every(Boolean);
  const some = rows.some(Boolean);

  return (
    <div className="space-y-10">
      <Section title="Buttons" note="One primary action per screen. Icon-only buttons need an aria-label and a tooltip.">
        <div className="space-y-3">
          <Row label="md">
            <Button>
              <Plus /> New invoice
            </Button>
            <Button variant="secondary">
              <Download /> Export
            </Button>
            <Button variant="ghost">Clear filters</Button>
            <Button variant="danger">
              <Trash2 /> Delete
            </Button>
            <Button variant="link">View ledger</Button>
            <Tooltip content="More actions">
              <Button variant="secondary" size="icon" aria-label="More actions">
                <Ellipsis />
              </Button>
            </Tooltip>
          </Row>
          <Row label="sm">
            <Button size="sm">Submit</Button>
            <Button size="sm" variant="secondary">
              Save draft
            </Button>
            <Button size="sm" variant="ghost">
              Cancel
            </Button>
            <Tooltip content="Download PDF">
              <Button size="icon-sm" variant="ghost" aria-label="Download PDF">
                <Download />
              </Button>
            </Tooltip>
          </Row>
          <Row label="states">
            <Button
              loading={loading}
              onClick={() => {
                setLoading(true);
                setTimeout(() => setLoading(false), 1500);
              }}
            >
              {loading ? "Submitting…" : "Click: loading"}
            </Button>
            <Button disabled>Disabled</Button>
            <Button variant="secondary" disabled>
              Disabled
            </Button>
          </Row>
        </div>
      </Section>

      <Section title="Fields" note="40px high, like the buttons, so a row of controls lines up. Labels sit above.">
        <div className="grid gap-5 md:grid-cols-3">
          <Field id="ds-search" label="Search">
            <Input id="ds-search" placeholder="Invoice or customer" leading={<Search />} />
          </Field>
          <Field id="ds-rate" label="Rate" required>
            <Input id="ds-rate" type="number" defaultValue="500.00" className="text-right" leading="₹" required />
          </Field>
          <Field id="ds-gst" label="GST rate">
            <Input id="ds-gst" type="number" defaultValue="18" className="text-right" trailing="%" />
          </Field>
          <Field id="ds-gstin" label="Customer GSTIN" required>
            <Input id="ds-gstin" defaultValue="07XYZCR5678B1Z" aria-invalid required />
            <Text variant="small" className="text-danger">
              GSTIN must be 15 characters.
            </Text>
          </Field>
          <Field id="ds-company" label="Company">
            <Input id="ds-company" defaultValue="ABC Manufacturing" disabled />
          </Field>
          <Field id="ds-type" label="Payment type">
            <Select defaultValue="Receive">
              <SelectTrigger id="ds-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Receive">Receive</SelectItem>
                <SelectItem value="Pay">Pay</SelectItem>
                <SelectItem value="Internal Transfer">Internal Transfer</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field id="ds-category" label="GST category">
            <Select>
              <SelectTrigger id="ds-category">
                <SelectValue placeholder="Choose a category" />
              </SelectTrigger>
              <SelectContent>
                {["Registered Regular", "Registered Composition", "Unregistered", "SEZ", "Overseas"].map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field id="ds-notes" label="Terms" className="md:col-span-2">
            <Textarea id="ds-notes" placeholder="Payment within 15 days" />
          </Field>
        </div>
      </Section>

      <Section title="Choices">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="space-y-3">
            <Text variant="caps">Checkbox</Text>
            <label className="flex items-center gap-2.5">
              <Checkbox
                checked={all ? true : some ? "indeterminate" : false}
                onCheckedChange={() => setRows(rows.map(() => !all))}
              />
              <Text as="span" variant="body-strong">
                Select all
              </Text>
            </label>
            {["SINV-26-00001", "SINV-26-00002", "SINV-26-00003"].map((name, i) => (
              <label key={name} className="flex items-center gap-2.5 pl-6">
                <Checkbox
                  checked={rows[i]}
                  onCheckedChange={(v) => setRows(rows.map((r, j) => (j === i ? v === true : r)))}
                />
                <Text as="span">{name}</Text>
              </label>
            ))}
          </div>
          <div className="space-y-3">
            <Text variant="caps">Radio</Text>
            <RadioGroup defaultValue="road" aria-label="Mode of transport">
              {["Road", "Rail", "Air", "Ship"].map((m) => (
                <label key={m} className="flex items-center gap-2.5">
                  <RadioGroupItem value={m.toLowerCase()} />
                  <Text as="span">{m}</Text>
                </label>
              ))}
            </RadioGroup>
          </div>
          <div className="space-y-3">
            <Text variant="caps">Switch</Text>
            <label className="flex items-center justify-between gap-4">
              <Text as="span">Send invoices on WhatsApp</Text>
              <Switch defaultChecked />
            </label>
            <label className="flex items-center justify-between gap-4">
              <Text as="span">Auto-generate e-Way Bill</Text>
              <Switch />
            </label>
            <label className="flex items-center justify-between gap-4">
              <Text as="span" className="text-subtle">
                Sandbox mode (locked)
              </Text>
              <Switch defaultChecked disabled />
            </label>
          </div>
        </div>
      </Section>

      <Section title="Tabs" note="Status tabs on list pages: text, a rose underline and a count.">
        <Tabs defaultValue="all">
          <TabsList>
            <TabsTrigger value="all" count={8}>
              All
            </TabsTrigger>
            <TabsTrigger value="unpaid" count={3}>
              Unpaid
            </TabsTrigger>
            <TabsTrigger value="partial" count={1}>
              Partial
            </TabsTrigger>
            <TabsTrigger value="overdue" count={1}>
              Overdue
            </TabsTrigger>
            <TabsTrigger value="paid" count={3}>
              Paid
            </TabsTrigger>
          </TabsList>
          <TabsContent value="all">
            <Text variant="body-muted">All 8 invoices. The table comes in step 4.</Text>
          </TabsContent>
          {["unpaid", "partial", "overdue", "paid"].map((v) => (
            <TabsContent key={v} value={v}>
              <Text variant="body-muted">Invoices filtered by “{v}”.</Text>
            </TabsContent>
          ))}
        </Tabs>
      </Section>

      <Section title="Badges, avatars, loading">
        <div className="space-y-5">
          <Row label="badge">
            <Badge>Draft</Badge>
            <Badge tone="brand">To Deliver and Bill</Badge>
            <Badge tone="success" dot>
              Generated
            </Badge>
            <Badge tone="warning" dot>
              Processing
            </Badge>
            <Badge tone="danger" dot>
              Rejected
            </Badge>
            <Badge tone="warning" variant="outline">
              Sandbox
            </Badge>
          </Row>
          <Row label="avatar">
            <Avatar name="ABC Manufacturing" shape="square" size="lg" />
            <Avatar name="Ramesh Gupta" size="lg" />
            <Avatar name="Ramesh Gupta" />
            <Avatar name="nitish@tyloones.com" size="sm" />
          </Row>
          <Row label="skeleton">
            <div className="flex w-full max-w-md items-center gap-3">
              <Skeleton className="size-10 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          </Row>
        </div>
      </Section>

      <Section title="Popups" note="Open each one, then try Tab, Escape and clicking outside.">
        <div className="flex flex-wrap gap-3">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="secondary">
                Create <ChevronDown />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuLabel>From this Sales Order</DropdownMenuLabel>
              <DropdownMenuItem onSelect={() => toast("Delivery Note draft created")}>
                <Truck /> Delivery Note
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => toast("Sales Invoice draft created")}>
                <FileText /> Sales Invoice
                <DropdownMenuShortcut>Ctrl I</DropdownMenuShortcut>
              </DropdownMenuItem>
              <DropdownMenuItem disabled>
                <ReceiptIndianRupee /> Payment (nothing billed)
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuCheckboxItem checked={showRejected} onCheckedChange={setShowRejected}>
                Show rejected rows
              </DropdownMenuCheckboxItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem tone="danger">
                <Trash2 /> Cancel order
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Popover>
            <PopoverTrigger asChild>
              <Button variant="secondary">
                <Filter /> Popover
              </Button>
            </PopoverTrigger>
            <PopoverContent className="space-y-3">
              <Heading as="h3">Date range</Heading>
              <Input aria-label="From date" defaultValue="01-12-2026" size="sm" />
              <Input aria-label="To date" defaultValue="31-12-2026" size="sm" />
            </PopoverContent>
          </Popover>

          <Dialog>
            <DialogTrigger asChild>
              <Button variant="secondary">Dialog</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Generate e-Way Bill</DialogTitle>
                <DialogDescription>SINV-26-00001 · XYZ Retail Store · ₹59,000</DialogDescription>
              </DialogHeader>
              <DialogBody className="grid gap-4 sm:grid-cols-2">
                <Field id="ds-vehicle" label="Vehicle number" required>
                  <Input id="ds-vehicle" placeholder="DL01AB1234" required />
                </Field>
                <Field id="ds-distance" label="Distance" required>
                  <Input id="ds-distance" type="number" className="text-right" trailing="km" required />
                </Field>
              </DialogBody>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="secondary">Cancel</Button>
                </DialogClose>
                <DialogClose asChild>
                  <Button onClick={() => toast.success("e-Way Bill 341010933743 generated")}>Generate</Button>
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="danger">Alert dialog</Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <DialogHeader>
                <AlertDialogTitle>Cancel SINV-26-00001?</AlertDialogTitle>
                <AlertDialogDescription>
                  Its ledger entries are reversed. You can amend it afterwards, but this can&apos;t be undone.
                </AlertDialogDescription>
              </DialogHeader>
              <DialogFooter>
                <AlertDialogCancel>Keep invoice</AlertDialogCancel>
                <AlertDialogAction tone="danger" onClick={() => toast.error("SINV-26-00001 cancelled")}>
                  Cancel invoice
                </AlertDialogAction>
              </DialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="secondary">Side panel</Button>
            </SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle>Filters</SheetTitle>
                <SheetDescription>Narrow the invoice list.</SheetDescription>
              </SheetHeader>
              <SheetBody className="space-y-4">
                <Field id="ds-f-customer" label="Customer">
                  <Input id="ds-f-customer" placeholder="Any customer" leading={<Search />} />
                </Field>
                <Separator />
                <label className="flex items-center justify-between">
                  <Text as="span">Only overdue</Text>
                  <Switch />
                </label>
              </SheetBody>
              <SheetFooter>
                <SheetClose asChild>
                  <Button variant="secondary">Reset</Button>
                </SheetClose>
                <SheetClose asChild>
                  <Button>Apply</Button>
                </SheetClose>
              </SheetFooter>
            </SheetContent>
          </Sheet>
        </div>
      </Section>

      <Section
        title="Alerts"
        note="Messages inside the page. ErrorAlert shows Frappe's own words after a failed save or load; toasts are for short confirmations."
      >
        <div className="grid gap-3 md:grid-cols-2">
          <Alert tone="brand" title="e-Invoice will be generated on submit">IRN and QR code come from the GST portal.</Alert>
          <Alert tone="success" title="Payment recorded">₹18,500.00 received from Kiran Retail.</Alert>
          <Alert tone="warning" title="Credit limit crossed">Sharma Traders owes ₹4,20,000 against a limit of ₹4,00,000.</Alert>
          <ErrorAlert
            title="Could not save"
            error={new FrappeError("Customer Name is mandatory", 417, "MandatoryError", [
              "Customer Name is mandatory",
              "Invalid GSTIN! The check digit validation has failed.",
            ])}
            action={
              <Button size="sm" variant="secondary">
                Try again
              </Button>
            }
          />
        </div>
      </Section>

      <Section title="Toasts" note="Short messages after an action, bottom right.">
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => toast.success("SINV-26-00001 submitted")}>
            Success
          </Button>
          <Button
            variant="secondary"
            onClick={() => toast.error("Customer GSTIN is invalid", { description: "Check the billing address." })}
          >
            Error
          </Button>
          <Button variant="secondary" onClick={() => toast.warning("e-Waybill auto-generation failed")}>
            Warning
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              toast.promise(new Promise((resolve) => setTimeout(resolve, 1500)), {
                loading: "Generating e-Invoice…",
                success: "IRN generated",
                error: "IRP rejected the invoice",
              })
            }
          >
            Loading → success
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              toast("Payment entry saved as draft", {
                action: { label: "Submit", onClick: () => toast.success("Payment submitted") },
              })
            }
          >
            With action
          </Button>
        </div>
      </Section>
    </div>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="space-y-4 rounded-card bg-surface p-6 shadow-card">
      <div className="space-y-0.5">
        <Heading as="h2">{title}</Heading>
        {note && <Text variant="small">{note}</Text>}
      </div>
      {children}
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Text as="span" variant="small" className="w-16">
        {label}
      </Text>
      {children}
    </div>
  );
}

/** Temporary label + field pair. FormField (step 3) replaces it. */
function Field({
  id,
  label,
  required,
  className,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Label htmlFor={id} required={required}>
        {label}
      </Label>
      {children}
    </div>
  );
}
