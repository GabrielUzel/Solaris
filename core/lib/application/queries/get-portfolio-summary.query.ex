defmodule SolarisCore.Application.Queries.GetPortfolioSummary do
  @moduledoc """
  Resumo da carteira (investimentos abertos). Preços e câmbios já
  persistidos são carregados em lote; o restante cai para os providers.

  Investimentos sem cotação entram no valor de mercado pelo custo (mesmo
  critério da alocação), de modo que `total_profit_loss_cents` reflita apenas
  os investimentos com preço conhecido e `total_market_value_cents -
  total_invested_cents == total_profit_loss_cents`.
  """

  alias SolarisCore.Application.Queries.Support.InvestmentValuation
  alias SolarisCore.Infrastructure.Clock
  alias SolarisCore.Infrastructure.MarketData.SnapshotCache
  alias SolarisCore.Infrastructure.Repositories.AssetPriceSnapshotRepo
  alias SolarisCore.Infrastructure.Repositories.AssetRepo
  alias SolarisCore.Infrastructure.Repositories.DividendIncomeRepo
  alias SolarisCore.Infrastructure.Repositories.ExchangeRateSnapshotRepo
  alias SolarisCore.Infrastructure.Repositories.InvestmentRepo
  alias SolarisCore.Infrastructure.Repositories.InvestmentTransactionRepo

  @usd_brl_pair "USD-BRL"

  @spec execute(keyword()) :: {:ok, map()}
  def execute(opts \\ []) do
    reference_date = Keyword.get(opts, :reference_date) || Clock.today()
    investments = InvestmentRepo.list_open()

    analyses = analyze_investments(investments, reference_date, opts)

    total_invested_cents = Enum.reduce(analyses, 0, &(&1.total_invested_cents + &2))
    total_market_value_cents = Enum.reduce(analyses, 0, &(allocation_value(&1) + &2))

    {:ok,
     %{
       total_invested_cents: total_invested_cents,
       total_market_value_cents: total_market_value_cents,
       total_profit_loss_cents: total_market_value_cents - total_invested_cents,
       allocation_by_type: allocation_by_type(analyses),
       ranking_by_return: ranking_by_return(analyses)
     }}
  end

  defp analyze_investments(investments, reference_date, opts) do
    asset_ids = Enum.map(investments, & &1.asset_id)
    assets = AssetRepo.list(ids: asset_ids) |> Map.new(&{&1.id, &1})
    investment_ids = Enum.map(investments, & &1.id)

    transactions_by_investment =
      investment_ids
      |> InvestmentTransactionRepo.list_by_investment_ids()
      |> Enum.group_by(& &1.investment_id)

    incomes_by_investment =
      investment_ids
      |> DividendIncomeRepo.list_by_investment_ids()
      |> Enum.group_by(& &1.investment_id)

    min_date =
      case investments do
        [] -> reference_date
        _ -> investments |> Enum.map(& &1.opened_at) |> Enum.min(Date)
      end

    lookups = %{
      prices: price_lookup(asset_ids, min_date, reference_date),
      rates: rate_lookup(min_date, reference_date)
    }

    Enum.map(investments, fn investment ->
      asset = Map.fetch!(assets, investment.asset_id)

      investment
      |> InvestmentValuation.analyze(
        asset,
        Map.get(transactions_by_investment, investment.id, []),
        Map.get(incomes_by_investment, investment.id, []),
        reference_date,
        opts,
        lookups
      )
      |> Map.merge(%{asset_ticker: asset.ticker, asset_type: asset.asset_type})
    end)
  end

  # Snapshots intraday ainda não definitivos ficam fora do lote e são
  # resolvidos pelo provider (que os atualiza).
  defp price_lookup(asset_ids, from_date, to_date) do
    asset_ids
    |> AssetPriceSnapshotRepo.list_by_asset_ids_and_date_range(from_date, to_date)
    |> Enum.filter(&SnapshotCache.usable?(&1.reference_date, &1.fetched_at))
    |> Map.new(&{{&1.asset_id, &1.reference_date}, &1.close_price_cents})
  end

  defp rate_lookup(from_date, to_date) do
    @usd_brl_pair
    |> ExchangeRateSnapshotRepo.list_by_pair_and_date_range(from_date, to_date)
    |> Enum.filter(&SnapshotCache.usable?(&1.reference_date, &1.fetched_at))
    |> Map.new(&{&1.reference_date, &1.rate})
  end

  defp allocation_by_type(analyses) do
    slices =
      analyses
      |> Enum.group_by(& &1.asset_type)
      |> Enum.map(fn {asset_type, items} ->
        %{
          asset_type: asset_type,
          total_value_cents: Enum.reduce(items, 0, &(allocation_value(&1) + &2)),
          percentage: 0.0
        }
      end)

    allocation_total = Enum.reduce(slices, 0, &(&1.total_value_cents + &2))

    Enum.map(slices, fn slice ->
      %{slice | percentage: percentage(slice.total_value_cents, allocation_total)}
    end)
  end

  # Sem cotação, o investimento é avaliado pelo custo.
  defp allocation_value(%{current_market_value_cents: {:error, _reason}} = analysis),
    do: analysis.total_invested_cents

  defp allocation_value(%{current_market_value_cents: value}), do: value

  # Investimentos sem TWR calculável ficam sempre no fim do ranking.
  defp ranking_by_return(analyses) do
    {ranked, unranked} =
      analyses
      |> Enum.map(fn analysis ->
        %{
          investment_id: analysis.investment_id,
          asset_ticker: analysis.asset_ticker,
          twr_percent: analysis.twr_percent,
          xirr_percent: analysis.xirr_percent
        }
      end)
      |> Enum.split_with(&match?(%Decimal{}, &1.twr_percent))

    Enum.sort_by(ranked, & &1.twr_percent, {:desc, Decimal}) ++ unranked
  end

  defp percentage(_part, 0), do: 0.0
  defp percentage(part, total), do: Float.round(part / total * 100, 2)
end
