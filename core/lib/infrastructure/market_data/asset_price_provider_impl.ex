defmodule SolarisCore.Infrastructure.MarketData.AssetPriceProviderImpl do
  @behaviour SolarisCore.Finance.Domain.AssetPriceProvider

  require Logger

  alias SolarisCore.Finance.Domain.Asset
  alias SolarisCore.Infrastructure.Clock
  alias SolarisCore.Infrastructure.MarketData.BrapiClient
  alias SolarisCore.Infrastructure.MarketData.FinnhubClient
  alias SolarisCore.Infrastructure.MarketData.SnapshotCache
  alias SolarisCore.Infrastructure.Repositories.AssetPriceSnapshotRepo

  # Janela para trás usada nas buscas históricas: cobre fins de semana e
  # feriados prolongados, quando não há pregão na data pedida.
  @lookback_days 7

  @impl true
  def fetch_price(%Asset{asset_type: :fixed_income} = asset, date) do
    fetch_indexer_value(asset, date)
  end

  def fetch_price(%Asset{} = asset, date) do
    SnapshotCache.get_or_fetch(
      fn -> cached_price(asset.id, date) end,
      fn -> fetch_and_cache(asset, date) end
    )
  end

  defp cached_price(asset_id, date) do
    case AssetPriceSnapshotRepo.get_by_asset_and_date(asset_id, date) do
      {:ok, snapshot} ->
        SnapshotCache.classify(date, snapshot.fetched_at, snapshot.close_price_cents)

      {:error, :not_found} ->
        {:error, :not_found}
    end
  end

  defp fetch_and_cache(%Asset{} = asset, date) do
    with {:ok, price_cents} <- fetch_remote_price(asset, date) do
      persist_snapshot(asset.id, date, price_cents, source(asset))
      {:ok, price_cents}
    end
  end

  defp fetch_remote_price(%Asset{} = asset, date) do
    symbol = external_symbol(asset)

    cond do
      today?(date) -> fetch_current_quote(asset, symbol)
      asset.market == :us_market -> fetch_us_historical(asset, symbol, date)
      true -> fetch_b3_historical(symbol, asset.asset_type, date)
    end
  end

  defp fetch_current_quote(%Asset{market: :us_market}, symbol) do
    with {:ok, quote} <- FinnhubClient.fetch_quote(symbol), do: {:ok, quote.price_cents}
  end

  defp fetch_current_quote(%Asset{}, symbol), do: BrapiClient.fetch_current_quote(symbol)

  defp fetch_b3_historical(symbol, asset_type, date) do
    from = Date.add(date, -@lookback_days)

    result =
      if asset_type == :reit_fii,
        do: BrapiClient.fetch_fii_historical(symbol, from, date),
        else: BrapiClient.fetch_stock_historical(symbol, from, date)

    case result do
      {:ok, points} -> last_close_on_or_before(points, date)
      {:error, reason} -> {:error, reason}
    end
  end

  # Sem histórico no plano da Finnhub não há como saber o preço de uma data
  # passada: usar a cotação atual distorceria TWR e histórico sem aviso.
  defp fetch_us_historical(%Asset{} = asset, symbol, date) do
    case FinnhubClient.fetch_candles(symbol, Date.add(date, -@lookback_days), date) do
      {:ok, points} ->
        last_close_on_or_before(points, date)

      {:error, :historical_unavailable} = error ->
        Logger.info(
          "Historico da Finnhub indisponivel no plano atual para #{asset.ticker}; " <>
            "preco de #{Date.to_iso8601(date)} nao pode ser determinado."
        )

        error

      {:error, reason} ->
        {:error, reason}
    end
  end

  defp fetch_indexer_value(%Asset{indexer: nil}, _date), do: {:error, :indexer_not_configured}

  defp fetch_indexer_value(%Asset{indexer: :PREFIXADO}, _date) do
    {:error, {:no_public_price, nil}}
  end

  defp fetch_indexer_value(%Asset{indexer: indexer}, date) do
    case fetch_indicator(indexer, date) do
      {:ok, value} -> {:error, {:no_public_price, value}}
      {:error, reason} -> {:error, reason}
    end
  end

  defp fetch_indicator(indexer, date) do
    if today?(date) do
      BrapiClient.fetch_latest_indexer_value(indexer)
    else
      with {:ok, points} <-
             BrapiClient.fetch_indexer_series(indexer, Date.add(date, -@lookback_days), date) do
        case last_on_or_before(points, date) do
          nil -> {:error, :no_data}
          %{value: value} -> {:ok, value}
        end
      end
    end
  end

  defp last_close_on_or_before(points, date) do
    case last_on_or_before(points, date) do
      nil -> {:error, :no_data}
      %{close_cents: close_cents} -> {:ok, close_cents}
    end
  end

  defp last_on_or_before(points, date) do
    points
    |> Enum.filter(&(Date.compare(&1.date, date) != :gt))
    |> Enum.max_by(& &1.date, Date, fn -> nil end)
  end

  defp today?(date), do: Date.compare(date, Clock.today()) == :eq

  defp source(%Asset{market: :us_market}), do: "finnhub"
  defp source(%Asset{}), do: "brapi"

  defp external_symbol(%Asset{external_symbol: nil, ticker: ticker}), do: ticker
  defp external_symbol(%Asset{external_symbol: external_symbol}), do: external_symbol

  defp persist_snapshot(asset_id, reference_date, close_price_cents, source) do
    %{
      asset_id: asset_id,
      reference_date: reference_date,
      close_price_cents: close_price_cents,
      source: source,
      fetched_at: NaiveDateTime.utc_now() |> NaiveDateTime.truncate(:second)
    }
    |> AssetPriceSnapshotRepo.upsert()
    |> case do
      {:ok, _snapshot} ->
        :ok

      {:error, changeset} ->
        Logger.warning(
          "Falha ao persistir snapshot de preco do ativo #{asset_id}: #{inspect(changeset.errors)}"
        )

        :ok
    end
  end
end
