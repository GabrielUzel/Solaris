defmodule SolarisCore.Application.Queries.GetPlannedTransactionById do
  alias SolarisCore.Infrastructure.Repositories.PlannedTransactionRepo

  @spec execute(String.t()) :: {:ok, map()} | {:error, :not_found}
  def execute(id), do: PlannedTransactionRepo.get_with_category(id)
end
