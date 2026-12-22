defmodule SolarisCore.Repo.Migrations.ReconcileBudgetMonthStatuses do
  use Ecto.Migration

  # Corrige os status gravados por 20261026235946_add_budget_month_status,
  # cuja lógica estava invertida (meses atuais/futuros com despesa não paga
  # viravam "pending" e todos os meses passados eram fechados, mesmo com
  # pendências). Aplica a mesma regra de BudgetMonth.reconcile_status/2:
  #
  # - mês já encerrado no calendário: "closed" sem pendências, "pending" com;
  # - mês corrente/futuro: "ongoing", salvo se fechado e sem pendências.
  #
  # Pendência = despesa ainda prevista (status "expected"); despesas
  # ignoradas não bloqueiam o fechamento. Datas são TEXT ISO-8601, então a
  # comparação de strings equivale à comparação de datas. Usa a data local,
  # como o app.

  def up do
    execute("""
    UPDATE budget_months
    SET status = CASE
      WHEN ends_on < date('now', 'localtime') THEN
        CASE WHEN EXISTS (
          SELECT 1 FROM budget_month_transactions t
          WHERE t.budget_month_id = budget_months.id
            AND t.type = 'expense'
            AND t.status = 'expected'
        ) THEN 'pending' ELSE 'closed' END
      ELSE
        CASE WHEN status = 'closed' AND NOT EXISTS (
          SELECT 1 FROM budget_month_transactions t
          WHERE t.budget_month_id = budget_months.id
            AND t.type = 'expense'
            AND t.status = 'expected'
        ) THEN 'closed' ELSE 'ongoing' END
    END
    """)
  end

  # Correção de dados: não há estado anterior confiável para restaurar.
  def down, do: :ok
end
