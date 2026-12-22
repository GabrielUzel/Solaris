import type { BudgetMonthPreviewTransaction } from "../../api/budget-month-preview";
import Amount from "../Amount";

type Props = {
  transactions: BudgetMonthPreviewTransaction[];
};

export default function NextMonthPreviewTransactionsCompact({
  transactions,
}: Props) {
  return (
    <ul className="max-h-[420px] min-h-0 flex-1 divide-y divide-primary-border overflow-y-auto">
      {transactions.map((t) => (
        <li key={t.id} className="flex h-10 items-center gap-3 px-4">
          <span className="num w-10 shrink-0 text-xs text-tertiary-text">
            {t.occurredOn.slice(8, 10)}/{t.occurredOn.slice(5, 7)}
          </span>

          <span
            aria-hidden="true"
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: t.categoryColor ?? "var(--tertiary-text)" }}
          />

          <span className="min-w-0 flex-1 truncate text-[13px] text-primary-text">
            {t.description}
          </span>

          <Amount
            value={t.amount}
            type={t.type}
            className="shrink-0 text-[13px] font-medium"
          />
        </li>
      ))}
    </ul>
  );
}
