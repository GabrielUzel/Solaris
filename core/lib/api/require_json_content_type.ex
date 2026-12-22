defmodule SolarisCoreWeb.Api.RequireJsonContentType do
  @moduledoc """
  Exige `Content-Type: application/json` em requisições POST para a API.

  A API escuta em localhost sem autenticação. Requisições "simples" de um
  site qualquer aberto no navegador (form POST, `fetch` sem corpo ou com
  `text/plain`) não passam por preflight de CORS e poderiam disparar
  mutations, com a query na própria URL. Um content-type JSON força o
  preflight, que o CORS do endpoint bloqueia para origens desconhecidas.
  """

  @behaviour Plug

  import Plug.Conn

  def init(opts), do: opts

  def call(%Plug.Conn{method: "POST"} = conn, _opts) do
    if json_content_type?(conn) do
      conn
    else
      conn
      |> put_resp_content_type("application/json")
      |> send_resp(415, ~s({"errors":[{"message":"Content-Type deve ser application/json"}]}))
      |> halt()
    end
  end

  def call(conn, _opts), do: conn

  defp json_content_type?(conn) do
    conn
    |> get_req_header("content-type")
    |> Enum.any?(&String.starts_with?(String.downcase(&1), "application/json"))
  end
end
