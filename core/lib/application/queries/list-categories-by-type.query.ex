defmodule SolarisCore.Application.Queries.ListCategoriesByType do
  alias SolarisCore.Infrastructure.Repositories.CategoryRepo

  @spec execute(:income | :expense) :: {:ok, [map()]}
  def execute(type), do: {:ok, CategoryRepo.list_by_type(type)}
end
