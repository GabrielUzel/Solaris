import Button from "../Button";
import Panel, { PanelEmpty } from "../Panel";
import Amount from "../Amount";
import Plus from "../../assets/icons/plus.svg?react";
import Edit from "../../assets/icons/edit.svg?react";
import Trash from "../../assets/icons/trash.svg?react";
import Pause from "../../assets/icons/circle-minus.svg?react";
import Resume from "../../assets/icons/circle-check.svg?react";
import type { PlannedTransaction } from "../../api/types/planned-transaction";

type Props = {
  transactions: PlannedTransaction[];
  onAdd: () => void;
  onEdit: (transaction: PlannedTransaction) => void;
  onDelete: (transaction: PlannedTransaction) => void;
  onDeactivate: (transaction: PlannedTransaction) => void;
  onReactivate: (transaction: PlannedTransaction) => void;
};

export default function PlannedTransactionsCard({
  transactions,
  onAdd,
  onEdit,
  onDelete,
  onDeactivate,
  onReactivate,
}: Props) {
  const activeCount = transactions.filter((t) => t.active).length;

  return (
    <Panel
      flush
      title="Lançamentos planejados"
      description={`${activeCount} ativo${activeCount === 1 ? "" : "s"} de ${transactions.length}`}
      actions={
        <Button variant="secondary" size="sm" onClick={onAdd}>
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Novo planejado
        </Button>
      }
    >
      {transactions.length === 0 ? (
        <PanelEmpty>
          Cadastre receitas e despesas que se repetem todo mês; elas entram
          automaticamente nos próximos meses.
        </PanelEmpty>
      ) : (
        <div className="overflow-x-auto">
          <table className="data-table table-fixed">
            <thead>
              <tr>
                <th className="w-[56px]">Dia</th>
                <th>Descrição</th>
                <th className="w-[150px]">Categoria</th>
                <th className="w-[130px] text-right">Valor</th>
                <th className="w-[112px]">
                  <span className="sr-only">Ações</span>
                </th>
              </tr>
            </thead>

            <tbody>
              {transactions.map((transaction) => (
                <PlannedTransactionRow
                  key={transaction.id}
                  transaction={transaction}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onDeactivate={onDeactivate}
                  onReactivate={onReactivate}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

function PlannedTransactionRow({
  transaction,
  onEdit,
  onDelete,
  onDeactivate,
  onReactivate,
}: {
  transaction: PlannedTransaction;
  onEdit: (transaction: PlannedTransaction) => void;
  onDelete: (transaction: PlannedTransaction) => void;
  onDeactivate: (transaction: PlannedTransaction) => void;
  onReactivate: (transaction: PlannedTransaction) => void;
}) {
  const inactive = !transaction.active;

  return (
    <tr className={inactive ? "opacity-55" : ""}>
      <td className="num text-[13px] text-secondary-text">
        {String(transaction.dayOfMonth).padStart(2, "0")}
      </td>

      <td>
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate font-medium text-primary-text">
            {transaction.description}
          </span>
          {inactive && (
            <span className="shrink-0 rounded border border-primary-border px-1.5 text-[11px] leading-[18px] text-tertiary-text">
              Inativo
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

      <td className="text-right font-medium">
        <Amount value={transaction.amount} type={transaction.type} />
      </td>

      <td>
        <div className="row-actions flex items-center justify-end gap-0.5">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Editar lançamento planejado"
            title="Editar"
            onClick={() => onEdit(transaction)}
          >
            <Edit className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
          </Button>

          {transaction.active ? (
            <Button
              variant="ghost"
              size="icon"
              aria-label="Desativar lançamento planejado"
              title="Desativar (deixa de entrar nos próximos meses)"
              onClick={() => onDeactivate(transaction)}
            >
              <Pause className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="icon"
              aria-label="Reativar lançamento planejado"
              title="Reativar"
              onClick={() => onReactivate(transaction)}
            >
              <Resume className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
            </Button>
          )}

          <Button
            variant="ghost"
            size="icon"
            aria-label="Excluir lançamento planejado"
            title="Excluir"
            onClick={() => onDelete(transaction)}
            className="hover:text-error"
          >
            <Trash className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
          </Button>
        </div>
      </td>
    </tr>
  );
}
