defmodule SolarisCore.Application.Queries.ListBudgetMonthTransactions do
  alias SolarisCore.Infrastructure.Repositories.BudgetMonthRepo
  alias SolarisCore.Infrastructure.Repositories.TransactionRepo

  @spec execute(String.t(), map()) :: {:ok, [map()]} | {:error, :not_found}
  def execute(budget_month_id, filters \\ %{}) do
    if BudgetMonthRepo.exists?(budget_month_id) do
      {:ok, TransactionRepo.list_by_budget_month(budget_month_id, filters)}
    else
      {:error, :not_found}
    end
  end
end
