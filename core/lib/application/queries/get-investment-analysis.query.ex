defmodule SolarisCore.Application.Queries.GetInvestmentAnalysis do
  @moduledoc """
  Análise completa de um investimento: busca investment, asset, transações e
  proventos via repositórios e delega a avaliação para
  `Support.InvestmentValuation` (ver as convenções lá).

  Opções:

  - `:reference_date` — data de referência (default: `closed_at` quando o
    investment está fechado, senão hoje);
  - `:asset_price_provider` / `:exchange_rate_provider` — sobrescrevem os
    providers configurados.

  Campos que dependem de preço de mercado recebem
  `{:error, :price_unavailable}` quando o preço não pode ser resolvido; os
  demais são sempre retornados.
  """

  alias SolarisCore.Application.Queries.Support.InvestmentValuation
  alias SolarisCore.Finance.Domain.Investment
  alias SolarisCore.Infrastructure.Clock
  alias SolarisCore.Infrastructure.Repositories.AssetRepo
  alias SolarisCore.Infrastructure.Repositories.DividendIncomeRepo
  alias SolarisCore.Infrastructure.Repositories.InvestmentRepo
  alias SolarisCore.Infrastructure.Repositories.InvestmentTransactionRepo

  @spec execute(binary(), keyword()) :: {:ok, map()} | {:error, term()}
  def execute(investment_id, opts \\ []) do
    with {:ok, investment} <- InvestmentRepo.get(investment_id),
         {:ok, asset} <- AssetRepo.get(investment.asset_id) do
      reference_date = Keyword.get(opts, :reference_date) || default_reference_date(investment)
      transactions = InvestmentTransactionRepo.list_by_investment(investment.id)
      incomes = DividendIncomeRepo.list_by_investment(investment.id)

      {:ok,
       InvestmentValuation.analyze(investment, asset, transactions, incomes, reference_date, opts)}
    end
  end

  defp default_reference_date(%Investment{closed_at: %Date{} = closed_at}), do: closed_at
  defp default_reference_date(%Investment{}), do: Clock.today()
end
