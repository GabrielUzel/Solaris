import { useEffect, useRef, useState } from "react";
import Button from "../Button";
import Dropdown from "../Dropdown";
import DateRangeFilter from "../DateRangeFilter";
import Panel, { PanelEmpty } from "../Panel";
import Amount from "../Amount";
import Edit from "../../assets/icons/edit.svg?react";
import Check from "../../assets/icons/check.svg?react";
import Trash from "../../assets/icons/trash.svg?react";
import StatusTag from "../StatusTag";
import type { BudgetMonthTransaction } from "../../api/types/budget-month";
import type {
  FinancialType,
  TransactionOrigin,
  TransactionStatus,
} from "../../api/types/common";
import TransactionDetailsDrawer from "./TransactionDetailsDrawer";
import type { BudgetMonthTransactionFilters } from "../../api/types/budget-month";

type Props = {
  hasBudgetMonth: boolean;
  transactions: BudgetMonthTransaction[];
  onAdd: () => void;
  onEdit?: (transaction: BudgetMonthTransaction) => void;
  onPay?: (transaction: BudgetMonthTransaction) => void;
  onDelete?: (transaction: BudgetMonthTransaction) => void;
  filters: BudgetMonthTransactionFilters;
  onFiltersChange: (filters: BudgetMonthTransactionFilters) => void;
};

export default function BudgetMonthTransactionsCard({
  hasBudgetMonth,
  transactions,
  onAdd,
  onEdit,
  onPay,
  onDelete,
  filters,
  onFiltersChange,
}: Props) {
  const [selectedTransaction, setSelectedTransaction] =
    useState<BudgetMonthTransaction | null>(null);

  const [nameDraft, setNameDraft] = useState(filters.name ?? "");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setNameDraft(filters.name ?? "");
  }, [filters.name]);

  function handleNameDraftChange(value: string) {
    setNameDraft(value);

    if (debounceRef.current) clearTimeout(debounceRef.current);

    debounceRef.current = setTimeout(() => {
      onFiltersChange({ ...filters, name: value || null });
    }, 300);
  }

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  // "/" foca a busca, como em editores e ferramentas de linha de comando.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "/" || event.ctrlKey || event.metaKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (["INPUT", "TEXTAREA"].includes(target.tagName) ||
          target.isContentEditable)
      )
        return;
      if (document.querySelector("[data-overlay]")) return;

      event.preventDefault();
      searchRef.current?.focus();
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const hasActiveFilters = Boolean(
    filters.name ||
      filters.origin ||
      filters.categoryType ||
      filters.startDate ||
      filters.endDate,
  );

  const totals = transactions.reduce(
    (acc, t) => {
      if (t.status === "SKIPPED") return acc;
      const amount = t.actualAmount ?? t.expectedAmount;
      return t.type === "INCOME"
        ? { ...acc, income: acc.income + amount }
        : { ...acc, expense: acc.expense + amount };
    },
    { income: 0, expense: 0 },
  );

  return (
    <>
      <Panel
        flush
        title="Lançamentos"
        description={
          hasBudgetMonth
            ? `${transactions.length} ${transactions.length === 1 ? "item" : "itens"}${
                hasActiveFilters ? " · filtrado" : ""
              }`
            : undefined
        }
        actions={
          hasActiveFilters ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setNameDraft("");
                onFiltersChange({});
              }}
            >
              Limpar filtros
            </Button>
          ) : null
        }
      >
        <div className="grid grid-cols-1 gap-2 border-b border-primary-border px-4 py-3 md:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
          <div className="relative">
            <input
              ref={searchRef}
              className="field w-full pr-8"
              placeholder="Buscar por descrição"
              aria-label="Buscar por descrição"
              value={nameDraft}
              onChange={(e) => handleNameDraftChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") e.currentTarget.blur();
              }}
            />
            <span className="kbd pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2">
              /
            </span>
          </div>

          <Dropdown
            label="Origem"
            placeholder="Origem"
            value={filters.origin ?? ""}
            onChange={(value) =>
              onFiltersChange({
                ...filters,
                origin: (value as TransactionOrigin) || null,
              })
            }
            options={[
              { label: "Todas as origens", value: "" },
              { label: "Avulso", value: "MANUAL" },
              { label: "Planejado", value: "PLANNED" },
            ]}
          />

          <Dropdown
            label="Tipo"
            placeholder="Tipo"
            value={filters.categoryType ?? ""}
            onChange={(value) =>
              onFiltersChange({
                ...filters,
                categoryType: (value as FinancialType) || null,
              })
            }
            options={[
              { label: "Receitas e despesas", value: "" },
              { label: "Receitas", value: "INCOME" },
              { label: "Despesas", value: "EXPENSE" },
            ]}
          />

          <DateRangeFilter
            startDate={filters.startDate}
            endDate={filters.endDate}
            onChange={({ startDate, endDate }) =>
              onFiltersChange({ ...filters, startDate, endDate })
            }
          />
        </div>

        {!hasBudgetMonth ? (
          <PanelEmpty>Nenhum mês atual foi aberto ainda.</PanelEmpty>
        ) : transactions.length === 0 ? (
          <PanelEmpty>
            {hasActiveFilters ? (
              "Nenhum lançamento corresponde aos filtros."
            ) : (
              <span className="inline-flex items-center gap-3">
                Nenhum lançamento neste mês.
                <Button variant="secondary" size="sm" onClick={onAdd}>
                  Adicionar lançamento
                </Button>
              </span>
            )}
          </PanelEmpty>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table table-fixed">
              <thead>
                <tr>
                  <th className="w-[76px]">Data</th>
                  <th>Descrição</th>
                  <th className="w-[170px]">Categoria</th>
                  <th className="w-[104px]">Status</th>
                  <th className="w-[140px] text-right">Valor</th>
                  <th className="w-[116px]">
                    <span className="sr-only">Ações</span>
                  </th>
                </tr>
              </thead>

              <tbody>
                {transactions.map((transaction) => (
                  <TransactionRow
                    key={transaction.id}
                    transaction={transaction}
                    onEdit={onEdit}
                    onPay={onPay}
                    onDelete={onDelete}
                    onOpenDetails={setSelectedTransaction}
                  />
                ))}
              </tbody>

              <tfoot>
                <tr className="border-t border-primary-border text-xs text-tertiary-text">
                  <td className="py-2.5 pl-4" colSpan={4}>
                    Totais exibidos, sem ignorados
                  </td>
                  <td className="px-3 py-2.5 text-right text-[13px]">
                    <div className="flex flex-col items-end gap-0.5">
                      <Amount value={totals.income} type="INCOME" />
                      <Amount value={totals.expense} type="EXPENSE" />
                    </div>
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </Panel>

      <TransactionDetailsDrawer
        open={Boolean(selectedTransaction)}
        transaction={selectedTransaction}
        onClose={() => setSelectedTransaction(null)}
      />
    </>
  );
}

