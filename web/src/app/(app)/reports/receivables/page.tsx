import { Ageing } from "../_reports/ageing";

/** Reports → Receivables ageing: ERPNext's "Accounts Receivable". */
export default function ReceivablesAgeingPage() {
  return <Ageing kind="receivables" />;
}
