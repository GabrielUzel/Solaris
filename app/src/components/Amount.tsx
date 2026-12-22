import type { FinancialType } from "../api/types/common";
import formatCurrency from "../utils/formatCurrency";

type Props = {
  value: number | null | undefined;
  type?: FinancialType;
  className?: string;
  muted?: boolean;
};

/**
 * Valor monetário em fonte tabular. Receitas aparecem em verde com "+";
 * despesas ficam na cor do texto com "−", para que tabelas cheias de
 * gastos não virem um bloco vermelho.
 */
export default function Amount({
  value,
  type,
  className = "",
  muted = false,
}: Props) {
  const sign = type === "INCOME" ? "+" : type === "EXPENSE" ? "−" : "";
  const tone = muted
    ? "text-tertiary-text line-through decoration-tertiary-text/60"
    : type === "INCOME"
      ? "text-success"
      : "text-primary-text";

  return (
    <span className={`num whitespace-nowrap ${tone} ${className}`}>
      {sign && <span className="mr-0.5 opacity-70">{sign}</span>}
      {formatCurrency(value)}
    </span>
  );
}
