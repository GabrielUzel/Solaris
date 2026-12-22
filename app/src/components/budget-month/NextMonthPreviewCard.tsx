import Button from "../Button";
import Panel, { PanelEmpty } from "../Panel";
import { useNextUnopenedBudgetMonth } from "../../hooks/use-next-unopened-budget-month";
import { useBudgetMonthPreview } from "../../hooks/use-budget-month-preview";
import formatMonthYear from "../../utils/formatMonthYear";
import NextMonthPreviewSummary from "./NextMonthPreviewSummary";
import NextMonthPreviewTransactionsCompact from "./NextMonthPreviewTransactionsCompact";

const skeleton = (
  <div className="flex flex-col gap-3 p-4">
    <div className="h-4 w-48 animate-pulse rounded bg-hover-background" />
    <div className="h-32 animate-pulse rounded-lg bg-hover-background" />
  </div>
);

export default function NextMonthPreviewCard() {
  const {
    data: reference,
    loading: referenceLoading,
    error: referenceError,
    refetch: refetchReference,
  } = useNextUnopenedBudgetMonth();

  const {
    preview,
    loading: previewLoading,
    error: previewError,
    refetch: refetchPreview,
  } = useBudgetMonthPreview(reference?.year, reference?.month);

  const showSkeleton =
    (referenceLoading && !reference) ||
    (Boolean(reference) && previewLoading && !preview);

  function handleRetry() {
    void refetchReference();
    if (reference) {
      void refetchPreview();
    }
  }

  return (
    <Panel
      flush
      className="h-full"
      bodyClassName="flex min-h-0 flex-1 flex-col"
      title="Próximo mês"
      description={
        preview
          ? formatMonthYear(preview.referenceYear, preview.referenceMonth)
          : undefined
      }
    >
      {showSkeleton ? (
        skeleton
      ) : referenceError || previewError ? (
        <div className="flex flex-col items-start gap-3 p-4">
          <p className="text-sm text-secondary-text">
            Não foi possível carregar a prévia do próximo mês.
          </p>
          <Button variant="secondary" size="sm" onClick={handleRetry}>
            Tentar novamente
          </Button>
        </div>
      ) : reference === null ? (
        <PanelEmpty>Nenhum lançamento planejado para o próximo mês.</PanelEmpty>
      ) : preview ? (
        <>
          <NextMonthPreviewSummary summary={preview.summary} />
          {preview.transactions.length === 0 ? (
            <PanelEmpty>Nenhum lançamento planejado para este mês.</PanelEmpty>
          ) : (
            <NextMonthPreviewTransactionsCompact
              transactions={preview.transactions}
            />
          )}
        </>
      ) : (
        skeleton
      )}
    </Panel>
  );
}
