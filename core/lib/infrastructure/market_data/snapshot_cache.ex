defmodule SolarisCore.Infrastructure.MarketData.SnapshotCache do
  @moduledoc """
  Cache de cotações/câmbio persistidos como snapshots.

  Um snapshot só é definitivo quando foi buscado depois do fim do dia de
  referência. Cotações do próprio dia (intraday) valem por alguns minutos e
  depois são buscadas de novo; ao virar o dia, o snapshot intraday é trocado
  pelo fechamento histórico.
  """

  @intraday_ttl_seconds 15 * 60

  @type lookup_result :: {:ok, term()} | {:stale, term()} | {:error, :not_found}

  @doc """
  `lookup_fun` devolve `{:ok, valor}` (snapshot utilizável), `{:stale, valor}`
  (snapshot existente mas não definitivo) ou `{:error, :not_found}`. Um valor
  `:stale` só é usado quando a busca remota falha.
  """
  @spec get_or_fetch((-> lookup_result()), (-> {:ok, term()} | {:error, term()})) ::
          {:ok, term()} | {:error, term()}
  def get_or_fetch(lookup_fun, fetch_fun) do
    case lookup_fun.() do
      {:ok, value} ->
        {:ok, value}

      {:stale, stale_value} ->
        case fetch_fun.() do
          {:ok, value} -> {:ok, value}
          {:error, _reason} -> {:ok, stale_value}
        end

      {:error, :not_found} ->
        fetch_fun.()
    end
  end

  @doc "Classifica um snapshot pela data de referência e pelo `fetched_at` (UTC)."
  @spec classify(Date.t(), NaiveDateTime.t(), term()) :: {:ok, term()} | {:stale, term()}
  def classify(%Date{} = reference_date, %NaiveDateTime{} = fetched_at, value) do
    if usable?(reference_date, fetched_at), do: {:ok, value}, else: {:stale, value}
  end

  @spec usable?(Date.t(), NaiveDateTime.t()) :: boolean()
  def usable?(%Date{} = reference_date, %NaiveDateTime{} = fetched_at) do
    fetched_after_reference_day?(reference_date, fetched_at) or
      NaiveDateTime.diff(NaiveDateTime.utc_now(), fetched_at) < @intraday_ttl_seconds
  end

  # `fetched_at` é UTC: a data UTC passar do dia de referência equivale a
  # ~21h no horário de Brasília, depois do fechamento da B3 e de NY.
  defp fetched_after_reference_day?(reference_date, fetched_at) do
    Date.compare(NaiveDateTime.to_date(fetched_at), reference_date) == :gt
  end
end
