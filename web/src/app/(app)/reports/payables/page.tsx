import { Ageing } from "../_reports/ageing";

/** Reports → Payables ageing: ERPNext's "Accounts Payable". */
export default function PayablesAgeingPage() {
  return <Ageing kind="payables" />;
}
