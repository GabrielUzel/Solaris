defmodule SolarisCore.Repo.Migrations.AddCostBasisToInvestmentTransactions do
  use Ecto.Migration

  # Custo baixado por um resgate de renda fixa (centavos de BRL), calculado
  # proporcionalmente ao valor de mercado na data do resgate. Nulo para as
  # demais transações e para resgates registrados antes desta coluna.
  def change do
    alter table(:investment_transactions) do
      add(:cost_basis_cents, :bigint)
    end
  end
end
