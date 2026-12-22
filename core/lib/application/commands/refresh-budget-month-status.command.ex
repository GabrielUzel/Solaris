defmodule SolarisCore.Application.Commands.RefreshBudgetMonthStatus do
  alias SolarisCore.Finance.Domain.BudgetMonth
  alias SolarisCore.Infrastructure.Clock
  alias SolarisCore.Infrastructure.Repositories.BudgetMonthRepo

  @spec execute(BudgetMonth.t()) :: {:ok, BudgetMonth.t()} | {:error, term()}
  def execute(%BudgetMonth{} = budget_month) do
    reconciled = BudgetMonth.reconcile_status(budget_month, Clock.today())

    if reconciled.status != budget_month.status do
      BudgetMonthRepo.update_status(reconciled.id, reconciled.status)
    else
      {:ok, budget_month}
    end
  end

  @doc "Reconcilia todos os meses ainda não fechados (ex: meses que expiraram)."
  @spec execute_all_open() :: :ok
  def execute_all_open do
    (BudgetMonthRepo.list_by_status(:ongoing) ++ BudgetMonthRepo.list_by_status(:pending))
    |> Enum.each(&execute/1)
  end

  @doc "Reconcilia os meses informados por id, ignorando ids nulos ou inexistentes."
  @spec execute_by_ids([String.t() | nil]) :: :ok
  def execute_by_ids(ids) do
    ids
    |> Enum.reject(&is_nil/1)
    |> Enum.uniq()
    |> Enum.each(fn id ->
      with {:ok, budget_month} <- BudgetMonthRepo.get(id), do: execute(budget_month)
    end)
  end
end
