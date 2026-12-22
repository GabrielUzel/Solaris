defmodule SolarisCore.Application.Commands.RegisterRedemption do
  @moduledoc """
  Resgate (parcial ou total) de um investimento de renda fixa. O valor
  informado é o bruto resgatado, em centavos de BRL; taxas/impostos retidos
  vão em `fees_cents`. Um resgate total encerra o investimento.

  O custo baixado (`cost_basis_cents`) é gravado na transação:

  - resgate total: todo o custo da posição;
  - resgate parcial: custo proporcional à fração resgatada do valor de
    mercado (marcação na curva) na data do resgate. Sem a série do
    indexador, o resgate parcial é recusado para não gravar um custo errado.

  Opções: `:asset_price_provider` / `:exchange_rate_provider` (ver
  `Support.InvestmentValuation`).
  """

  alias Ecto.UUID
  alias SolarisCore.Application.Queries.Support.InvestmentValuation
  alias SolarisCore.Finance.Domain.Asset
  alias SolarisCore.Finance.Domain.Investment
  alias SolarisCore.Finance.Domain.InvestmentRules
  alias SolarisCore.Finance.Domain.InvestmentTransaction
  alias SolarisCore.Infrastructure.Repositories.AssetRepo
  alias SolarisCore.Infrastructure.Repositories.InvestmentRepo
  alias SolarisCore.Infrastructure.Repositories.InvestmentTransactionRepo

  @spec execute(map(), keyword()) :: {:ok, Investment.t()} | {:error, term()}
  def execute(attrs, opts \\ []) do
    with {:ok, investment} <- InvestmentRepo.get(attrs[:investment_id]),
         :ok <- ensure_open(investment),
         {:ok, asset} <- AssetRepo.get(investment.asset_id),
         :ok <- ensure_fixed_income(asset),
         :ok <- ensure_not_before_opening(investment, attrs[:transaction_date]),
         {:ok, transaction} <- build_redemption(investment, attrs),
         {:ok, cost_basis_cents} <-
           resolve_cost_basis(asset, investment, transaction, full_redemption?(attrs), opts) do
      InvestmentRepo.register_sale(
        %{transaction | cost_basis_cents: cost_basis_cents},
        close_attrs(attrs)
      )
    end
  end

  defp ensure_open(%Investment{status: :open}), do: :ok
  defp ensure_open(%Investment{}), do: {:error, :investment_closed}

  defp ensure_fixed_income(%Asset{asset_type: :fixed_income}), do: :ok
  defp ensure_fixed_income(%Asset{}), do: {:error, :redemption_only_for_fixed_income}

  defp ensure_not_before_opening(%Investment{opened_at: opened_at}, %Date{} = date) do
    if Date.compare(date, opened_at) == :lt,
      do: {:error, :transaction_date_before_opening},
      else: :ok
  end

  defp ensure_not_before_opening(_investment, _date), do: {:error, :transaction_date_required}

  defp build_redemption(%Investment{} = investment, attrs) do
    InvestmentTransaction.new(%{
      id: UUID.generate(),
      investment_id: investment.id,
      transaction_type: :redemption,
      input_currency: :BRL,
      amount_invested_cents: attrs[:amount_cents],
      quantity: nil,
      unit_price_cents: nil,
      transaction_date: attrs[:transaction_date],
      fees_cents: attrs[:fees_cents] || 0,
      notes: attrs[:notes]
    })
  end

  defp resolve_cost_basis(asset, investment, redemption, full_redemption?, opts) do
    # Posição na data do resgate: transações registradas até ela.
    transactions =
      investment.id
      |> InvestmentTransactionRepo.list_by_investment()
      |> Enum.filter(&(Date.compare(&1.transaction_date, redemption.transaction_date) != :gt))

    invested_cents = InvestmentRules.total_invested_cents(transactions)

    if full_redemption? do
      {:ok, invested_cents}
    else
      case InvestmentValuation.market_value_cents(
             asset,
             investment,
             transactions,
             redemption.transaction_date,
             opts
           ) do
        {:ok, market_value_cents} ->
          {:ok,
           InvestmentRules.redemption_cost_basis_cents(
             invested_cents,
             redemption.amount_invested_cents,
             market_value_cents
           )}

        {:error, _reason} ->
          {:error, :redemption_valuation_unavailable}
      end
    end
  end

  defp full_redemption?(attrs), do: attrs[:full_redemption] == true

  defp close_attrs(%{full_redemption: true, transaction_date: date}),
    do: %{status: :closed, closed_at: date}

  defp close_attrs(_attrs), do: nil
end
