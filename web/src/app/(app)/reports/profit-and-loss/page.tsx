import { FinancialStatement } from "../_reports/financial-statement";

/** Reports → Profit and loss: ERPNext's "Profit and Loss Statement". */
export default function ProfitAndLossPage() {
  return (
    <FinancialStatement
      report="Profit and Loss Statement"
      title="Profit and loss"
      description="Income, expenses and the profit for a period"
      file="profit-and-loss"
      accumulated={false}
    />
  );
}
