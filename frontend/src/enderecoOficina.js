export const camposEndereco = {
  rua: "Logradouro",
  numero: "Número",
  complemento: "Complemento",
  bairro: "Bairro",
  cidade: "Cidade",
  uf: "UF",
  cep: "CEP",
};

export function lerEndereco(valor) {
  if (!valor) return {};
  const dados = {};
  for (const linha of valor.split("\n")) {
    const chave = Object.keys(camposEndereco).find((k) =>
      linha.startsWith(camposEndereco[k] + ": "),
    );
    if (!chave || chave in dados) return { rua: valor };
    dados[chave] = linha.slice(camposEndereco[chave].length + 2);
  }
  return dados;
}

export function gravarEndereco(dados) {
  return Object.entries(camposEndereco)
    .filter(([k]) => dados[k])
    .map(([k, nome]) => nome + ": " + dados[k])
    .join("\n");
}

export function linhasEndereco(valor, mapa = false) {
  const d = lerEndereco(valor);
  return [
    [d.rua, d.numero, !mapa && d.complemento].filter(Boolean).join(", "),
    [d.bairro, d.cidade, d.uf].filter(Boolean).join(" – "),
    d.cep && "CEP " + d.cep,
  ].filter(Boolean);
}

export async function consultarCep(cep, signal) {
  const numero = cep.replace(/-/g, "");
  if (!/^\d{8}$/.test(numero)) throw Error("CEP incompleto");
  const resposta = await fetch(
    "https://viacep.com.br/ws/" + numero + "/json/",
    {
      signal,
      credentials: "omit",
      referrerPolicy: "no-referrer",
    },
  );
  if (!resposta.ok) throw Error("Consulta indisponível");
  const dados = await resposta.json();
  if (dados.erro) return null;
  const limpar = (campo) =>
    typeof campo === "string" ? campo.replace(/\s+/g, " ").trim() : "";
  if (
    limpar(dados.cep).replace("-", "") !== numero ||
    !limpar(dados.localidade) ||
    !/^[A-Z]{2}$/.test(dados.uf)
  )
    throw Error("Resposta inválida");
  return {
    rua: limpar(dados.logradouro),
    bairro: limpar(dados.bairro),
    cidade: limpar(dados.localidade),
    uf: dados.uf,
  };
}
