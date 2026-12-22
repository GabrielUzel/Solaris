import type { PaymentMethod } from "../../api/types/common";

export const paymentMethodLabels: Record<PaymentMethod, string> = {
  PIX: "Pix",
  BANK_TRANSFER: "Transferência bancária",
  BOLETO: "Boleto",
  CREDIT_CARD: "Cartão de crédito",
  DEBIT_CARD: "Cartão de débito",
};

export const paymentMethodChartColors: Record<PaymentMethod, string> = {
  PIX: "var(--color-chart-line-1)",
  BANK_TRANSFER: "var(--color-chart-line-2)",
  BOLETO: "var(--color-chart-line-3)",
  CREDIT_CARD: "var(--color-chart-line-4)",
  DEBIT_CARD: "var(--color-chart-line-5)",
};

export const CATEGORY_FALLBACK_COLORS = [
  "var(--color-chart-line-1)",
  "var(--color-chart-line-2)",
  "var(--color-chart-line-3)",
  "var(--color-chart-line-4)",
  "var(--color-chart-line-5)",
  "var(--color-chart-line-6)",
];
