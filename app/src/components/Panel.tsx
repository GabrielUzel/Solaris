import { ReactNode } from "react";

type Props = {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  /** Sem padding no corpo: para tabelas que encostam nas bordas. */
  flush?: boolean;
};

/**
 * Superfície padrão das páginas: borda fina, sem sombra, cabeçalho opcional
 * com título, descrição curta e ações alinhadas à direita.
 */
export default function Panel({
  title,
  description,
  actions,
  children,
  className = "",
  bodyClassName = "",
  flush = false,
}: Props) {
  const hasHeader = title != null || actions != null;

  return (
    <section
      className={`flex min-w-0 flex-col rounded-xl border border-primary-border bg-card-background ${className}`}
    >
      {hasHeader && (
        <header className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-primary-border px-4 py-2.5">
          <div className="flex min-w-0 items-baseline gap-2">
            {title != null && (
              <h2 className="truncate text-sm font-semibold text-primary-text">
                {title}
              </h2>
            )}
            {description != null && (
              <span className="truncate text-xs text-tertiary-text">
                {description}
              </span>
            )}
          </div>
          {actions != null && (
            <div className="flex items-center gap-2">{actions}</div>
          )}
        </header>
      )}
      <div className={`${flush ? "" : "p-4"} min-w-0 ${bodyClassName}`}>
        {children}
      </div>
    </section>
  );
}

export function PanelEmpty({ children }: { children: ReactNode }) {
  return (
    <div className="px-4 py-10 text-center text-sm text-tertiary-text">
      {children}
    </div>
  );
}
