import type { BudgetMonthTransaction } from "../../api/types/budget-month";
import type { PaymentMethod } from "../../api/types/common";
import Amount from "../Amount";

type Props = {
  transactions: BudgetMonthTransaction[];
};

const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  PIX: "Pix",
  BANK_TRANSFER: "Transferência",
  BOLETO: "Boleto",
  CREDIT_CARD: "Cartão de crédito",
  DEBIT_CARD: "Cartão de débito",
};

export default function ClosedMonthTransactionsTable({
  transactions,
}: Props) {
  return (
    <div className="overflow-x-auto">
      <table className="data-table table-fixed">
        <thead>
          <tr>
            <th className="w-[76px]">Data</th>
            <th>Descrição</th>
            <th className="w-[170px]">Categoria</th>
            <th className="w-[150px]">Pagamento</th>
            <th className="w-[96px]">Origem</th>
            <th className="w-[140px] text-right">Valor</th>
          </tr>
        </thead>

        <tbody>
          {transactions.map((transaction) => {
            const displayAmount =
              transaction.actualAmount ?? transaction.expectedAmount;

            return (
              <tr key={transaction.id}>
                <td className="num text-[13px] text-secondary-text">
                  {formatShortDate(transaction.occurredOn)}
                </td>

                <td>
                  <span className="block truncate font-medium text-primary-text">
                    {transaction.description}
                  </span>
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
                    <span className="truncate">
                      {transaction.categoryName ?? "—"}
                    </span>
                  </span>
                </td>

                <td className="text-[13px] text-secondary-text">
                  {PAYMENT_METHOD_LABELS[transaction.paymentMethod] ??
                    transaction.paymentMethod}
                </td>

                <td className="text-[13px] text-secondary-text">
                  {transaction.origin === "PLANNED" ? "Planejado" : "Avulso"}
                </td>

                <td className="text-right font-medium">
                  <Amount
                    value={displayAmount}
                    type={transaction.type}
                    muted={transaction.status === "SKIPPED"}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function formatShortDate(value: string) {
  const [, month, day] = value.slice(0, 10).split("-");
  return `${day}/${month}`;
}
