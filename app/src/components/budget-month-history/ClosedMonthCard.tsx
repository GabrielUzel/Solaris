import { useState } from "react";
import type { ClosedBudgetMonthReport } from "../../api/types/budget-month";
import formatCurrency from "../../utils/formatCurrency";
import formatMonthYear from "../../utils/formatMonthYear";
import ClosedMonthTransactionsTable from "./ClosedMonthTransactionsTable";

type Props = {
  report: ClosedBudgetMonthReport;
  defaultOpen?: boolean;
};

/**
 * Mês fechado como linha expansível: o resumo fica sempre visível e a
 * tabela de lançamentos só abre quando pedida, para o ano caber na tela.
 */
export default function ClosedMonthCard({ report, defaultOpen = false }: Props) {
  const [open, setOpen] = useState(defaultOpen);
  const balanceTone =
    report.balance > 0
      ? "text-success"
      : report.balance < 0
        ? "text-error"
        : "text-primary-text";

  return (
    <section className="overflow-hidden rounded-xl border border-primary-border bg-card-background">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="grid w-full grid-cols-[20px_minmax(0,1.4fr)_repeat(3,minmax(0,1fr))_96px] items-center gap-4 px-4 py-3 text-left transition-colors hover:bg-hover-background/50"
      >
        <svg
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
          className={`h-4 w-4 text-tertiary-text transition-transform ${
            open ? "rotate-90" : ""
          }`}
        >
          <path
            d="M7.5 5l5 5-5 5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        <span className="truncate text-sm font-semibold text-primary-text">
          {formatMonthYear(report.referenceYear, report.referenceMonth)}
        </span>

        <Figure label="Receitas" value={formatCurrency(report.incomeTotal)} />
        <Figure label="Despesas" value={formatCurrency(report.expenseTotal)} />
        <Figure
          label="Balanço"
          value={formatCurrency(report.balance)}
          valueClassName={balanceTone}
        />

        <span className="text-right text-xs text-tertiary-text">
          <span className="num">{report.transactionCount}</span> lanç.
        </span>
      </button>

      {open && (
        <div className="border-t border-primary-border">
          <ClosedMonthTransactionsTable transactions={report.transactions} />
        </div>
      )}
    </section>
  );
}

function Figure({
  label,
  value,
  valueClassName = "text-primary-text",
}: {
  label: string;
  value: string;
  valueClassName?: string;
}) {
  return (
    <span className="flex min-w-0 flex-col">
      <span className="text-[11px] text-tertiary-text">{label}</span>
      <span className={`num truncate text-[13px] font-medium ${valueClassName}`}>
        {value}
      </span>
    </span>
  );
}
