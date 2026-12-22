import { useApiKeyStatuses } from "../hooks/useSettings";
import ApiKeyField from "../components/settings/ApiKeyField";

import PageHeader from "../components/PageHeader";
import Panel from "../components/Panel";

const shortcuts: { keys: string[]; description: string }[] = [
  { keys: ["Ctrl", "1–6"], description: "Ir para as páginas do menu" },
  { keys: ["Ctrl", ","], description: "Abrir configurações" },
  { keys: ["N"], description: "Novo lançamento (mês atual)" },
  { keys: ["/"], description: "Buscar lançamentos (mês atual)" },
  { keys: ["Esc"], description: "Fechar modal ou painel lateral" },
];

export default function Settings() {
  const { data, loading } = useApiKeyStatuses();

  const brapi = data?.apiKeyStatuses.find((s) => s.provider === "brapi");
  const finnhub = data?.apiKeyStatuses.find((s) => s.provider === "finnhub");

  return (
    <div className="flex w-full max-w-3xl flex-col gap-6">
      <PageHeader title="Configurações" />

      <Panel
        flush
        title="Chaves de API"
        description="Usadas para cotações e indicadores dos investimentos"
      >
        {loading ? (
          <div className="flex flex-col gap-3 p-4">
            <div className="h-16 animate-pulse rounded-lg bg-hover-background" />
            <div className="h-16 animate-pulse rounded-lg bg-hover-background" />
          </div>
        ) : (
          <div className="divide-y divide-primary-border">
            <ApiKeyField
              label="Brapi"
              description="Ações, FIIs e indicadores (CDI, SELIC, IPCA) do mercado brasileiro"
              provider="brapi"
              configured={brapi?.configured ?? false}
            />
            <ApiKeyField
              label="Finnhub"
              description="Ativos do mercado americano"
              provider="finnhub"
              configured={finnhub?.configured ?? false}
            />
          </div>
        )}
      </Panel>

      <Panel flush title="Atalhos de teclado">
        <ul className="divide-y divide-primary-border">
          {shortcuts.map((shortcut) => (
            <li
              key={shortcut.description}
              className="flex h-10 items-center justify-between px-4 text-sm"
            >
              <span className="text-secondary-text">{shortcut.description}</span>
              <span className="flex items-center gap-1">
                {shortcut.keys.map((key) => (
                  <kbd key={key} className="kbd h-5 px-1.5 text-[11px]">
                    {key}
                  </kbd>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
