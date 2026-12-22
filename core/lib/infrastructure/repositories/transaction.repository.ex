defmodule SolarisCore.Infrastructure.Repositories.TransactionRepo do
  alias SolarisCore.Repo
  alias SolarisCore.Infrastructure.Schemas.BudgetMonthSchema
  alias SolarisCore.Infrastructure.Schemas.CategorySchema
  alias SolarisCore.Infrastructure.Schemas.TransactionSchema
  import Ecto.Query

  def insert_many(transactions) do
    transactions
    |> Enum.reduce(Ecto.Multi.new(), fn attrs, acc ->
      Ecto.Multi.insert(
        acc,
        {:transaction, attrs.id},
        TransactionSchema.changeset(%TransactionSchema{}, attrs)
      )
    end)
    |> Repo.transaction()
    |> case do
      {:ok, _changes} -> {:ok, :inserted}
      {:error, _step, changeset, _changes} -> {:error, changeset}
    end
  end

  def claim_scheduled(budget_month_id, %Date{} = starts_on, %Date{} = ends_on) do
    {count, _} =
      TransactionSchema
      |> where(
        [t],
        is_nil(t.budget_month_id) and t.occurred_on >= ^starts_on and t.occurred_on <= ^ends_on
      )
      |> Repo.update_all(set: [budget_month_id: budget_month_id])

    count
  end

  def update_installment_group_card(group_id, credit_card_id) do
    {count, _} =
      TransactionSchema
      |> where([t], t.installment_group_id == ^group_id)
      |> Repo.update_all(set: [credit_card_id: credit_card_id])

    count
  end

  @doc "Lançamentos de um mês com dados da categoria, aplicando filtros opcionais."
  def list_by_budget_month(budget_month_id, filters \\ %{}) do
    from(t in TransactionSchema,
      left_join: c in CategorySchema,
      on: c.id == t.category_id,
      where: t.budget_month_id == ^budget_month_id,
      select: %{
        id: t.id,
        planned_transaction_id: t.planned_transaction_id,
        description: t.description,
        expected_amount: t.expected_amount,
        actual_amount: t.actual_amount,
        type: t.type,
        category_id: t.category_id,
        category_name: c.name,
        category_color: c.color,
        category_type: c.type,
        payment_method: t.payment_method,
        occurred_on: t.occurred_on,
        origin: t.origin,
        status: t.status,
        notes: t.notes,
        credit_card_id: t.credit_card_id,
        installment_group_id: t.installment_group_id,
        installment_number: t.installment_number,
        installments_total: t.installments_total,
        purchased_on: t.purchased_on,
        created_at: t.inserted_at,
        updated_at: t.updated_at
      }
    )
    |> maybe_filter_category_id(filters)
    |> maybe_filter_name(filters)
    |> maybe_filter_origin(filters)
    |> maybe_filter_category_type(filters)
    |> maybe_filter_start_date(filters)
    |> maybe_filter_end_date(filters)
    |> Repo.all()
  end

  @doc "Lançamentos não ignorados de meses existentes, por data de ocorrência."
  def list_for_analytics(%Date{} = start_date, %Date{} = end_date) do
    from(t in TransactionSchema,
      join: bm in BudgetMonthSchema,
      on: bm.id == t.budget_month_id,
      left_join: c in CategorySchema,
      on: c.id == t.category_id,
      where: t.occurred_on >= ^start_date and t.occurred_on <= ^end_date,
      where: t.status != :skipped,
      select: %{
        id: t.id,
        type: t.type,
        expected_amount: t.expected_amount,
        actual_amount: t.actual_amount,
        payment_method: t.payment_method,
        occurred_on: t.occurred_on,
        status: t.status,
        budget_month_id: t.budget_month_id,
        reference_year: bm.reference_year,
        reference_month: bm.reference_month,
        category_id: t.category_id,
        category_name: c.name,
        category_color: c.color
      }
    )
    |> Repo.all()
  end

  @doc "Lançamentos não ignorados dos meses informados, para relatórios."
  def list_report_rows(budget_month_ids) do
    from(t in TransactionSchema,
      left_join: c in CategorySchema,
      on: c.id == t.category_id,
      where: t.budget_month_id in ^budget_month_ids and t.status != :skipped,
      order_by: [asc: t.occurred_on, asc: t.description],
      select: %{
        id: t.id,
        budget_month_id: t.budget_month_id,
        planned_transaction_id: t.planned_transaction_id,
        description: t.description,
        expected_amount: t.expected_amount,
        actual_amount: t.actual_amount,
        type: t.type,
        category_id: t.category_id,
        category_name: c.name,
        category_color: c.color,
        category_type: c.type,
        payment_method: t.payment_method,
        occurred_on: t.occurred_on,
        origin: t.origin,
        status: t.status,
        notes: t.notes
      }
    )
    |> Repo.all()
  end

  @doc """
  Despesas de cartão (não ignoradas) usadas para montar faturas. Sem
  `card_id`, retorna as de todos os cartões.
  """
  def list_credit_card_rows(card_id \\ nil) do
    from(t in TransactionSchema,
      left_join: c in CategorySchema,
      on: c.id == t.category_id,
      where:
        t.payment_method == :credit_card and t.type == :expense and t.status != :skipped and
          not is_nil(t.credit_card_id),
      select: %{
        id: t.id,
        budget_month_id: t.budget_month_id,
        credit_card_id: t.credit_card_id,
        description: t.description,
        category_id: t.category_id,
        category_name: c.name,
        category_color: c.color,
        expected_amount: t.expected_amount,
        actual_amount: t.actual_amount,
        status: t.status,
        occurred_on: t.occurred_on,
        installment_number: t.installment_number,
        installments_total: t.installments_total,
        installment_group_id: t.installment_group_id,
        notes: t.notes
      }
    )
    |> maybe_filter_credit_card(card_id)
    |> Repo.all()
  end

  def category_in_use?(category_id) do
    TransactionSchema
    |> where([t], t.category_id == ^category_id)
    |> Repo.exists?()
  end

  defp maybe_filter_credit_card(query, nil), do: query

  defp maybe_filter_credit_card(query, card_id),
    do: from(t in query, where: t.credit_card_id == ^card_id)

  defp maybe_filter_category_id(query, %{category_id: category_id})
       when not is_nil(category_id) do
    from(q in query, where: q.category_id == ^category_id)
  end

  defp maybe_filter_category_id(query, _), do: query

  defp maybe_filter_name(query, %{name: name}) when is_binary(name) and byte_size(name) > 0 do
    pattern = "%" <> name <> "%"
    from(q in query, where: like(q.description, ^pattern))
  end

  defp maybe_filter_name(query, _), do: query

  defp maybe_filter_origin(query, %{origin: origin}) when origin in [:manual, :planned] do
    from(q in query, where: q.origin == ^origin)
  end

  defp maybe_filter_origin(query, _), do: query

  defp maybe_filter_category_type(query, %{category_type: category_type})
       when category_type in [:income, :expense] do
    from([_t, c] in query, where: c.type == ^category_type)
  end

  defp maybe_filter_category_type(query, _), do: query

  defp maybe_filter_start_date(query, %{start_date: %Date{} = start_date}) do
    from(q in query, where: q.occurred_on >= ^start_date)
  end

  defp maybe_filter_start_date(query, _), do: query

  defp maybe_filter_end_date(query, %{end_date: %Date{} = end_date}) do
    from(q in query, where: q.occurred_on <= ^end_date)
  end

  defp maybe_filter_end_date(query, _), do: query
end
