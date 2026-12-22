import Button from "../Button";
import type { PlannedTransaction } from "../../api/types/planned-transaction";

type Props = {
  open: boolean;
  transaction: PlannedTransaction | null;
  onClose: () => void;
  onConfirm: () => void;
  loading?: boolean;
};

export default function DeletePlannedTransactionModal({
  open,
  transaction,
  onClose,
  onConfirm,
  loading = false,
}: Props) {
  if (!open || !transaction) return null;

  return (
    <div data-overlay className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <button
        data-overlay-close
        className="absolute inset-0 animate-overlay-fade bg-[var(--overlay-backdrop)]"
        aria-label="Fechar confirmação"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-md animate-modal-pop rounded-2xl border border-primary-border bg-card-background shadow-2xl">
        <div className="flex flex-col gap-4 p-6">
          <div>
            <h2 className="text-base font-semibold text-primary-text">
              Excluir lançamento planejado
            </h2>
            <p className="mt-2 text-sm text-secondary-text">
              Tem certeza que deseja excluir o lançamento planejado{" "}
              <span className="font-medium text-primary-text">
                {transaction.description}
              </span>
              ? Essa ação não pode ser desfeita.
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={onClose}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              type="button"
              onClick={onConfirm}
              disabled={loading}
            >
              Excluir
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
