import { FinancialStatement } from "../_reports/financial-statement";

/** Reports → Balance sheet: ERPNext's "Balance Sheet". */
export default function BalanceSheetPage() {
  return (
    <FinancialStatement
      report="Balance Sheet"
      title="Balance sheet"
      description="What the company owns and owes at the end of the period"
      file="balance-sheet"
      accumulated
    />
  );
}
