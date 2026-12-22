import type { ErrorLike } from "@apollo/client";
import type { PortfolioSummary } from "../../api/investments/types";
import formatCurrency from "../../utils/formatCurrency";
import formatPercent from "../../utils/formatPercent";
import StatStrip from "../StatStrip";
import Panel from "../Panel";
import Button from "../Button";

type Props = {
  summary: PortfolioSummary | null;
  loading: boolean;
  error?: ErrorLike;
  onRetry: () => void;
};

export default function PortfolioSummaryHeader({
  summary,
  loading,
  error,
  onRetry,
}: Props) {
  if (error && !summary) {
    return (
      <Panel>
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-secondary-text">
            Não foi possível carregar o resumo da carteira.
          </p>
          <Button variant="secondary" size="sm" onClick={onRetry}>
            Tentar novamente
          </Button>
        </div>
      </Panel>
    );
  }

  const profitLoss = summary?.totalProfitLossCents ?? null;
  const roiPercent =
    summary && summary.totalInvestedCents > 0 && profitLoss != null
      ? (profitLoss / summary.totalInvestedCents) * 100
      : null;

  return (
    <StatStrip
      loading={loading && !summary}
      stats={[
        {
          label: "Total investido",
          value: formatCurrency(summary?.totalInvestedCents),
        },
        {
          label: "Valor de mercado",
          value: formatCurrency(summary?.totalMarketValueCents),
        },
        {
          label: "Lucro / prejuízo",
          value: formatCurrency(profitLoss),
          tone:
            profitLoss == null || profitLoss === 0
              ? "default"
              : profitLoss > 0
                ? "positive"
                : "negative",
          hint: roiPercent != null ? `${formatPercent(roiPercent)} sobre o custo` : undefined,
        },
      ]}
    />
  );
}
