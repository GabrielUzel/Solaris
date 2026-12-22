defmodule SolarisCore.Application.Queries.GetBudgetMonthSummary do
  alias SolarisCore.Finance.Domain.BudgetMonth
  alias SolarisCore.Infrastructure.Clock
  alias SolarisCore.Infrastructure.Repositories.BudgetMonthRepo

  @spec execute(String.t()) :: {:ok, map()} | {:error, :not_found}
  def execute(budget_month_id) do
    with {:ok, budget_month} <- BudgetMonthRepo.get(budget_month_id) do
      budget_month = BudgetMonth.reconcile_status(budget_month, Clock.today())
      transactions = budget_month.transactions

      # Lançamentos ignorados (skipped) não fazem parte do previsto.
      income_expected = sum_expected_by(transactions, :income)
      income_paid = sum_paid_by(transactions, :income)
      expense_expected = sum_expected_by(transactions, :expense)
      expense_paid = sum_paid_by(transactions, :expense)
      pending_expense_count = length(BudgetMonth.pending_expenses(budget_month))

      {:ok,
       %{
         reference_year: budget_month.reference_year,
         reference_month: budget_month.reference_month,
         income_expected: income_expected,
         income_paid: income_paid,
         expense_expected: expense_expected,
         expense_paid: expense_paid,
         total_expected: income_expected - expense_expected,
         total_paid: income_paid - expense_paid,
         transaction_count: length(transactions),
         is_closed: pending_expense_count == 0,
         pending_expense_count: pending_expense_count,
         status: budget_month.status
       }}
    end
  end

  defp sum_expected_by(transactions, type) do
    transactions
    |> Enum.filter(&(&1.type == type and &1.status != :skipped))
    |> Enum.reduce(0, &(&1.expected_amount + &2))
  end

  defp sum_paid_by(transactions, type) do
    transactions
    |> Enum.filter(&(&1.type == type and &1.status == :paid))
    |> Enum.reduce(0, fn tx, acc -> (tx.actual_amount || 0) + acc end)
  end
end
