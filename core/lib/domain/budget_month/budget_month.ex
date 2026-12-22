defmodule SolarisCore.Finance.Domain.BudgetMonth do
  alias SolarisCore.Finance.Domain.BudgetMonth.Transaction

  @enforce_keys [:id, :reference_year, :reference_month, :starts_on, :ends_on]
  defstruct [
    :id,
    :reference_year,
    :reference_month,
    :starts_on,
    :ends_on,
    :initialized_at,
    status: :ongoing,
    transactions: []
  ]

  def new(attrs) do
    with :ok <- validate_reference_year(attrs[:reference_year]),
         :ok <- validate_reference_month(attrs[:reference_month]),
         :ok <- validate_starts_on(attrs[:starts_on]),
         :ok <- validate_ends_on(attrs[:ends_on]),
         :ok <-
           validate_starts_on_belongs_to_month(
             attrs[:starts_on],
             attrs[:reference_year],
             attrs[:reference_month]
           ),
         :ok <-
           validate_ends_on_belongs_to_month(
             attrs[:ends_on],
             attrs[:reference_year],
             attrs[:reference_month]
           ),
         :ok <- validate_date_order(attrs[:starts_on], attrs[:ends_on]),
         :ok <- validate_status(attrs[:status]) do
      {:ok, struct!(__MODULE__, attrs)}
    end
  end

  def add_transaction(%__MODULE__{} = budget_month, %Transaction{} = transaction) do
    with :ok <- validate_occurred_on_within_month(budget_month, transaction),
         :ok <- check_duplicate_planned_transaction(budget_month, transaction) do
      {:ok, %{budget_month | transactions: budget_month.transactions ++ [transaction]}}
    end
  end

  def replace_transaction(
        %__MODULE__{} = budget_month,
        transaction_id,
        %Transaction{} = updated_transaction
      ) do
    with :ok <- validate_occurred_on_within_month(budget_month, updated_transaction) do
      update_transaction(budget_month, transaction_id, fn _existing ->
        {:ok, updated_transaction}
      end)
    end
  end

  def pay_transaction(%__MODULE__{} = budget_month, transaction_id, actual_amount \\ nil) do
    update_transaction(budget_month, transaction_id, fn transaction ->
      Transaction.pay(transaction, actual_amount)
    end)
  end

  def skip_transaction(%__MODULE__{} = budget_month, transaction_id) do
    update_transaction(budget_month, transaction_id, &Transaction.skip/1)
  end

  def remove_manual_transaction(
        %__MODULE__{transactions: transactions} = budget_month,
        transaction_id
      ) do
    case Enum.find(transactions, &(&1.id == transaction_id)) do
      nil ->
        {:error, :transaction_not_found}

      %Transaction{origin: :planned} ->
        {:error, :cannot_remove_planned_transaction}

      %Transaction{origin: :manual} ->
        updated = %{
          budget_month
          | transactions: Enum.reject(transactions, &(&1.id == transaction_id))
        }

        {:ok, updated}
    end
  end

  # Despesa pendente é a que ainda está prevista: pagas e ignoradas
  # (skipped) não bloqueiam o fechamento do mês.
  def pending_expenses(%__MODULE__{transactions: transactions}) do
    Enum.filter(transactions, &match?(%Transaction{type: :expense, status: :expected}, &1))
  end

  def close(%__MODULE__{status: :closed}), do: {:error, :invalid_status_transition}

  def close(%__MODULE__{} = budget_month) do
    if pending_expenses(budget_month) == [] do
      {:ok, %{budget_month | status: :closed}}
    else
      {:error, :month_has_pending_expenses}
    end
  end

  @doc """
  Recalcula o status do mês a partir da data de hoje e das despesas
  pendentes:

  - mês já encerrado no calendário: `:closed` sem pendências, `:pending` com;
  - mês corrente ou futuro: volta para `:ongoing` se estava `:pending`, ou se
    estava `:closed` (fechado antecipadamente) e ganhou uma nova pendência.
  """
  def reconcile_status(%__MODULE__{} = budget_month, %Date{} = today) do
    has_pending? = pending_expenses(budget_month) != []

    status =
      cond do
        Date.compare(today, budget_month.ends_on) == :gt ->
          if has_pending?, do: :pending, else: :closed

        budget_month.status == :pending ->
          :ongoing

        budget_month.status == :closed and has_pending? ->
          :ongoing

        true ->
          budget_month.status
      end

    %{budget_month | status: status}
  end

  defp update_transaction(
         %__MODULE__{transactions: transactions} = budget_month,
         transaction_id,
         updater
       ) do
    case Enum.find_index(transactions, &(&1.id == transaction_id)) do
      nil ->
        {:error, :transaction_not_found}

      index ->
        transaction = Enum.at(transactions, index)

        case updater.(transaction) do
          {:ok, updated_transaction} ->
            updated_transactions = List.replace_at(transactions, index, updated_transaction)
            {:ok, %{budget_month | transactions: updated_transactions}}

          error ->
            error
        end
    end
  end

  defp check_duplicate_planned_transaction(_budget_month, %Transaction{
         planned_transaction_id: nil
       }),
       do: :ok

  defp check_duplicate_planned_transaction(%__MODULE__{transactions: transactions}, %Transaction{
         planned_transaction_id: planned_id
       }) do
    duplicate? =
      Enum.any?(transactions, fn t -> t.planned_transaction_id == planned_id end)

    if duplicate?,
      do: {:error, :planned_transaction_already_materialized},
      else: :ok
  end

  defp validate_occurred_on_within_month(%__MODULE__{} = budget_month, %Transaction{
         occurred_on: %Date{} = occurred_on
       }) do
    if Date.compare(occurred_on, budget_month.starts_on) != :lt and
         Date.compare(occurred_on, budget_month.ends_on) != :gt,
       do: :ok,
       else: {:error, :occurred_on_outside_budget_month}
  end

  defp validate_occurred_on_within_month(_budget_month, _transaction),
    do: {:error, :occurred_on_required}

  defp validate_reference_year(year) when is_integer(year) and year > 0, do: :ok
  defp validate_reference_year(_), do: {:error, :invalid_reference_year}

  defp validate_reference_month(month) when is_integer(month) and month >= 1 and month <= 12,
    do: :ok

  defp validate_reference_month(_), do: {:error, :invalid_reference_month}

  defp validate_starts_on(%Date{}), do: :ok
  defp validate_starts_on(_), do: {:error, :starts_on_required}

  defp validate_ends_on(%Date{}), do: :ok
  defp validate_ends_on(_), do: {:error, :ends_on_required}

  defp validate_starts_on_belongs_to_month(%Date{} = date, year, month) do
    expected = Date.new!(year, month, 1)

    if Date.compare(date, expected) == :eq,
      do: :ok,
      else: {:error, :starts_on_must_be_first_day_of_reference_month}
  end

  defp validate_starts_on_belongs_to_month(_, _, _), do: :ok

  defp validate_ends_on_belongs_to_month(%Date{} = date, year, month) do
    expected = Date.end_of_month(Date.new!(year, month, 1))

    if Date.compare(date, expected) == :eq,
      do: :ok,
      else: {:error, :ends_on_must_be_last_day_of_reference_month}
  end

  defp validate_ends_on_belongs_to_month(_, _, _), do: :ok

  defp validate_date_order(%Date{} = starts_on, %Date{} = ends_on) do
    if Date.compare(starts_on, ends_on) != :gt,
      do: :ok,
      else: {:error, :starts_on_must_be_before_or_equal_to_ends_on}
  end

  defp validate_date_order(_, _), do: :ok

  defp validate_status(status) when status in [:ongoing, :pending, :closed], do: :ok
  defp validate_status(status) when is_nil(status), do: :ok
  defp validate_status(_), do: {:error, :invalid_status}
end
