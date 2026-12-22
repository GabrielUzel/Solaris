defmodule SolarisCore.Application.Queries.ListCreditCards do
  alias SolarisCore.Finance.Domain.CreditCard.Invoice
  alias SolarisCore.Infrastructure.Clock
  alias SolarisCore.Infrastructure.Repositories.CreditCardRepo
  alias SolarisCore.Infrastructure.Repositories.TransactionRepo

  @spec execute() :: {:ok, [map()]}
  def execute do
    cards = CreditCardRepo.list_all()
    rows_by_card = rows_by_card_id(TransactionRepo.list_credit_card_rows())
    today = Clock.today()

    credit_cards =
      Enum.map(cards, fn card ->
        invoices = Invoice.build(card, Map.get(rows_by_card, card.id, []))
        current_invoice = Invoice.current(invoices)

        %{
          id: card.id,
          name: card.name,
          bank: card.bank,
          closing_day: card.closing_day,
          due_day: card.due_day,
          active: card.active,
          current_invoice: current_invoice,
          has_overdue_invoice: current_invoice != nil and Invoice.overdue?(current_invoice, today)
        }
      end)

    {:ok, credit_cards}
  end

  defp rows_by_card_id(rows), do: Enum.group_by(rows, & &1.credit_card_id)
end
