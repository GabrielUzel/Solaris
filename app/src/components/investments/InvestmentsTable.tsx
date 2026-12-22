import type { ErrorLike } from "@apollo/client";
import type { Investment } from "../../api/investments/types";
import formatCurrency from "../../utils/formatCurrency";
import formatPercent from "../../utils/formatPercent";
import { assetTypeLabels } from "./labels";
import Button from "../Button";
import { PanelEmpty } from "../Panel";

type Props = {
  investments: Investment[];
  loading: boolean;
  error?: ErrorLike;
  onRetry: () => void;
  onSelect: (investmentId: string) => void;
};

/** Corpo da tabela de posições; o painel e o filtro ficam na página. */
export default function InvestmentsTable({
  investments,
  loading,
  error,
  onRetry,
  onSelect,
}: Props) {
  if (loading && investments.length === 0) {
    return (
      <div className="flex flex-col gap-2 p-4">
        {[0, 1, 2].map((row) => (
          <div
            key={row}
            className="h-9 animate-pulse rounded-md bg-hover-background"
          />
        ))}
      </div>
    );
  }

  if (error && investments.length === 0) {
    return (
      <div className="flex items-center justify-between gap-4 p-4">
        <p className="text-sm text-secondary-text">
          Não foi possível carregar as posições.
        </p>
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Tentar novamente
        </Button>
      </div>
    );
  }

  if (investments.length === 0) {
    return <PanelEmpty>Nenhuma posição encontrada para este filtro.</PanelEmpty>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="data-table">
        <thead>
          <tr>
            <th>Ativo</th>
            <th>Tipo</th>
            <th className="text-right">Investido</th>
            <th className="text-right">Valor atual</th>
            <th className="text-right">Lucro / prejuízo</th>
            <th className="text-right">Status</th>
          </tr>
        </thead>
        <tbody>
          {investments.map((investment) => {
            const closed = investment.status === "closed";

            return (
              <tr
                key={investment.id}
                onClick={() => onSelect(investment.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") onSelect(investment.id);
                }}
                tabIndex={0}
                className={`cursor-pointer ${closed ? "opacity-55" : ""}`}
              >
                <td>
                  <div className="flex min-w-0 items-baseline gap-2">
                    <span className="num font-semibold text-primary-text">
                      {investment.asset.ticker}
                    </span>
                    <span className="truncate text-xs text-tertiary-text">
                      {investment.asset.name}
                    </span>
                  </div>
                </td>
                <td className="text-[13px] text-secondary-text">
                  {assetTypeLabels[investment.asset.assetType]}
                </td>
                <td className="num text-right text-primary-text">
                  {formatCurrency(investment.totalInvestedCents)}
                </td>
                <td className="num text-right text-primary-text">
                  {investment.currentMarketValueCents != null ? (
                    formatCurrency(investment.currentMarketValueCents)
                  ) : (
                    <UnavailableQuote />
                  )}
                </td>
                <td className="text-right">
                  {investment.profitLossCents != null ? (
                    <ProfitLoss investment={investment} />
                  ) : (
                    <UnavailableQuote />
                  )}
                </td>
                <td className="text-right">
                  <span className="inline-flex items-center gap-1.5 text-xs text-secondary-text">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        closed ? "bg-tertiary-text" : "bg-success"
                      }`}
                      aria-hidden="true"
                    />
                    {closed ? "Encerrado" : "Aberto"}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function ProfitLoss({ investment }: { investment: Investment }) {
  const value = investment.profitLossCents ?? 0;
  const colorClass =
    value > 0 ? "text-success" : value < 0 ? "text-error" : "text-primary-text";

  return (
    <span className={`num inline-flex items-baseline gap-2 ${colorClass}`}>
      <span className="font-medium">{formatCurrency(value)}</span>
      <span className="text-xs opacity-80">
        {formatPercent(investment.roiPercent)}
      </span>
    </span>
  );
}

function UnavailableQuote() {
  return (
    <span
      className="text-xs text-tertiary-text"
      title="Cotação indisponível no momento"
    >
      sem cotação
    </span>
  );
}
