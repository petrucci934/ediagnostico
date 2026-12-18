import { chaveOficina } from "./oficina.js";
import { calcularCustoHora } from "./calculosPrecificacao.js";
const configuracaoPadrao = {
  inicioSemana: "08:00",
  fimSemana: "18:00",
  almocoSemana: 60,
  inicioSabado: "08:00",
  fimSabado: "12:00",
  almocoSabado: 0,
  despesas: {},
  produtividade: 70,
  margem: 30,
};

function carregarConfiguracao(CHAVE_PRECIFICACAO) {
  try {
    const salva = localStorage.getItem(CHAVE_PRECIFICACAO);
    if (!salva) return null;

    const dados = JSON.parse(salva);

    return {
      ...configuracaoPadrao,
      ...dados,
      despesas: {
        ...configuracaoPadrao.despesas,
        ...(dados.despesas || {}),
      },
    };
  } catch {
    return null;
  }
}

export const servicos = [
  {
    nome: "Inspeção de segurança completa",
    descricao: "Pneus, freios, luzes, buzina, retrovisor e instrumentos",
    minutos: 60,
    categoria: "Segurança e inspeção geral",
  },
  {
    nome: "Ajuste de freios",
    descricao: "Regulagem de folga, cabo e pastilhas",
    minutos: 30,
    categoria: "Freios",
  },
  {
    nome: "Troca de pastilhas de freio",
    descricao: "Substituição e regulagem; peças à parte",
    minutos: 30,
    categoria: "Freios",
  },
  {
    nome: "Inspeção e calibragem de pneus",
    descricao: "Pressão, desgaste e sulcos",
    minutos: 15,
    categoria: "Pneus e rodas",
  },
  {
    nome: "Troca de pneu",
    descricao: "Dianteiro ou traseiro; peça à parte",
    minutos: 30,
    categoria: "Pneus e rodas",
  },
  {
    nome: "Inspeção da bateria",
    descricao: "Carga, tensão e estado geral",
    minutos: 30,
    categoria: "Bateria e sistema elétrico",
  },
  {
    nome: "Inspeção do sistema elétrico",
    descricao: "Controlador, chicote, fusíveis e conexões",
    minutos: 60,
    categoria: "Bateria e sistema elétrico",
  },
  {
    nome: "Diagnóstico de falha elétrica",
    descricao: "Controlador, motor ou circuito",
    minutos: 60,
    categoria: "Bateria e sistema elétrico",
  },
  {
    nome: "Inspeção do motor elétrico",
    descricao: "Fiação, fixação e funcionamento",
    minutos: 30,
    categoria: "Motor, suspensão e transmissão",
  },
  {
    nome: "Inspeção da suspensão",
    descricao: "Amortecedores, curso e vazamentos",
    minutos: 30,
    categoria: "Motor, suspensão e transmissão",
  },
  {
    nome: "Lubrificação e ajuste de cabos",
    descricao: "Peças rotativas e transmissão",
    minutos: 30,
    categoria: "Motor, suspensão e transmissão",
  },
  {
    nome: "Inspeção de iluminação",
    descricao: "Faróis, setas, lanterna e luz de freio",
    minutos: 15,
    categoria: "Iluminação",
  },
];

export const revisoesPadrao = [
  {
    nome: "Revisão 1",
    prazo: "2º mês ou 300 km",
    mes: 2,
    descricao:
      "Inspeção completa de segurança, bateria, motor, controlador e carregador",
    preco: 350,
  },
  {
    nome: "Revisão 2",
    prazo: "5º mês",
    mes: 5,
    descricao: "Revisão completa trimestral",
    preco: 350,
  },
  {
    nome: "Revisão 3",
    prazo: "8º mês",
    mes: 8,
    descricao:
      "Revisão completa + verificação aprofundada de bateria e elétrica",
    preco: 450,
  },
  {
    nome: "Revisão 4",
    prazo: "11º mês",
    mes: 11,
    descricao: "Revisão completa trimestral",
    preco: 350,
  },
  {
    nome: "Revisão 5",
    prazo: "14º mês",
    mes: 14,
    descricao: "Revisão completa + inspeção de freios e pastilhas",
    preco: 480,
  },
  {
    nome: "Revisão 6",
    prazo: "17º mês",
    mes: 17,
    descricao: "Revisão completa trimestral",
    preco: 350,
  },
  {
    nome: "Revisão 7",
    prazo: "20º mês",
    mes: 20,
    descricao:
      "Revisão completa + verificação aprofundada de bateria e elétrica",
    preco: 450,
  },
  {
    nome: "Revisão 8",
    prazo: "23º mês",
    mes: 23,
    descricao: "Revisão completa trimestral",
    preco: 350,
  },
  {
    nome: "Revisão 9",
    prazo: "26º mês",
    mes: 26,
    descricao: "Revisão completa + inspeção de freios",
    preco: 480,
  },
  {
    nome: "Revisão 10",
    prazo: "29º mês",
    mes: 29,
    descricao: "Revisão completa trimestral",
    preco: 350,
  },
  {
    nome: "Revisão 11",
    prazo: "32º mês",
    mes: 32,
    descricao: "Revisão completa + verificação de bateria",
    preco: 450,
  },
  {
    nome: "Revisão 12",
    prazo: "35º mês",
    mes: 35,
    descricao: "Revisão completa trimestral",
    preco: 350,
  },
];

export const categoriasReferencia = ["Serviços de referência", "Plano de revisões"];

export function ehReferencia(item) {
  if (item.tipo !== "servico") return false;
  const grupo = categoriasReferencia.indexOf(item.categoria);
  return grupo >= 0 && [servicos, revisoesPadrao][grupo].some(r => r.nome === item.nome);
}

export function referenciasOficina(usuario, itens) {
  const config = usuario ? carregarConfiguracao(chaveOficina("ediagnostico-precificacao", usuario)) : null;
  const custo = config ? calcularCustoHora(config) : 0;
  const margem = Number(config?.margem);
  const calculada = custo / (1 - margem / 100);
  const hora = Number.isFinite(calculada) && calculada > 0 && margem >= 0 ? calculada : 200;
  const salvos = new Map(itens.filter(ehReferencia).map(item => [item.nome, item]));
  function aplicar(item) {
    const salvo = salvos.get(item.nome);
    const padrao = item.preco ?? Math.round(hora * item.minutos / 60 * 100) / 100;
    return { ...item, preco: salvo ? Number(salvo.preco) : padrao, catalogoId: salvo?.id };
  }
  return { hora, individuais: servicos.map(aplicar), revisoes: revisoesPadrao.map(aplicar) };
}
