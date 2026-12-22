import { useEffect, useRef, useState } from "react";
import Spinner from "../components/Spinner";
import Button from "../components/Button";
import PageHeader from "../components/PageHeader";
import Panel from "../components/Panel";
import StatStrip from "../components/StatStrip";
import Plus from "../assets/icons/plus.svg?react";
import ManualTransactionDrawer from "../components/budget-month/ManualTransactionDrawer";
import PlannedTransactionDrawer from "../components/planned-transactions/PlannedTransactionDrawer";
import PlannedTransactionEditDrawer from "../components/planned-transactions/PlannedTransactionEditDrawer";
import TransactionEditDrawer from "../components/budget-month/TransactionEditDrawer";
import BudgetMonthTransactionsCard from "../components/budget-month/BudgetMonthTransactionsCard";
import NextMonthPreviewCard from "../components/budget-month/NextMonthPreviewCard";
import PlannedTransactionsCard from "../components/planned-transactions/PlannedTransactionsCard";
import DeleteManualTransactionModal from "../components/budget-month/DeleteManualTransactionModal";
import DeletePlannedTransactionModal from "../components/planned-transactions/DeletePlannedTransactionModal";
import type {
  BudgetMonthTransaction,
  BudgetMonthTransactionFilters,
} from "../api/types/budget-month";
import type { PlannedTransaction } from "../api/types/planned-transaction";
import {
  useGetBudgetMonthSummary,
  useListBudgetMonthTransactions,
  useEnsureCurrentBudgetMonth,
  usePayTransaction,
  useDeleteManualTransaction,
} from "../hooks/budget-month";
import {
  useListActivePlannedTransactions,
  useDeletePlannedTransaction,
  useDeactivatePlannedTransaction,
  useReactivatePlannedTransaction,
} from "../hooks/planned-transaction";
import { useToast } from "../components/Toast";
import { useHotkey } from "../hooks/useHotkey";
import formatCurrency from "../utils/formatCurrency";
import formatMonthYear from "../utils/formatMonthYear";

const monthStatusLabels = {
  ONGOING: { label: "Em andamento", dot: "bg-info" },
  PENDING: { label: "Com pendências", dot: "bg-warning" },
  CLOSED: { label: "Fechado", dot: "bg-success" },
} as const;

