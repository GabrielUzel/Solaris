import Button from "../components/Button";
import PageHeader from "../components/PageHeader";
import Panel from "../components/Panel";
import StatStrip from "../components/StatStrip";
import AnalyticsPeriodFilter from "../components/analytics/AnalyticsPeriodFilter";
import ExpensesByCategoryChart from "../components/analytics/ExpensesByCategoryChart";
import ExpensesByPaymentMethodChart from "../components/analytics/ExpensesByPaymentMethodChart";
import MonthlyIncomeExpenseChart from "../components/analytics/MonthlyIncomeExpenseChart";
import { useFinancialAnalytics } from "../hooks/use-financial-analytics";
import formatCurrency from "../utils/formatCurrency";
import { formatAnalyticsRange } from "../utils/period";

export default function Analytics() {
  const {
    analytics,
    pagination,
    period,
    setPeriod,
    loading,
    error,
    refetch,
    hasMultipleWindows,
    goToOlder,
    goToNewer,
  } = useFinancialAnalytics();

  const totals = analytics?.totals;
  const rangeLabel = analytics?.period
    ? formatAnalyticsRange(analytics.period.startDate, analytics.period.endDate)
    : null;

  return (
    <>
      <PageHeader
        title="Análises"
        meta={
          rangeLabel ? (
            <>
              <span>{rangeLabel}</span>
              {hasMultipleWindows && pagination && (
                <span className="text-tertiary-text">
                  Janela {pagination.page} de {pagination.totalPages}
                </span>
              )}
            </>
          ) : loading ? (
            <span className="h-4 w-40 animate-pulse rounded bg-hover-background" />
          ) : null
        }
        actions={
          <>
            {hasMultipleWindows && (
              <div className="flex items-center">
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={loading || !pagination?.hasPreviousPage}
                  onClick={goToOlder}
                  aria-label="Período anterior"
                  title="Período anterior"
                >
                  ‹
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={loading || !pagination?.hasNextPage}
                  onClick={goToNewer}
                  aria-label="Próximo período"
                  title="Próximo período"
                >
                  ›
                </Button>
              </div>
            )}
            <AnalyticsPeriodFilter period={period} onChange={setPeriod} />
          </>
        }
      />

      {error ? (
        <Panel>
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-secondary-text">
              Não foi possível carregar a análise financeira.
            </p>
            <Button variant="secondary" size="sm" onClick={() => void refetch()}>
              Tentar novamente
            </Button>
          </div>
        </Panel>
      ) : (
        <>
          <StatStrip
            loading={loading && !analytics}
            stats={[
              {
                label: "Receitas",
                value: formatCurrency(totals?.incomeTotal),
              },
              {
                label: "Despesas",
                value: formatCurrency(totals?.expenseTotal),
              },
              {
                label: "Saldo",
                value: formatCurrency(totals?.balance),
                tone:
                  totals == null || totals.balance === 0
                    ? "default"
                    : totals.balance > 0
                      ? "positive"
                      : "negative",
              },
              {
                label: "Lançamentos",
                value: totals?.transactionCount ?? "—",
              },
            ]}
          />

          <Panel title="Receitas e despesas por mês">
            <MonthlyIncomeExpenseChart
              data={analytics?.monthlyIncomeExpenseTrend ?? []}
              loading={loading}
            />
          </Panel>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <Panel title="Despesas por categoria">
              <ExpensesByCategoryChart
                data={analytics?.expensesByCategory ?? []}
                loading={loading}
              />
            </Panel>

            <Panel title="Despesas por forma de pagamento">
              <ExpensesByPaymentMethodChart
                data={analytics?.expensesByPaymentMethod ?? []}
                loading={loading}
              />
            </Panel>
          </div>

          <p className="text-xs text-tertiary-text">
            Inclui valores realizados e previstos; lançamentos ignorados não
            entram na análise.
          </p>
        </>
      )}
    </>
  );
}
