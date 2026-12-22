defmodule SolarisCore.Application.Queries.ListCategories do
  alias SolarisCore.Infrastructure.Repositories.CategoryRepo

  @spec execute() :: {:ok, [map()]}
  def execute, do: {:ok, CategoryRepo.list_all()}
end
