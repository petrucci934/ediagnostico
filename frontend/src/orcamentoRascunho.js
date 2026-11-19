export function chaveStorageRascunho(chave) {
  return typeof chave === "string" && chave.trim()
    ? `ediagnostico:orcamento:v1:${encodeURIComponent(chave)}`
    : null;
}

export function validarRascunho(dados) {
  if (
    !dados ||
    dados.versao !== 1 ||
    !Array.isArray(dados.selecionados) ||
    typeof dados.veiculo !== "string" ||
    typeof dados.observacoes !== "string" ||
    !["string", "number"].includes(typeof dados.clienteId) ||
    dados.selecionados.some((id) => !["string", "number"].includes(typeof id))
  ) {
    throw new Error("Rascunho inválido");
  }
  return {
    clienteId: String(dados.clienteId),
    veiculo: dados.veiculo,
    observacoes: dados.observacoes,
    selecionados: [...new Set(dados.selecionados.map(String))],
  };
}

export function lerRascunho(chave, obterStorage = () => window.localStorage) {
  const vazio = {
    clienteId: "",
    veiculo: "",
    observacoes: "",
    selecionados: [],
  };
  if (!chaveStorageRascunho(chave))
    return { dados: vazio, status: "sem-chave" };
  try {
    const texto = obterStorage().getItem(chaveStorageRascunho(chave));
    return texto
      ? { dados: validarRascunho(JSON.parse(texto)), status: "salvo" }
      : { dados: vazio, status: "novo" };
  } catch {
    return { dados: vazio, status: "indisponivel" };
  }
}

export function salvarRascunho(
  chave,
  dados,
  obterStorage = () => window.localStorage,
) {
  const storageKey = chaveStorageRascunho(chave);
  if (!storageKey) return "sem-chave";
  try {
    const seguro = validarRascunho({ ...dados, versao: 1 });
    obterStorage().setItem(
      storageKey,
      JSON.stringify({ versao: 1, ...seguro }),
    );
    return "salvo";
  } catch {
    return "indisponivel";
  }
}
