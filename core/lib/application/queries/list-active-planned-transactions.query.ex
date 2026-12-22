defmodule SolarisCore.Application.Queries.ListActivePlannedTransactions do
  alias SolarisCore.Infrastructure.Repositories.PlannedTransactionRepo

  @spec execute() :: {:ok, [map()]}
  def execute, do: {:ok, PlannedTransactionRepo.list_active_with_category()}
end
