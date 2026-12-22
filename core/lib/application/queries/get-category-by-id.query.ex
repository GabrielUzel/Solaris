defmodule SolarisCore.Application.Queries.GetCategoryById do
  alias SolarisCore.Finance.Domain.Category
  alias SolarisCore.Infrastructure.Repositories.CategoryRepo

  @spec execute(String.t()) :: {:ok, Category.t()} | {:error, :not_found}
  def execute(id), do: CategoryRepo.get(id)
end
