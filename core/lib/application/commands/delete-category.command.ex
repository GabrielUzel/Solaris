defmodule SolarisCore.Application.Commands.DeleteCategory do
  alias SolarisCore.Infrastructure.Repositories.CategoryRepo
  alias SolarisCore.Infrastructure.Repositories.PlannedTransactionRepo
  alias SolarisCore.Infrastructure.Repositories.TransactionRepo

  @spec execute(String.t()) :: {:ok, term()} | {:error, term()}
  def execute(id) do
    with {:ok, _category} <- CategoryRepo.get(id),
         :ok <- ensure_not_in_use(id) do
      CategoryRepo.delete(id)
    end
  end

  defp ensure_not_in_use(id) do
    if TransactionRepo.category_in_use?(id) or PlannedTransactionRepo.category_in_use?(id),
      do: {:error, :category_in_use},
      else: :ok
  end
end
