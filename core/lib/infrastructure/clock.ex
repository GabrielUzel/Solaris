defmodule SolarisCore.Infrastructure.Clock do
  @moduledoc """
  Data "de hoje" no fuso horário local da máquina.

  O app roda no desktop do usuário: o mês orçamentário deve virar à
  meia-noite local, não à meia-noite UTC (no Brasil isso adiantaria a virada
  em 3 horas).
  """

  @spec today() :: Date.t()
  def today do
    NaiveDateTime.local_now() |> NaiveDateTime.to_date()
  end
end
