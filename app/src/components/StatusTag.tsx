type Status = "PAID" | "PENDING" | "SKIPPED" | "ACTIVE" | "INACTIVE";

type Props = {
  status: Status;
};

// Ponto colorido + rótulo: leitura rápida em tabelas densas sem competir
// visualmente com os valores.
const config: Record<Status, { label: string; dot: string; text: string }> = {
  PAID: { label: "Pago", dot: "bg-success", text: "text-primary-text" },
  PENDING: { label: "Pendente", dot: "bg-warning", text: "text-primary-text" },
  SKIPPED: {
    label: "Ignorado",
    dot: "bg-tertiary-text",
    text: "text-secondary-text",
  },
  ACTIVE: { label: "Ativo", dot: "bg-success", text: "text-primary-text" },
  INACTIVE: {
    label: "Inativo",
    dot: "bg-tertiary-text",
    text: "text-secondary-text",
  },
};

export default function StatusTag({ status }: Props) {
  const { label, dot, text } = config[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium ${text}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden="true" />
      {label}
    </span>
  );
}
