defmodule SolarisCore.Finance.Domain.InvestmentRules do
  @moduledoc """
  Regras de posição de um investimento.

  O custo da posição segue o método do custo médio (padrão da Receita
  Federal):

  - entradas (compra/reinvestimento) somam `amount_invested_cents + fees_cents`
    ao custo e a quantidade à posição;
  - vendas com quantidade removem `quantidade * custo_médio` do custo; o custo
    médio não muda. Ao zerar a posição, custo e quantidade voltam a zero, e
    uma recompra posterior começa um novo custo médio;
  - resgates sem quantidade (renda fixa) removem do custo o
    `cost_basis_cents` gravado no resgate, calculado proporcionalmente ao
    valor de mercado na data (ver `redemption_cost_basis_cents/3`). Resgates
    antigos, sem esse valor, abatem o principal primeiro (no máximo o valor
    resgatado).
  """

  alias SolarisCore.Finance.Domain.InvestmentTransaction

  @entry_types InvestmentTransaction.entry_types()
  @exit_types InvestmentTransaction.exit_types()

  @spec average_price_cents([InvestmentTransaction.t()]) :: integer()
  def average_price_cents(transactions) do
    %{invested: invested, quantity: quantity} = cost_basis(transactions)

    if Decimal.compare(quantity, 0) == :gt do
      invested |> Decimal.div(quantity) |> round_cents()
    else
      0
    end
  end

  @spec current_quantity([InvestmentTransaction.t()]) :: Decimal.t()
  def current_quantity(transactions) do
    Enum.reduce(transactions, Decimal.new(0), fn
      %InvestmentTransaction{quantity: nil}, acc ->
        acc

      %InvestmentTransaction{transaction_type: type, quantity: quantity}, acc
      when type in @entry_types ->
        Decimal.add(acc, quantity)

      %InvestmentTransaction{transaction_type: type, quantity: quantity}, acc
      when type in @exit_types ->
        Decimal.sub(acc, quantity)
    end)
  end

  @spec total_invested_cents([InvestmentTransaction.t()]) :: integer()
  def total_invested_cents(transactions) do
    transactions
    |> cost_basis()
    |> Map.fetch!(:invested)
    |> round_cents()
  end

  @doc """
  Fluxo de caixa do investidor para a transação, em centavos de BRL:
  aportes são negativos (valor + taxas) e saídas positivas (valor bruto -
  taxas).
  """
  @spec cash_flow(InvestmentTransaction.t()) :: {Date.t(), integer()}
  def cash_flow(%InvestmentTransaction{} = transaction) do
    fees = transaction.fees_cents || 0

    amount =
      if InvestmentTransaction.entry?(transaction),
        do: -(transaction.amount_invested_cents + fees),
        else: transaction.amount_invested_cents - fees

    {transaction.transaction_date, amount}
  end

  @doc """
  Custo baixado por um resgate parcial de renda fixa: a fração resgatada do
  valor de mercado na data (`valor_resgatado / valor_de_mercado`, limitada a
  100%) aplicada ao custo da posição. Sem valor de mercado positivo, baixa o
  custo inteiro.
  """
  @spec redemption_cost_basis_cents(integer(), integer(), integer()) :: integer()
  def redemption_cost_basis_cents(invested_cents, redeemed_cents, market_value_cents)
      when is_integer(invested_cents) and is_integer(redeemed_cents) and
             is_integer(market_value_cents) do
    if market_value_cents <= 0 or redeemed_cents >= market_value_cents do
      invested_cents
    else
      invested_cents
      |> Decimal.new()
      |> Decimal.mult(Decimal.new(redeemed_cents))
      |> Decimal.div(Decimal.new(market_value_cents))
      |> round_cents()
    end
  end

  @spec validate_sale_quantity(available :: Decimal.t(), requested :: Decimal.t()) ::
          :ok | {:error, :insufficient_quantity}
  def validate_sale_quantity(%Decimal{} = available, %Decimal{} = requested) do
    case Decimal.compare(requested, available) do
      :gt -> {:error, :insufficient_quantity}
      _ -> :ok
    end
  end

  @spec convert_brl_to_usd_cents(amount_brl_cents :: integer(), exchange_rate :: Decimal.t()) ::
          integer()
  def convert_brl_to_usd_cents(amount_brl_cents, %Decimal{} = exchange_rate)
      when is_integer(amount_brl_cents) and amount_brl_cents > 0 do
    amount_brl_cents
    |> Decimal.new()
    |> Decimal.div(exchange_rate)
    |> round_cents()
  end

  defp cost_basis(transactions) do
    transactions
    |> sort_chronologically()
    |> Enum.reduce(%{invested: Decimal.new(0), quantity: Decimal.new(0)}, &apply_transaction/2)
  end

  defp sort_chronologically(transactions) do
    Enum.sort(transactions, fn a, b ->
      Date.compare(a.transaction_date, b.transaction_date) != :gt
    end)
  end

  defp apply_transaction(%InvestmentTransaction{} = transaction, position) do
    cond do
      InvestmentTransaction.entry?(transaction) ->
        cost = transaction.amount_invested_cents + (transaction.fees_cents || 0)

        %{
          invested: Decimal.add(position.invested, Decimal.new(cost)),
          quantity: Decimal.add(position.quantity, transaction.quantity || Decimal.new(0))
        }

      not is_nil(transaction.quantity) ->
        remove_quantity(position, transaction.quantity)

      true ->
        removed = Decimal.new(transaction.cost_basis_cents || transaction.amount_invested_cents)
        %{position | invested: Decimal.max(Decimal.sub(position.invested, removed), 0)}
    end
  end

  defp remove_quantity(%{invested: invested, quantity: quantity}, sold_quantity) do
    remaining = Decimal.sub(quantity, sold_quantity)

    if Decimal.compare(remaining, 0) == :gt do
      average_cost = Decimal.div(invested, quantity)

      %{
        invested: Decimal.sub(invested, Decimal.mult(sold_quantity, average_cost)),
        quantity: remaining
      }
    else
      %{invested: Decimal.new(0), quantity: Decimal.new(0)}
    end
  end

  defp round_cents(%Decimal{} = value) do
    value
    |> Decimal.round(0, :half_up)
    |> Decimal.to_integer()
  end
end
