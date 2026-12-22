defmodule SolarisCore.Application.Queries.GetCreditCardInvoices do
  alias SolarisCore.Finance.Domain.CreditCard.Invoice
  alias SolarisCore.Infrastructure.Repositories.CreditCardRepo
  alias SolarisCore.Infrastructure.Repositories.TransactionRepo

  @spec execute(String.t()) :: {:ok, map()} | {:error, :credit_card_not_found}
  def execute(card_id) do
    with {:ok, card} <- fetch_credit_card(card_id) do
      invoices = Invoice.build(card, TransactionRepo.list_credit_card_rows(card.id))
      current_invoice = Invoice.current(invoices)
      future_invoices = Invoice.future(invoices, current_invoice)

      {:ok, %{current_invoice: current_invoice, future_invoices: future_invoices}}
    end
  end

  defp fetch_credit_card(id) do
    case CreditCardRepo.get(id) do
      {:error, :not_found} -> {:error, :credit_card_not_found}
      result -> result
    end
  end
end
