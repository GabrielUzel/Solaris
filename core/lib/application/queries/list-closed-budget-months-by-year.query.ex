defmodule SolarisCore.Application.Queries.ListClosedBudgetMonthsByYear do
  alias SolarisCore.Infrastructure.Repositories.BudgetMonthRepo
  alias SolarisCore.Infrastructure.Repositories.TransactionRepo

  @spec execute(integer()) :: {:ok, [map()]}
  def execute(year) do
    months = BudgetMonthRepo.list_closed_by_year(year)

    grouped_transactions =
      months
      |> Enum.map(& &1.id)
      |> TransactionRepo.list_report_rows()
      |> Enum.group_by(& &1.budget_month_id)

    report =
      Enum.map(months, fn budget_month ->
        month_transactions = Map.get(grouped_transactions, budget_month.id, [])
        income_total = sum_paid_by(month_transactions, :income)
        expense_total = sum_paid_by(month_transactions, :expense)

        %{
          id: budget_month.id,
          reference_year: budget_month.reference_year,
          reference_month: budget_month.reference_month,
          income_total: income_total,
          expense_total: expense_total,
          balance: income_total - expense_total,
          transaction_count: length(month_transactions),
          transactions: month_transactions
        }
      end)

    {:ok, report}
  end

  defp sum_paid_by(transactions, type) do
    transactions
    |> Enum.filter(&(&1.type == type and &1.status == :paid))
    |> Enum.reduce(0, fn tx, acc -> (tx.actual_amount || 0) + acc end)
  end
end
