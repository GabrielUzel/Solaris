defmodule SolarisCore.Application.Queries.GetCurrentBudgetMonth do
  alias SolarisCore.Application.Queries.GetBudgetMonthByReference
  alias SolarisCore.Infrastructure.Clock

  @spec execute() :: {:ok, map()} | {:error, :not_found}
  def execute do
    today = Clock.today()
    GetBudgetMonthByReference.execute(today.year, today.month)
  end
end
