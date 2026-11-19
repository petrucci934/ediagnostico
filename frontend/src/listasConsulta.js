export async function carregarListaConsulta(
  url,
  campo,
  { signal, fetcher = globalThis.fetch } = {},
) {
  const resposta = await fetcher(url, { signal });
  if (!resposta.ok) throw new Error("Lista indisponível");
  const dados = await resposta.json();
  if (!Array.isArray(dados[campo])) throw new Error("Lista incompleta");
  return dados[campo];
}

export function mensagemFalhaConsulta(erro) {
  return erro instanceof TypeError || erro instanceof SyntaxError
    ? "Não foi possível concluir a consulta. Confira sua conexão e tente novamente."
    : erro?.message || "Não foi possível concluir a consulta. Tente novamente.";
}
