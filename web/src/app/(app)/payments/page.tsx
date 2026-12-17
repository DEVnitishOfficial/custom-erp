import { redirect } from "next/navigation";

/** Payments opens Receivables, the first page of its menu. */
export default function PaymentsPage() {
  redirect("/payments/receivables");
}
