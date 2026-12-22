defmodule SolarisCore.Application.Queries.GetBudgetMonthByReference do
  alias SolarisCore.Finance.Domain.BudgetMonth
  alias SolarisCore.Infrastructure.Clock
  alias SolarisCore.Infrastructure.Repositories.BudgetMonthRepo

  # Leitura pura: o status é reconciliado apenas em memória. A persistência
  # do status fica a cargo dos commands (ex: EnsureCurrentBudgetMonth).
  @spec execute(integer(), integer()) :: {:ok, BudgetMonth.t()} | {:error, :not_found}
  def execute(year, month) do
    with {:ok, budget_month} <- BudgetMonthRepo.get_by_reference(year, month) do
      {:ok, BudgetMonth.reconcile_status(budget_month, Clock.today())}
    end
  end
end
