defmodule SolarisCore.Application.Commands.EnsureCurrentBudgetMonth do
  alias SolarisCore.Application.Commands.EnsureBudgetMonthByReference
  alias SolarisCore.Application.Commands.RefreshBudgetMonthStatus
  alias SolarisCore.Infrastructure.Clock

  @spec execute() :: {:ok, term()} | {:error, term()}
  def execute do
    today = Clock.today()

    with {:ok, budget_month} <- EnsureBudgetMonthByReference.execute(today.year, today.month) do
      # Meses anteriores que expiraram enquanto o app estava fechado também
      # precisam migrar para pendente/fechado.
      RefreshBudgetMonthStatus.execute_all_open()
      {:ok, budget_month}
    end
  end
end
