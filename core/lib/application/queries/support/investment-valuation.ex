defmodule SolarisCore.Application.Queries.Support.InvestmentValuation do
  @moduledoc """
  Avaliação de um investimento compartilhada pelas queries de análise,
  carteira e histórico: resolve preço, câmbio e série de indexador
  (cache-first) e delega os cálculos para `InvestmentAnalysisRules` e
  `InvestmentRules`.

  `lookups` permite injetar preços e câmbios já carregados em lote:
  `%{prices: %{{asset_id, date} => cents}, rates: %{date => Decimal}}`. Datas
  ausentes caem para os providers configurados (ou `opts`).

  Observações:

  - Renda fixa: o valor atual vem da marcação na curva. Para o TWR, o
    "preço" é a curva de uma base de 1.000.000.000 centavos desde a
    abertura — base grande o bastante para o arredondamento em centavos não
    distorcer o retorno — e a quantidade sintética de cada transação é
    `valor / preço_na_data`.
  - Ativos em USD: valor de mercado convertido para BRL pela cotação da data
    de referência. O TWR é calculado na moeda nativa (sem efeito cambial); o
    XIRR usa fluxos em BRL e inclui o efeito cambial.
  - ROI e XIRR consideram os proventos líquidos recebidos; `profit_loss_cents`
    é apenas o ganho de capital (valor de mercado - custo).
  """

  alias SolarisCore.Finance.Domain.Asset
  alias SolarisCore.Finance.Domain.Investment
  alias SolarisCore.Finance.Domain.InvestmentAnalysisRules
  alias SolarisCore.Finance.Domain.InvestmentRules
  alias SolarisCore.Finance.Domain.InvestmentTransaction
  alias SolarisCore.Infrastructure.MarketData.BrapiClient

  @usd_brl_pair "USD-BRL"
  @curve_price_base_cents 1_000_000_000

  @type lookups :: %{optional(:prices) => map(), optional(:rates) => map()}

  @doc "Análise completa do investimento (campos dependentes de preço podem ser `{:error, _}`)."
  @spec analyze(
          Investment.t(),
          Asset.t(),
          [InvestmentTransaction.t()],
          list(),
          Date.t(),
          keyword(),
          lookups()
        ) :: map()
  def analyze(investment, asset, transactions, incomes, reference_date, opts, lookups \\ %{}) do
    total_invested_cents = InvestmentRules.total_invested_cents(transactions)
    net_income_cents = Enum.reduce(incomes, 0, &(&1.net_amount_cents + &2))

    base = %{
      investment_id: investment.id,
      asset_id: asset.id,
      reference_date: reference_date,
      status: investment.status,
      total_invested_cents: total_invested_cents,
      current_quantity: InvestmentRules.current_quantity(transactions),
      average_price_cents: InvestmentRules.average_price_cents(transactions),
      net_income_cents: net_income_cents,
      dividend_yield_accumulated:
        field_value(
          InvestmentAnalysisRules.dividend_yield_accumulated(
            net_income_cents,
            total_invested_cents
          )
        )
    }

    case market_context(asset, investment, transactions, reference_date, opts, lookups) do
      {:ok, context} ->
        market_value_cents = context.market_value_cents

        Map.merge(base, %{
          current_market_value_cents: market_value_cents,
          profit_loss_cents: market_value_cents - total_invested_cents,
          roi_percent:
            field_value(
              InvestmentAnalysisRules.roi_percent(
                market_value_cents + net_income_cents,
                total_invested_cents
              )
            ),
          twr_percent:
            field_value(
              InvestmentAnalysisRules.twr_percent(
                context.twr_transactions,
                context.price_lookup,
                reference_date
              )
            ),
          xirr_percent:
            field_value(
              InvestmentAnalysisRules.xirr_percent(
                cash_flows(transactions, incomes, investment, market_value_cents, reference_date)
              )
            )
        })

      {:error, _reason} ->
        Map.merge(base, price_unavailable_fields())
    end
  end

  @doc "Valor de mercado na data, em centavos de BRL."
  @spec market_value_cents(
          Asset.t(),
          Investment.t(),
          [InvestmentTransaction.t()],
          Date.t(),
          keyword(),
          lookups()
        ) :: {:ok, integer()} | {:error, term()}
  def market_value_cents(asset, investment, transactions, date, opts, lookups \\ %{}) do
    with {:ok, context} <- market_context(asset, investment, transactions, date, opts, lookups) do
      {:ok, context.market_value_cents}
    end
  end

  @doc """
  Série do indexador de renda fixa entre as datas. Séries diárias (CDI/SELIC)
  são normalizadas para % ao dia. Os erros do provedor são repassados.
  """
  @spec fetch_indexer_series(Asset.t(), Date.t(), Date.t()) :: {:ok, list()} | {:error, term()}
  def fetch_indexer_series(%Asset{indexer: nil}, _from_date, _to_date),
    do: {:error, :price_unavailable}

  def fetch_indexer_series(%Asset{indexer: :PREFIXADO}, _from_date, _to_date), do: {:ok, []}

  def fetch_indexer_series(%Asset{indexer: indexer}, from_date, to_date) do
    with {:ok, series} <- BrapiClient.fetch_indexer_series(indexer, from_date, to_date) do
      if indexer in [:CDI, :SELIC],
        do: {:ok, InvestmentAnalysisRules.normalize_daily_rate_series(series)},
        else: {:ok, series}
    end
  end

  @doc "Cotação USD/BRL da data, usando `lookups` antes do provider."
  @spec fetch_rate(Date.t(), keyword(), lookups()) :: {:ok, Decimal.t()} | {:error, term()}
  def fetch_rate(date, opts, lookups \\ %{}) do
    case lookups |> Map.get(:rates, %{}) |> Map.get(date) do
      nil -> fetch_rate_from_provider(date, opts)
      rate -> {:ok, rate}
    end
  end

  defp market_context(
         %Asset{asset_type: :fixed_income} = asset,
         investment,
         transactions,
         date,
         _opts,
         _lookups
       ) do
    case fetch_indexer_series(asset, investment.opened_at, date) do
      {:ok, indexer_series} ->
        price_lookup = fn lookup_date ->
          {:ok, curve_price_cents(asset, indexer_series, investment.opened_at, lookup_date)}
        end

        {:ok,
         %{
           market_value_cents:
             InvestmentAnalysisRules.current_market_value_cents(asset, transactions, %{
               indexer_series: indexer_series,
               reference_date: date
             }),
           twr_transactions: Enum.map(transactions, &with_curve_quantity(&1, price_lookup)),
           price_lookup: price_lookup
         }}

      {:error, _reason} ->
        {:error, :price_unavailable}
    end
  end

  defp market_context(%Asset{} = asset, _investment, transactions, date, opts, lookups) do
    with {:ok, close_price_cents} <- fetch_price(asset, date, opts, lookups),
         {:ok, valuation} <- build_valuation(asset, close_price_cents, date, opts, lookups) do
      {:ok,
       %{
         market_value_cents:
           InvestmentAnalysisRules.current_market_value_cents(asset, transactions, valuation),
         twr_transactions: transactions,
         price_lookup: fn lookup_date -> fetch_price(asset, lookup_date, opts, lookups) end
       }}
    end
  end

  defp build_valuation(%Asset{market: :us_market}, close_price_cents, date, opts, lookups) do
    with {:ok, rate} <- fetch_rate(date, opts, lookups) do
      {:ok, %{unit_price_cents: close_price_cents, exchange_rate: rate}}
    end
  end

  defp build_valuation(%Asset{}, close_price_cents, _date, _opts, _lookups) do
    {:ok, %{close_price_cents: close_price_cents}}
  end

  defp fetch_price(%Asset{} = asset, date, opts, lookups) do
    case lookups |> Map.get(:prices, %{}) |> Map.get({asset.id, date}) do
      nil -> fetch_price_from_provider(asset, date, opts)
      price_cents -> {:ok, price_cents}
    end
  end

  defp fetch_price_from_provider(asset, date, opts) do
    with {:ok, provider} <- resolve_provider(opts, :asset_price_provider) do
      case provider.fetch_price(asset, date) do
        {:ok, price_cents} -> {:ok, price_cents}
        {:error, _reason} -> {:error, :price_unavailable}
      end
    end
  end

  defp fetch_rate_from_provider(date, opts) do
    with {:ok, provider} <- resolve_provider(opts, :exchange_rate_provider) do
      case provider.fetch_rate(@usd_brl_pair, date) do
        {:ok, rate} -> {:ok, rate}
        {:error, _reason} -> {:error, :price_unavailable}
      end
    end
  end

  defp resolve_provider(opts, key) do
    case Keyword.get(opts, key) || Application.get_env(:solaris_core, key) do
      nil -> {:error, :price_unavailable}
      provider -> {:ok, provider}
    end
  end

  defp curve_price_cents(asset, indexer_series, opened_at, date) do
    InvestmentAnalysisRules.curve_marked_value_cents(
      @curve_price_base_cents,
      asset.indexer,
      indexer_series,
      asset.indexer_rate_percent,
      opened_at,
      date
    )
  end

  defp with_curve_quantity(%InvestmentTransaction{quantity: nil} = transaction, price_lookup) do
    {:ok, price_cents} = price_lookup.(transaction.transaction_date)

    quantity =
      transaction.amount_invested_cents
      |> Decimal.new()
      |> Decimal.div(Decimal.new(price_cents))

    %{transaction | quantity: quantity}
  end

  defp with_curve_quantity(%InvestmentTransaction{} = transaction, _price_lookup), do: transaction

  defp cash_flows(transactions, incomes, investment, market_value_cents, reference_date) do
    transaction_flows = Enum.map(transactions, &InvestmentRules.cash_flow/1)
    income_flows = Enum.map(incomes, &{&1.payment_date, &1.net_amount_cents})
    flows = transaction_flows ++ income_flows

    if Investment.open?(investment),
      do: flows ++ [{reference_date, market_value_cents}],
      else: flows
  end

  defp price_unavailable_fields do
    %{
      current_market_value_cents: {:error, :price_unavailable},
      profit_loss_cents: {:error, :price_unavailable},
      roi_percent: {:error, :price_unavailable},
      twr_percent: {:error, :price_unavailable},
      xirr_percent: {:error, :price_unavailable}
    }
  end

  defp field_value({:ok, value}), do: value
  defp field_value({:error, reason}), do: {:error, reason}
end
