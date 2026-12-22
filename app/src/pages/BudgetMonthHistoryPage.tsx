import { useEffect, useState } from "react";
import Spinner from "../components/Spinner";
import PageHeader from "../components/PageHeader";
import Panel from "../components/Panel";
import StatStrip from "../components/StatStrip";
import formatCurrency from "../utils/formatCurrency";
import ClosedMonthCard from "../components/budget-month-history/ClosedMonthCard";
import ExportExpensesPdfButton from "../components/budget-month-history/ExportExpensesPdfButton";
import HistoryEmptyState from "../components/budget-month-history/HistoryEmptyState";
import YearSelector from "../components/budget-month-history/YearSelector";
import { useClosedBudgetMonthsByYear } from "../hooks/use-closed-budget-months-by-year";
import { useYearsWithClosedBudgetMonths } from "../hooks/use-years-with-closed-budget-months";

export default function BudgetMonthHistoryPage() {
  const {
    data: yearsData,
    loading: yearsLoading,
    error: yearsError,
  } = useYearsWithClosedBudgetMonths();

  const years = yearsData?.listYearsWithClosedBudgetMonths ?? [];

  const [selectedYear, setSelectedYear] = useState<number | null>(null);

  useEffect(() => {
    if (years.length === 0) {
      setSelectedYear(null);
      return;
    }

    setSelectedYear((current) =>
      current != null && years.includes(current)
        ? current
        : years[years.length - 1],
    );
  }, [years]);

  const {
    data: closedData,
    loading: closedLoading,
    error: closedError,
  } = useClosedBudgetMonthsByYear(selectedYear ?? undefined);

  const months = closedData?.listClosedBudgetMonthsByYear ?? [];

  const yearTotals = months.reduce(
    (acc, month) => ({
      income: acc.income + month.incomeTotal,
      expense: acc.expense + month.expenseTotal,
      balance: acc.balance + month.balance,
    }),
    { income: 0, expense: 0, balance: 0 },
  );

  return (
    <>
      <PageHeader
        title="Histórico"
        meta={<span>Meses fechados, agrupados por ano</span>}
        actions={
          <>
            {years.length > 0 ? (
              <YearSelector
                years={years}
                selectedYear={selectedYear}
                onChange={setSelectedYear}
              />
            ) : null}

            <ExportExpensesPdfButton />
          </>
        }
      />

      {yearsLoading ? (
        <Spinner />
      ) : yearsError ? (
        <Panel>
          <p className="text-sm text-error">Erro ao carregar o histórico.</p>
        </Panel>
      ) : years.length === 0 ? (
        <HistoryEmptyState message="Nenhum mês fechado ainda." />
      ) : closedLoading ? (
        <Spinner />
      ) : closedError ? (
        <Panel>
          <p className="text-sm text-error">Erro ao carregar o histórico.</p>
        </Panel>
      ) : months.length === 0 ? (
        <HistoryEmptyState message="Nenhum mês fechado neste ano." />
      ) : (
        <>
          <StatStrip
            stats={[
              {
                label: `Receitas em ${selectedYear}`,
                value: formatCurrency(yearTotals.income),
              },
              {
                label: `Despesas em ${selectedYear}`,
                value: formatCurrency(yearTotals.expense),
              },
              {
                label: "Balanço do ano",
                value: formatCurrency(yearTotals.balance),
                tone:
                  yearTotals.balance > 0
                    ? "positive"
                    : yearTotals.balance < 0
                      ? "negative"
                      : "default",
              },
              {
                label: "Meses fechados",
                value: months.length,
              },
            ]}
          />

          <div className="flex flex-col gap-2">
            {[...months]
              .sort((a, b) => b.referenceMonth - a.referenceMonth)
              .map((report, index) => (
                <ClosedMonthCard
                  key={report.id}
                  report={report}
                  defaultOpen={index === 0}
                />
              ))}
          </div>
        </>
      )}
    </>
  );
}
