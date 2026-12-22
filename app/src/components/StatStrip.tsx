import { ReactNode } from "react";

export type Stat = {
  label: string;
  value: ReactNode;
  /** Linha secundária: comparação, meta ou contexto. */
  hint?: ReactNode;
  tone?: "default" | "positive" | "negative" | "warning";
  /** Progresso 0–1 exibido como barra fina sob o valor. */
  progress?: number | null;
};

const toneClasses: Record<NonNullable<Stat["tone"]>, string> = {
  default: "text-primary-text",
  positive: "text-success",
  negative: "text-error",
  warning: "text-warning",
};

/**
 * Faixa de indicadores numa única superfície, separados por divisórias:
 * mais compacta e escaneável que cartões soltos.
 */
export default function StatStrip({
  stats,
  loading = false,
}: {
  stats: Stat[];
  loading?: boolean;
}) {
  return (
    <div
      className="grid divide-x divide-primary-border overflow-hidden rounded-xl border border-primary-border bg-card-background"
      style={{
        gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))`,
      }}
    >
      {stats.map((stat) => (
        <div key={stat.label} className="flex min-w-0 flex-col gap-1 px-4 py-3.5">
          <span className="truncate text-xs text-secondary-text">
            {stat.label}
          </span>
          {loading ? (
            <span className="my-1 h-5 w-28 animate-pulse rounded bg-hover-background" />
          ) : (
            <span
              className={`num truncate text-lg leading-7 font-semibold ${
                toneClasses[stat.tone ?? "default"]
              }`}
            >
              {stat.value}
            </span>
          )}
          {stat.progress != null && !loading && (
            <div className="h-1 w-full overflow-hidden rounded-full bg-hover-background">
              <div
                className="h-full rounded-full bg-primary-text/60"
                style={{
                  width: `${Math.min(Math.max(stat.progress, 0), 1) * 100}%`,
                }}
              />
            </div>
          )}
          {stat.hint != null && (
            <span className="truncate text-xs text-tertiary-text">
              {stat.hint}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
