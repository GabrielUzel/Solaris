import { useEffect, useState } from "react";
import Button from "../components/Button";
import Spinner from "../components/Spinner";
import StatusTag from "../components/StatusTag";
import PageHeader from "../components/PageHeader";
import Panel, { PanelEmpty } from "../components/Panel";
import Amount from "../components/Amount";
import { useToast } from "../components/Toast";
import { getBank } from "../utils/banks";
import CreditCardDrawer from "../components/cards/CreditCardDrawer";
import DeactivateCreditCardModal from "../components/cards/DeactivateCreditCardModal";
import DeactivatedCardsDrawer from "../components/cards/DeactivatedCardsDrawer";
import {
  useDeactivateCreditCard,
  useGetCreditCardInvoices,
  useListCreditCards,
} from "../hooks/credit-card";
import type {
  CreditCard,
  CreditCardInvoice,
  CreditCardInvoiceStatus,
} from "../api/types/credit-card";
import formatCurrency from "../utils/formatCurrency";

export default function Cards() {
  const { data, loading, error, refetch } = useListCreditCards();
  const [deactivateCreditCard, { loading: deactivating }] =
    useDeactivateCreditCard();
  const { showToast } = useToast();

  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [editingCard, setEditingCard] = useState<CreditCard | null | "new">(
    null,
  );
  const [deactivatingCard, setDeactivatingCard] = useState<CreditCard | null>(
    null,
  );
  const [showDeactivatedDrawer, setShowDeactivatedDrawer] = useState(false);

  const cards = data?.listCreditCards ?? [];
  const activeCards = cards.filter((card) => card.active);
  const inactiveCards = cards.filter((card) => !card.active);
  const selectedCard = activeCards.find((c) => c.id === selectedCardId) ?? null;

  useEffect(() => {
    const actives = data?.listCreditCards?.filter((c) => c.active) ?? [];
    if (actives.length === 0) {
      setSelectedCardId(null);
      return;
    }
    if (
      selectedCardId === null ||
      !actives.some((c) => c.id === selectedCardId)
    ) {
      setSelectedCardId(actives[0].id);
    }
  }, [data, selectedCardId]);

  async function handleDeactivate() {
    if (!deactivatingCard) return;

    try {
      await deactivateCreditCard({
        variables: { id: deactivatingCard.id },
      });
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Não foi possível desativar o cartão.",
      );
      return;
    }

    setDeactivatingCard(null);
  }

  return (
    <>
      <PageHeader
        title="Cartões"
        meta={
          !loading && !error ? (
            <span>
              {activeCards.length} ativo{activeCards.length === 1 ? "" : "s"}
            </span>
          ) : null
        }
        actions={
          <>
            {!loading && !error && inactiveCards.length > 0 && (
              <Button
                variant="ghost"
                onClick={() => setShowDeactivatedDrawer(true)}
              >
                Desativados ({inactiveCards.length})
              </Button>
            )}
            <Button onClick={() => setEditingCard("new")}>Novo cartão</Button>
          </>
        }
      />

      {loading ? (
        <Spinner />
      ) : error ? (
        <Panel>
          <p className="text-sm text-error">Erro ao carregar os cartões.</p>
        </Panel>
      ) : activeCards.length === 0 ? (
        <Panel flush>
          <PanelEmpty>
            Nenhum cartão ativo. Cadastre um cartão para acompanhar as faturas.
          </PanelEmpty>
        </Panel>
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
          <Panel flush title="Cartões ativos">
            <ul className="divide-y divide-primary-border">
              {activeCards.map((card) => (
                <li key={card.id}>
                  <CardListItem
                    card={card}
                    selected={selectedCardId === card.id}
                    onSelect={() => setSelectedCardId(card.id)}
                  />
                </li>
              ))}
            </ul>
          </Panel>

          {selectedCard && (
            <SelectedCardInvoiceInfo
              card={selectedCard}
              onEdit={() => setEditingCard(selectedCard)}
              onDeactivate={() => setDeactivatingCard(selectedCard)}
            />
          )}
        </div>
      )}

      <CreditCardDrawer
        open={editingCard !== null}
        card={editingCard === "new" ? null : editingCard}
        onClose={() => setEditingCard(null)}
        onSuccess={() => {
          void refetch();
        }}
      />

      <DeactivateCreditCardModal
        open={deactivatingCard !== null}
        card={deactivatingCard}
        onClose={() => setDeactivatingCard(null)}
        onConfirm={handleDeactivate}
        loading={deactivating}
      />

      <DeactivatedCardsDrawer
        open={showDeactivatedDrawer}
        onClose={() => setShowDeactivatedDrawer(false)}
        cards={inactiveCards}
      />
    </>
  );
}