function TransactionRow({
  transaction,
  onEdit,
  onPay,
  onDelete,
  onOpenDetails,
}: {
  transaction: BudgetMonthTransaction;
  onEdit?: (transaction: BudgetMonthTransaction) => void;
  onPay?: (transaction: BudgetMonthTransaction) => void;
  onDelete?: (transaction: BudgetMonthTransaction) => void;
  onOpenDetails: (transaction: BudgetMonthTransaction) => void;
}) {
  const displayAmount = transaction.actualAmount ?? transaction.expectedAmount;
  const isPlanned = transaction.origin === "PLANNED";
  const isSkipped = transaction.status === "SKIPPED";
  const installment =
    transaction.installmentNumber && transaction.installmentsTotal
      ? `${transaction.installmentNumber}/${transaction.installmentsTotal}`
      : null;

  function handleOpenDetails() {
    onOpenDetails(transaction);
  }

  function stopRowOpen(e: React.MouseEvent) {
    e.stopPropagation();
  }

  return (
    <tr
      className="cursor-pointer"
      onClick={handleOpenDetails}
      tabIndex={0}
      aria-label={`Ver detalhes de ${transaction.description}`}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleOpenDetails();
        }
      }}
    >
      <td className="num text-[13px] text-secondary-text">
        {formatShortDate(transaction.occurredOn)}
      </td>

      <td>
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`truncate font-medium ${
              isSkipped ? "text-secondary-text" : "text-primary-text"
            }`}
          >
            {transaction.description}
          </span>
          {installment && (
            <span className="num shrink-0 text-xs text-tertiary-text">
              {installment}
            </span>
          )}
          {isPlanned && (
            <span className="shrink-0 rounded border border-primary-border px-1.5 text-[11px] leading-[18px] text-tertiary-text">
              Planejado
            </span>
          )}
        </div>
      </td>

      <td>
        <span className="flex min-w-0 items-center gap-2 text-[13px] text-secondary-text">
          <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={{
              backgroundColor:
                transaction.categoryColor ?? "var(--tertiary-text)",
            }}
            aria-hidden="true"
          />
          <span className="truncate">{transaction.categoryName ?? "—"}</span>
        </span>
      </td>

      <td>
        <StatusTag status={toStatusTag(transaction.status)} />
      </td>

      <td className="text-right font-medium">
        <Amount
          value={displayAmount}
          type={transaction.type}
          muted={isSkipped}
        />
      </td>

      <td>
        <div
          className="row-actions flex items-center justify-end gap-0.5"
          onClick={stopRowOpen}
        >
          <Button
            variant="ghost"
            size="icon"
            aria-label="Marcar como pago"
            title={
              transaction.status === "EXPECTED"
                ? "Marcar como pago"
                : "Apenas lançamentos pendentes podem ser pagos"
            }
            onClick={() => onPay?.(transaction)}
            disabled={transaction.status !== "EXPECTED"}
            className="hover:text-success"
          >
            <Check className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
          </Button>

          {!isPlanned && (
            <>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Editar lançamento"
                title="Editar"
                onClick={() => onEdit?.(transaction)}
              >
                <Edit className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
              </Button>

              <Button
                variant="ghost"
                size="icon"
                aria-label="Excluir lançamento"
                title="Excluir"
                onClick={() => onDelete?.(transaction)}
                className="hover:text-error"
              >
                <Trash className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
              </Button>
            </>
          )}
        </div>
      </td>
    </tr>
  );
}

function formatShortDate(value: string) {
  const [, month, day] = value.slice(0, 10).split("-");
  return `${day}/${month}`;
}

function toStatusTag(
  status: TransactionStatus,
): "PAID" | "PENDING" | "SKIPPED" {
  if (status === "PAID") return "PAID";
  if (status === "SKIPPED") return "SKIPPED";
  return "PENDING";
}
