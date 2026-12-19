export function mensagemServico(cliente, item) {
  const preco = Number(item.preco).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
  const veiculo = cliente.veiculo ? " para " + cliente.veiculo : "";
  const prazo = item.prazo ? " (" + item.prazo + ")" : "";
  return [
    "Olá! Sou " + cliente.nome + ".",
    "Tenho interesse em " + item.nome + prazo + veiculo + ".",
    "Vi o valor de referência de " +
      preco +
      " na tabela. Pode confirmar o preço e a disponibilidade?",
  ].join("\n");
}

export function contatosDaTabela(historico) {
  const contatos = new Map();
  for (const servico of historico) {
    if (!servico.direto) continue;
    const chave = servico.mecanico_id ?? servico.id;
    if (!contatos.has(chave)) contatos.set(chave, servico);
  }
  return [...contatos.values()];
}

export function chaveServico(item) {
  return item.id != null
    ? "oficina:" + item.id
    : item.prazo
      ? "revisao:" + item.nome
      : "servico:" + item.nome;
}

const reais = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});
export function totalPedido(itens) {
  return reais.format(
    itens.reduce((s, i) => s + Math.round(Number(i.preco) * 100), 0) / 100,
  );
}

export function mensagemPedido(cliente, itens) {
  if (itens.length === 1) return mensagemServico(cliente, itens[0]);
  return [
    "Olá! Sou " + cliente.nome + ".",
    "Tenho interesse nestes serviços" +
      (cliente.veiculo ? " para " + cliente.veiculo : "") +
      ":",
    ...itens.map(
      (i) =>
        "• " +
        i.nome +
        (i.prazo ? " (" + i.prazo + ")" : "") +
        " — " +
        reais.format(i.preco),
    ),
    "Total estimado: " + totalPedido(itens) + ".",
    "Pode confirmar os valores e a disponibilidade?",
  ].join("\n");
}