function BankBadge({ bank }: { bank: string }) {
  const info = getBank(bank);
  const { Logo } = info;

  return (
    <span
      className="flex h-7 w-10 shrink-0 items-center justify-center rounded-md"
      style={{ backgroundColor: info.primaryColor }}
      aria-hidden="true"
    >
      <Logo
        className="h-4 w-4 text-white"
        style={info.logoColor ? { color: info.logoColor } : undefined}
      />
    </span>
  );
}

function CardListItem({
  card,
  selected,
  onSelect,
}: {
  card: CreditCard;
  selected: boolean;
  onSelect: () => void;
}) {
  const info = getBank(card.bank);
  const openTotal = card.currentInvoice?.openTotal;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={selected ? "true" : undefined}
      className={[
        "flex w-full items-center gap-3 px-4 py-3 text-left transition-colors",
        selected
          ? "bg-hover-background shadow-[inset_2px_0_0_var(--button-background)]"
          : "hover:bg-hover-background/50",
      ].join(" ")}
    >
      <BankBadge bank={card.bank} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-sm font-medium text-primary-text">
            {card.name}
          </span>
          {card.hasOverdueInvoice && (
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full bg-error"
              title="Fatura vencida em aberto"
            />
          )}
        </span>
        <span className="truncate text-xs text-tertiary-text">
          {info.name} · fecha {card.closingDay} · vence {card.dueDay}
        </span>
      </span>
      {openTotal != null && openTotal > 0 && (
        <span className="num shrink-0 text-xs text-secondary-text">
          {formatCurrency(openTotal)}
        </span>
      )}
    </button>
  );
}

function SelectedCardInvoiceInfo({
  card,
  onEdit,
  onDeactivate,
}: {
  card: CreditCard;
  onEdit: () => void;
  onDeactivate: () => void;
}) {
  const { data, loading, error, refetch } = useGetCreditCardInvoices(card.id);

  const currentInvoice = data?.getCreditCardInvoices.currentInvoice ?? null;
  const futureInvoices = data?.getCreditCardInvoices.futureInvoices ?? [];
  const isEmpty = !currentInvoice && futureInvoices.length === 0;
  const bank = getBank(card.bank);

  return (
    <Panel
      flush
      title={card.name}
      description={`${bank.name} · fecha dia ${card.closingDay} · vence dia ${card.dueDay}`}
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={onEdit}>
            Editar
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onDeactivate}
            className="hover:text-error"
          >
            Desativar
          </Button>
        </>
      }
    >
      {loading ? (
        <Spinner />
      ) : error ? (
        <div className="flex items-center justify-between gap-4 p-4 text-sm text-error">
          <span>Erro ao carregar as faturas.</span>
          <Button variant="secondary" size="sm" onClick={() => refetch()}>
            Tentar novamente
          </Button>
        </div>
      ) : isEmpty ? (
        <PanelEmpty>Nenhuma fatura com lançamentos para este cartão.</PanelEmpty>
      ) : (
        <div className="flex flex-col">
          {card.hasOverdueInvoice && currentInvoice && (
            <div className="border-b border-[var(--error-border)] bg-[var(--error-background)] px-4 py-2.5 text-sm text-[var(--error-text)]">
              Fatura em aberto vencida em {formatDate(currentInvoice.dueDate)}.
            </div>
          )}

          {currentInvoice && (
            <InvoiceSection
              invoice={currentInvoice}
              label="Fatura atual"
              defaultOpen
            />
          )}

          {futureInvoices.map((invoice) => (
            <InvoiceSection
              key={`${invoice.periodStart}-${invoice.periodEnd}`}
              invoice={invoice}
              label="Próxima"
            />
          ))}
        </div>
      )}
    </Panel>
  );
}

