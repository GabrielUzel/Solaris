defmodule SolarisCore.Application.Queries.GetBudgetMonthPreview do
  alias SolarisCore.Finance.Domain.PlannedTransaction
  alias SolarisCore.Infrastructure.Repositories.BudgetMonthRepo
  alias SolarisCore.Infrastructure.Repositories.PlannedTransactionRepo

  @spec execute(integer(), integer()) :: {:ok, map()}
  def execute(year, month) do
    month_date = Date.new!(year, month, 1)

    # Mesma regra usada na inicialização do mês (PlannedTransaction.applies_to_month?).
    transactions =
      PlannedTransactionRepo.list_active_with_category()
      |> Enum.filter(&PlannedTransaction.started_by_month?(&1.starts_on, month_date))
      |> Enum.sort_by(&{&1.day_of_month, &1.description})
      |> Enum.map(&build_transaction(&1, month_date))

    income_expected = sum_by_type(transactions, :income)
    expense_expected = sum_by_type(transactions, :expense)

    {:ok,
     %{
       reference_year: year,
       reference_month: month,
       exists_as_budget_month: BudgetMonthRepo.exists_by_reference?(year, month),
       transactions: transactions,
       summary: %{
         income_expected: income_expected,
         expense_expected: expense_expected,
         projected_balance: income_expected - expense_expected,
         transaction_count: length(transactions)
       }
     }}
  end

  defp sum_by_type(transactions, type) do
    transactions
    |> Enum.filter(&(&1.type == type))
    |> Enum.reduce(0, &(&1.amount + &2))
  end

  defp build_transaction(row, %Date{} = month_date) do
    day = min(row.day_of_month, Date.days_in_month(month_date))

    %{
      id: row.id,
      planned_transaction_id: row.id,
      description: row.description,
      amount: row.amount,
      type: row.type,
      payment_method: row.payment_method,
      day_of_month: row.day_of_month,
      occurred_on: Date.new!(month_date.year, month_date.month, day),
      category_name: row.category_name,
      category_color: row.category_color
    }
  end
end
