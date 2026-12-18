const diagnostico = {
  id: "diagnostico",
  texto: "Diagnóstico",
  tela: "diagnostico",
  abaCliente: "falhas",
};
const tabelaServicos = {
  id: "tabela-servicos",
  texto: "Tabela de serviços",
  tela: "diagnostico",
  abaCliente: "tabela",
};
const itensMecanico = [
  {
    id: "trilha-conhecimento",
    texto: "Trilha do Conhecimento",
    tela: "trilha-conhecimento",
  },
  {
    id: "biblioteca",
    texto: "Biblioteca Técnica",
    tela: "testes",
    abaTeste: "biblioteca",
  },
  {
    id: "novo-teste",
    texto: "Novo teste",
    tela: "testes",
    abaTeste: "novo-teste",
  },
  {
    id: "historico-testes",
    texto: "Histórico de testes",
    tela: "testes",
    abaTeste: "historico-testes",
  },
  {
    id: "precificacao",
    texto: "Precificação de Serviços",
    tela: "precificacao",
  },
  {
    id: "orcamento",
    texto: "Orçamento",
    tela: "testes",
    abaTeste: "orcamento",
  },
  { id: "atendimentos", texto: "Atendimentos", tela: "atendimentos" },
  {
    id: "cadastros",
    texto: "Cadastros da oficina",
    tela: "cadastros",
  },
];

export function obterMenuPrincipal({
  perfil = "",
  usuarioLogado = null,
  perfilEscolhido = "",
} = {}) {
  const perfilAtual = usuarioLogado?.perfil || perfil;
  if (perfilAtual === "admin") {
    return usuarioLogado?.deve_trocar_credenciais
      ? []
      : [
          {
            id: "administracao",
            texto: "Administrador",
            tela: "administracao",
          },
        ];
  }
  if (perfilAtual === "mecanico" && perfilEscolhido === "cliente")
    return [diagnostico, tabelaServicos];
  if (perfilAtual === "mecanico")
    return [
      { ...diagnostico, grupo: "atendimento" },
      ...[
        "novo-teste",
        "historico-testes",
        "orcamento",
        "atendimentos",
        "trilha-conhecimento",
        "biblioteca",
        "precificacao",
        "cadastros",
      ].map((id) => ({
        ...itensMecanico.find((item) => item.id === id),
        grupo: ["trilha-conhecimento", "biblioteca"].includes(id)
          ? "conhecimento"
          : ["precificacao", "cadastros"].includes(id)
            ? "oficina"
            : "atendimento",
      })),
    ];
  if (
    perfilAtual === "cliente" ||
    (!perfilAtual && perfilEscolhido === "cliente")
  )
    return [diagnostico, tabelaServicos];
  return [diagnostico];
}

export function itemMenuAtivo(item, estado) {
  if (estado.telaAtual !== item.tela) return false;
  if (item.abaTeste) return estado.abaTeste === item.abaTeste;
  if (item.abaCliente) return estado.abaCliente === item.abaCliente;
  if (item.abaCadastroInicial)
    return estado.abaCadastroInicial === item.abaCadastroInicial;
  return true;
}

export function agruparMenuPrincipal(itens) {
  if (!itens.some((item) => item.grupo))
    return [{ id: "principal", titulo: "", itens }];
  return [
    ["atendimento", "Atendimento"],
    ["conhecimento", "Conhecimento"],
    ["oficina", "Oficina"],
  ]
    .map(([id, titulo]) => ({
      id,
      titulo,
      itens: itens.filter((item) => item.grupo === id),
    }))
    .filter((grupo) => grupo.itens.length);
}