function InvoiceSection({
  invoice,
  label,
  defaultOpen = false,
}: {
  invoice: CreditCardInvoice;
  label: string;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="border-b border-primary-border last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="grid w-full grid-cols-[16px_minmax(0,1.6fr)_repeat(3,minmax(0,1fr))] items-center gap-4 px-4 py-3 text-left transition-colors hover:bg-hover-background/50"
      >
        <svg
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
          className={`h-4 w-4 text-tertiary-text transition-transform ${
            open ? "rotate-90" : ""
          }`}
        >
          <path
            d="M7.5 5l5 5-5 5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        <span className="flex min-w-0 flex-col">
          <span className="flex items-center gap-2">
            <span className="truncate text-sm font-semibold text-primary-text">
              {getMonthName(invoice.periodStart)}
            </span>
            <span className="text-xs text-tertiary-text">{label}</span>
            <InvoiceStatusPill status={invoice.status} />
          </span>
          <span className="truncate text-xs text-tertiary-text">
            {formatDate(invoice.periodStart)} a {formatDate(invoice.periodEnd)}{" "}
            · vence {formatDate(invoice.dueDate)}
          </span>
        </span>

        <TotalColumn label="Total" value={invoice.total} />
        <TotalColumn label="Pago" value={invoice.paidTotal} />
        <TotalColumn label="Em aberto" value={invoice.openTotal} />
      </button>

      {open && (
        <div className="overflow-x-auto border-t border-primary-border">
          <table className="data-table table-fixed">
            <thead>
              <tr>
                <th className="w-[76px]">Data</th>
                <th>Descrição</th>
                <th className="w-[160px]">Categoria</th>
                <th className="w-[100px]">Status</th>
                <th className="w-[130px] text-right">Valor</th>
              </tr>
            </thead>
            <tbody>
              {invoice.entries.map((entry) => (
                <tr key={entry.transactionId}>
                  <td className="num text-[13px] text-secondary-text">
                    {formatShortDate(entry.occurredOn)}
                  </td>
                  <td>
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="truncate font-medium text-primary-text">
                        {entry.description}
                      </span>
                      {entry.installmentNumber && entry.installmentsTotal ? (
                        <span className="num shrink-0 text-xs text-tertiary-text">
                          {entry.installmentNumber}/{entry.installmentsTotal}
                        </span>
                      ) : null}
                    </span>
                  </td>
                  <td>
                    <span className="flex min-w-0 items-center gap-2 text-[13px] text-secondary-text">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{
                          backgroundColor:
                            entry.categoryColor ?? "var(--tertiary-text)",
                        }}
                        aria-hidden="true"
                      />
                      <span className="truncate">
                        {entry.categoryName ?? "Sem categoria"}
                      </span>
                    </span>
                  </td>
                  <td>
                    <StatusTag
                      status={
                        entry.status === "EXPECTED" ? "PENDING" : entry.status
                      }
                    />
                  </td>
                  <td className="text-right font-medium">
                    <Amount
                      value={entry.amount}
                      muted={entry.status === "SKIPPED"}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function TotalColumn({ label, value }: { label: string; value: number }) {
  return (
    <span className="flex min-w-0 flex-col">
      <span className="text-[11px] text-tertiary-text">{label}</span>
      <span className="num truncate text-[13px] font-medium text-primary-text">
        {formatCurrency(value)}
      </span>
    </span>
  );
}

function InvoiceStatusPill({ status }: { status: CreditCardInvoiceStatus }) {
  if (status === "EMPTY") return null;

  const config = {
    OPEN: { label: "Aberta", dot: "bg-warning" },
    CLOSED: { label: "Fechada", dot: "bg-tertiary-text" },
  } as const;

  const { label, dot } = config[status];

  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-secondary-text">
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden="true" />
      {label}
    </span>
  );
}

function getMonthName(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  const name = date.toLocaleDateString("pt-BR", { month: "long" });
  return name.charAt(0).toUpperCase() + name.slice(1);
}

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("pt-BR");
}

function formatShortDate(iso: string) {
  const [, month, day] = iso.slice(0, 10).split("-");
  return `${day}/${month}`;
}
