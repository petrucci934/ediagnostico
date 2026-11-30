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

export async function buscarRespostaCodigo(
  codigo,
  urlParaCodigo,
  { fetcher = globalThis.fetch, consultaAtiva = () => true } = {},
) {
  const resposta = await fetcher(urlParaCodigo(codigo));
  const formatoLegado = codigo.replace(
    /^([A-Z]+)0*(\d+)$/,
    (_, letras, numeros) => letras + numeros.padStart(3, "0"),
  );
  if (resposta.status === 404 && formatoLegado !== codigo && consultaAtiva()) {
    const alternativa = await fetcher(urlParaCodigo(formatoLegado));
    if (alternativa.status !== 404) {
      return { resposta: alternativa, codigoConsultado: formatoLegado };
    }
  }
  return { resposta, codigoConsultado: codigo };
}