export default function Dashboard() {
  const [showManualCreateDrawer, setShowManualCreateDrawer] = useState(false);
  const [showPlannedCreateDrawer, setShowPlannedCreateDrawer] = useState(false);
  const [selectedEditTransaction, setSelectedEditTransaction] =
    useState<BudgetMonthTransaction | null>(null);
  const [selectedDeleteTransaction, setSelectedDeleteTransaction] =
    useState<BudgetMonthTransaction | null>(null);
  const [selectedEditPlanned, setSelectedEditPlanned] =
    useState<PlannedTransaction | null>(null);
  const [selectedDeletePlanned, setSelectedDeletePlanned] =
    useState<PlannedTransaction | null>(null);
  const [budgetMonthFilters, setBudgetMonthFilters] =
    useState<BudgetMonthTransactionFilters>({});
  const [hasLoadedTransactionsOnce, setHasLoadedTransactionsOnce] =
    useState(false);
  const hasBootstrappedRef = useRef(false);

  const [
    ensureCurrentBudgetMonth,
    {
      data: ensuredMonthData,
      loading: ensureLoading,
      error: ensureError,
      called: ensureCalled,
    },
  ] = useEnsureCurrentBudgetMonth();

  const [payTransaction] = usePayTransaction();
  const [deleteManualTransaction] = useDeleteManualTransaction();
  const [deletePlannedTransaction] = useDeletePlannedTransaction();
  const [deactivatePlannedTransaction] = useDeactivatePlannedTransaction();
  const [reactivatePlannedTransaction] = useReactivatePlannedTransaction();
  const { showToast } = useToast();

  useEffect(() => {
    if (hasBootstrappedRef.current) return;
    hasBootstrappedRef.current = true;
    void ensureCurrentBudgetMonth();
  }, [ensureCurrentBudgetMonth]);

  const currentBudgetMonth = ensuredMonthData?.ensureCurrentBudgetMonth ?? null;
  const budgetMonthId = currentBudgetMonth?.id;

  useHotkey("n", () => setShowManualCreateDrawer(true), {
    enabled: Boolean(budgetMonthId),
  });

  const {
    data: summaryData,
    loading: summaryLoading,
    error: summaryError,
    refetch: refetchSummary,
  } = useGetBudgetMonthSummary(budgetMonthId);

  const {
    data: transactionsData,
    loading: transactionsLoading,
    error: transactionsError,
    refetch: refetchTransactions,
  } = useListBudgetMonthTransactions(budgetMonthId, budgetMonthFilters);

  const {
    data: plannedTransactionsData,
    loading: plannedLoading,
    error: plannedError,
    refetch: refetchPlanned,
  } = useListActivePlannedTransactions();

  useEffect(() => {
    if (transactionsData) setHasLoadedTransactionsOnce(true);
  }, [transactionsData]);

  const summary = summaryData?.getBudgetMonthSummary ?? null;
  const transactions = transactionsData?.listBudgetMonthTransactions ?? [];
  const plannedTransactions =
    plannedTransactionsData?.listActivePlannedTransactions ?? [];

  const hasBudgetMonth = Boolean(currentBudgetMonth);
  const isBootstrapping = !ensureCalled || ensureLoading;
  const isLoading =
    isBootstrapping ||
    (hasBudgetMonth && summaryLoading && !summaryData) ||
    (hasBudgetMonth && transactionsLoading && !hasLoadedTransactionsOnce) ||
    plannedLoading;

  const hasError =
    Boolean(ensureError) ||
    (hasBudgetMonth && (Boolean(summaryError) || Boolean(transactionsError))) ||
    Boolean(plannedError);

  useEffect(() => {
    if (ensureError) console.error("[Dashboard] ensureError:", ensureError);
    if (summaryError) console.error("[Dashboard] summaryError:", summaryError);
    if (transactionsError)
      console.error("[Dashboard] transactionsError:", transactionsError);
    if (plannedError) console.error("[Dashboard] plannedError:", plannedError);
  }, [ensureError, summaryError, transactionsError, plannedError]);

  async function refetchBudgetMonthData() {
    await Promise.all([refetchSummary(), refetchTransactions()]);
  }

  async function refetchPlannedData() {
    await refetchPlanned();
  }

  async function handleManualTransactionCreated() {
    await refetchBudgetMonthData();
  }

  async function handlePlannedTransactionCreated() {
    await refetchPlannedData();
  }

  async function handleTransactionUpdated() {
    setSelectedEditTransaction(null);
    await refetchBudgetMonthData();
  }

  async function handlePlannedTransactionUpdated() {
    setSelectedEditPlanned(null);
    await Promise.all([refetchPlannedData(), refetchBudgetMonthData()]);
  }

  async function handlePayTransaction(transaction: BudgetMonthTransaction) {
    if (!budgetMonthId) return;

    try {
      await payTransaction({
        variables: {
          budgetMonthId,
          transactionId: transaction.id,
        },
      });
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Não foi possível pagar a transação.",
      );
      return;
    }

    await refetchBudgetMonthData();
  }

  async function handleDeleteTransaction(transaction: BudgetMonthTransaction) {
    setSelectedDeleteTransaction(transaction);
  }

  async function confirmDeleteTransaction() {
    if (!budgetMonthId || !selectedDeleteTransaction) return;

    try {
      await deleteManualTransaction({
        variables: {
          budgetMonthId,
          transactionId: selectedDeleteTransaction.id,
        },
      });
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Não foi possível excluir o lançamento.",
      );
      return;
    }

    setSelectedDeleteTransaction(null);
    await refetchBudgetMonthData();
  }

  function handleEditTransaction(transaction: BudgetMonthTransaction) {
    setSelectedEditTransaction(transaction);
  }

  function handleEditPlanned(transaction: PlannedTransaction) {
    setSelectedEditPlanned(transaction);
  }

  function handleDeletePlanned(transaction: PlannedTransaction) {
    setSelectedDeletePlanned(transaction);
  }

  async function confirmDeletePlanned() {
    if (!selectedDeletePlanned) return;

    try {
      await deletePlannedTransaction({
        variables: { id: selectedDeletePlanned.id },
      });
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Não foi possível excluir o lançamento planejado.",
      );
      return;
    }

    setSelectedDeletePlanned(null);
    await refetchPlannedData();
  }

  async function handleDeactivatePlanned(transaction: PlannedTransaction) {
    try {
      await deactivatePlannedTransaction({
        variables: { id: transaction.id },
      });
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Não foi possível desativar o lançamento planejado.",
      );
      return;
    }
    await refetchPlannedData();
  }

  async function handleReactivatePlanned(transaction: PlannedTransaction) {
    try {
      await reactivatePlannedTransaction({
        variables: { id: transaction.id },
      });
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Não foi possível reativar o lançamento planejado.",
      );
      return;
    }
    await refetchPlannedData();
  }

  // O resumo é refeito a cada pagamento; o mês vindo do ensure, não.
  const statusValue = summary?.status ?? currentBudgetMonth?.status;
  const monthStatus = statusValue ? monthStatusLabels[statusValue] : null;

  return (
    <>
      <PageHeader
        title={
          currentBudgetMonth
            ? formatMonthYear(
                currentBudgetMonth.referenceYear,
                currentBudgetMonth.referenceMonth,
              )
            : "Mês atual"
        }
        meta={
          monthStatus ? (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${monthStatus.dot}`}
                  aria-hidden="true"
                />
                {monthStatus.label}
              </span>
              {summary && (
                <span className="text-tertiary-text">
                  {summary.transactionCount} lançamentos
                </span>
              )}
            </>
          ) : null
        }
        actions={
          <Button
            onClick={() => setShowManualCreateDrawer(true)}
            disabled={!budgetMonthId}
            title="Novo lançamento (N)"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Novo lançamento
            <span className="kbd border-inverted-text/25 text-inverted-text/70">
              N
            </span>
          </Button>
        }
      />

      <ManualTransactionDrawer
        open={showManualCreateDrawer}
        onClose={() => setShowManualCreateDrawer(false)}
        budgetMonthId={budgetMonthId ?? null}
        onSuccess={handleManualTransactionCreated}
      />

      <PlannedTransactionDrawer
        open={showPlannedCreateDrawer}
        onClose={() => setShowPlannedCreateDrawer(false)}
        onSuccess={handlePlannedTransactionCreated}
      />

      <TransactionEditDrawer
        open={Boolean(selectedEditTransaction)}
        transaction={selectedEditTransaction}
        budgetMonthId={budgetMonthId ?? null}
        onClose={() => setSelectedEditTransaction(null)}
        onSuccess={handleTransactionUpdated}
      />

      <PlannedTransactionEditDrawer
        open={Boolean(selectedEditPlanned)}
        transaction={selectedEditPlanned}
        onClose={() => setSelectedEditPlanned(null)}
        onSuccess={handlePlannedTransactionUpdated}
      />

      <DeleteManualTransactionModal
        open={Boolean(selectedDeleteTransaction)}
        transaction={selectedDeleteTransaction}
        onClose={() => setSelectedDeleteTransaction(null)}
        onConfirm={confirmDeleteTransaction}
      />

      <DeletePlannedTransactionModal
        open={Boolean(selectedDeletePlanned)}
        transaction={selectedDeletePlanned}
        onClose={() => setSelectedDeletePlanned(null)}
        onConfirm={confirmDeletePlanned}
      />

      {isLoading ? (
        <Spinner />
      ) : hasError ? (
        <Panel>
          <p className="text-sm text-error">Erro ao carregar os dados do mês.</p>
        </Panel>
      ) : (
        <>
          <StatStrip
            stats={[
              {
                label: "Receitas",
                value: formatCurrency(summary?.incomeExpected),
                hint: `${formatCurrency(summary?.incomePaid)} recebido`,
                progress: ratio(summary?.incomePaid, summary?.incomeExpected),
              },
              {
                label: "Despesas",
                value: formatCurrency(summary?.expenseExpected),
                hint: `${formatCurrency(summary?.expensePaid)} pago`,
                progress: ratio(summary?.expensePaid, summary?.expenseExpected),
              },
              {
                label: "Saldo previsto",
                value: formatCurrency(summary?.totalExpected),
                hint: `${formatCurrency(summary?.totalPaid)} realizado`,
                tone: toneFor(summary?.totalExpected),
              },
              {
                label: "Despesas pendentes",
                value: summary?.pendingExpenseCount ?? "—",
                hint:
                  summary && summary.pendingExpenseCount > 0
                    ? "a pagar neste mês"
                    : "tudo em dia",
                tone:
                  summary && summary.pendingExpenseCount > 0
                    ? "warning"
                    : "default",
              },
            ]}
          />

          <BudgetMonthTransactionsCard
            hasBudgetMonth={hasBudgetMonth}
            transactions={transactions}
            onAdd={() => setShowManualCreateDrawer(true)}
            onEdit={handleEditTransaction}
            onPay={handlePayTransaction}
            onDelete={handleDeleteTransaction}
            filters={budgetMonthFilters}
            onFiltersChange={setBudgetMonthFilters}
          />

          <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <PlannedTransactionsCard
              transactions={plannedTransactions}
              onAdd={() => setShowPlannedCreateDrawer(true)}
              onEdit={handleEditPlanned}
              onDelete={handleDeletePlanned}
              onDeactivate={handleDeactivatePlanned}
              onReactivate={handleReactivatePlanned}
            />
            <NextMonthPreviewCard />
          </div>
        </>
      )}
    </>
  );
}

function ratio(part?: number | null, total?: number | null) {
  if (part == null || !total) return null;
  return part / total;
}

function toneFor(value?: number | null) {
  if (value == null || value === 0) return "default" as const;
  return value > 0 ? ("positive" as const) : ("negative" as const);
}
