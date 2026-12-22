import type { BudgetMonthPreviewSummary } from "../../api/budget-month-preview";
import formatCurrency from "../../utils/formatCurrency";

type Props = {
  summary: BudgetMonthPreviewSummary;
};

export default function NextMonthPreviewSummary({ summary }: Props) {
  const balanceTone =
    summary.projectedBalance > 0
      ? "text-success"
      : summary.projectedBalance < 0
        ? "text-error"
        : "text-primary-text";

  return (
    <dl className="grid grid-cols-3 divide-x divide-primary-border border-b border-primary-border">
      <Item label="Receitas" value={formatCurrency(summary.incomeExpected)} />
      <Item label="Despesas" value={formatCurrency(summary.expenseExpected)} />
      <Item
        label="Saldo projetado"
        value={formatCurrency(summary.projectedBalance)}
        valueClassName={balanceTone}
      />
    </dl>
  );
}

function Item({
  label,
  value,
  valueClassName = "text-primary-text",
}: {
  label: string;
  value: string;
  valueClassName?: string;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 px-4 py-3">
      <dt className="truncate text-xs text-secondary-text">{label}</dt>
      <dd className={`num truncate text-sm font-semibold ${valueClassName}`}>
        {value}
      </dd>
    </div>
  );
}
