type Props = {
  message?: string;
};

export default function AnalyticsEmptyState({
  message = "Nenhum dado financeiro no período selecionado.",
}: Props) {
  return (
    <div className="flex min-h-40 items-center justify-center px-4 py-6 text-center text-sm text-tertiary-text">
      {message}
    </div>
  );
}
