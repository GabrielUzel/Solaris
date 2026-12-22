defmodule SolarisCore.Application.Commands.UpdateCategory do
  alias SolarisCore.Finance.Domain.Category
  alias SolarisCore.Infrastructure.Repositories.CategoryRepo
  alias SolarisCore.Infrastructure.Repositories.PlannedTransactionRepo
  alias SolarisCore.Infrastructure.Repositories.TransactionRepo

  @spec execute(String.t(), map()) :: {:ok, Category.t()} | {:error, term()}
  def execute(id, attrs) do
    with {:ok, existing} <- CategoryRepo.get(id),
         :ok <- ensure_type_change_allowed(existing, attrs),
         merged <- Map.merge(Map.from_struct(existing), attrs),
         {:ok, updated} <- Category.new(merged) do
      CategoryRepo.update(updated)
    end
  end

  # Trocar receita <-> despesa deixaria lançamentos e recorrências já
  # vinculados com tipo divergente da categoria.
  defp ensure_type_change_allowed(%Category{type: current_type, id: id}, %{type: new_type})
       when not is_nil(new_type) and new_type != current_type do
    if TransactionRepo.category_in_use?(id) or PlannedTransactionRepo.category_in_use?(id),
      do: {:error, :category_type_change_not_allowed},
      else: :ok
  end

  defp ensure_type_change_allowed(_existing, _attrs), do: :ok
end
