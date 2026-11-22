export const fiosTestador = [
  {
    id: "alimentacao",
    funcao: "Alimentação",
    cor: "vermelha",
    tinta: "#ef4444",
  },
  { id: "terra", funcao: "Terra", cor: "preta", tinta: "#22262b" },
  { id: "sinal", funcao: "Sinal", cor: "verde", tinta: "#19bd79" },
];

export function leituraAcelerador(ligado, curso, cenario) {
  const ativo = ligado;
  const giro = Math.max(0, Math.min(100, Number(curso) || 0));
  return {
    ativo,
    brilho: ativo
      ? cenario === "travado"
        ? 0.58
        : 0.12 + (0.88 * giro) / 100
      : 0,
  };
}

export const exerciciosTestador = {
  hallMotor: {
    titulo: "Hall do motor",
    aba: "Sensores Hall",
    chicotes: [3],
    recorte: [522, 166, 490, 367],
    modo: "rotacao",
    controle: "Posição da roda",
    unidade: "°",
    max: 359,
    falha: "Hall B sem comutação",
    grupo: "Ha / Hb / Hc",
    conexao:
      "O conector de cinco fios do motor já está ligado ao chicote 3: alimentação, terra e três sinais Hall. As cores da foto são ilustrativas; confirme a função e a pinagem no equipamento real.",
    instrucao:
      "Ligue o testador e use Girar devagar ou mova a posição da roda. Observe Ha, Hb e Hc. Ao parar, os sensores podem manter seu último estado; não precisam apagar todos juntos.",
    bom: "Os três canais alternam conforme a posição do rotor. A sequência mostrada é um exemplo didático, não uma sequência universal de cores.",
    ruim: "Hb não comuta neste cenário. No equipamento real, isso pode indicar problema no sensor, alimentação, fio ou contato; confirme antes de substituir o Hall.",
  },
  fasesMotor: {
    titulo: "Fases do motor",
    aba: "Fases do motor",
    chicotes: [4],
    recorte: [16, 166, 492, 367],
    modo: "rotacao",
    controle: "Posição da roda",
    unidade: "°",
    max: 359,
    falha: "Canal B sem resposta",
    grupo: "XA / XB / XC",
    conexao:
      "As três garras do chicote 4 já estão presas individualmente ao cobre dos fios de fase do motor. Neste teste, o motor está separado da controladora.",
    instrucao:
      "Ligue o testador e gire a roda devagar. Observe XA, XB e XC. Nesta simulação, eles respondem durante o movimento e apagam quando o giro para.",
    bom: "Há resposta nos três canais durante o giro. Isso é uma verificação indicativa; não confirma isolação, resistência correta ou capacidade de operar sob carga.",
    ruim: "XB não responde no exemplo. Confira contato, cabo e enrolamento. Um único indicador apagado não basta para condenar o motor sem outras verificações.",
  },
  fasesControladora: {
    titulo: "Fases da controladora",
    aba: "Controladora",
    chicotes: [1, 2],
    recorte: [1026, 166, 494, 367],
    modo: "comando",
    controle: "Comando simulado",
    unidade: "%",
    max: 100,
    falha: "Canal B sem resposta",
    grupo: "A / B / C e C / B / A",
    externa: true,
    conexao:
      "As fases estão ligadas ao chicote 1. O chicote 2 representa a interface Hall usada pelo conjunto de referência. A alimentação da controladora e o comando são apenas virtuais, não uma instrução de energização real.",
    instrucao:
      "Ligue o testador e a controladora simulada. Aumente o comando e pressione Enviar comando. Observe a sequência dos seis indicadores superiores. Pare o comando antes de trocar o exercício.",
    bom: "Os seis indicadores participam da sequência didática. A ordem e a forma de onda de controladoras reais variam com o projeto; esta animação não mede tensão nem corrente.",
    ruim: "Os indicadores associados ao canal B não participam. Na oficina, confira alimentação, habilitação, comando, conexões e estágio de potência antes de concluir a causa.",
  },
  hallControladora: {
    titulo: "Hall da controladora",
    aba: "Controladora",
    chicotes: [2],
    recorte: [16, 615, 492, 380],
    modo: "alimentacao",
    falha: "Sem alimentação auxiliar",
    grupo: "5 V",
    externa: true,
    conexao:
      "O conector de cinco fios da controladora já está no chicote 2. Neste exercício, observamos apenas a presença da alimentação auxiliar pelo indicador 5 V; os três sinais Hall não são saídas de posição da controladora.",
    instrucao:
      "Ligue o testador e alterne a controladora simulada entre ligada e desligada. Compare os cenários. O LED Bateria pertence ao testador; o LED 5 V representa a alimentação auxiliar da controladora.",
    bom: "Com a controladora simulada ligada, o indicador 5 V acende. É um exemplo de presença de alimentação; não é uma medição precisa nem valida todos os circuitos da interface Hall.",
    ruim: "O indicador 5 V permanece apagado, apesar da controladora simulada ligada. No equipamento real, confirme alimentação principal, habilitação, proteção, cabos e alimentação auxiliar com instrumento adequado.",
  },
  acelerador: {
    titulo: "Acelerador",
    aba: "Acelerador",
    chicotes: [5],
    modo: "acelerador",
    controle: "Giro do punho",
    unidade: "%",
    max: 100,
    falha: "Sinal travado",
    grupo: "Acelerador",
    conexao:
      "O chicote 5 já está conectado. Neste exemplo: vermelha para alimentação, preta para terra e verde para sinal. Cada garra prende o metal de um único fio. As cores da prancha não substituem a identificação funcional.",
    instrucao:
      "Ligue o testador e gire o punho do repouso ao fim do curso. O LED Bateria permanece aceso; o LED Acelerador varia com o giro. No teclado, use as setas no controle.",
    bom: "O brilho do LED Acelerador aumenta gradualmente. O sinal acompanha o giro neste exemplo simulado.",
    ruim: "O brilho permanece fixo, mesmo ao girar o punho. Confirme alimentação, terra e conexões antes de concluir a causa no equipamento real.",
  },
  freio: {
    titulo: "Manete de freio",
    aba: "Freio",
    chicotes: [5],
    recorte: [1026, 615, 494, 380],
    modo: "freio",
    falha: "Sinal não comuta",
    grupo: "Acelerador (compartilhado)",
    conexao:
      "O chicote 5 é compartilhado com o teste de acelerador. Aqui é representada uma chave de freio de dois fios, normalmente aberta. A garra não utilizada fica isolada. Existem sensores e lógicas diferentes; confirme o manual.",
    instrucao:
      "Ligue o testador, pressione Acionar manete e depois Soltar manete. Observe o indicador compartilhado, identificado como Acelerador no painel deste exemplo.",
    bom: "Neste exemplo, o indicador acende ao acionar a manete e apaga ao soltar. A comutação digital é diferente da variação gradual do acelerador.",
    ruim: "O indicador não muda ao acionar a manete. Confira a chave ou sensor, a compatibilidade de lógica e os contatos; não conclua o defeito apenas por este exemplo.",
  },
};

const estadosHall = [
  [1, 0, 0],
  [1, 1, 0],
  [0, 1, 0],
  [0, 1, 1],
  [0, 0, 1],
  [1, 0, 1],
];
const paresFases = [
  [0, 4],
  [0, 3],
  [1, 3],
  [1, 5],
  [2, 5],
  [2, 4],
];

export function ledsTestador({
  teste,
  ligado,
  valor = 0,
  cenario = "normal",
  passo = 0,
  movimento = false,
  externa = false,
}) {
  const leds = Array(15).fill(0);
  if (!ligado || !exerciciosTestador[teste]) return leds;
  leds[12] = 1; // Alimentação do próprio testador.
  const falha = cenario !== "normal";
  const posicao = Math.floor(Math.max(0, Number(valor) || 0) / 60) % 6;
  if (teste === "acelerador")
    leds[13] = leituraAcelerador(
      true,
      valor,
      falha ? "travado" : "normal",
    ).brilho;
  if (teste === "freio") leds[13] = !falha && valor > 0 ? 1 : 0;
  if (teste === "hallMotor")
    estadosHall[posicao].forEach((on, i) => {
      leds[6 + i] = falha && i === 1 ? 0 : on;
    });
  if (teste === "fasesMotor" && movimento) {
    const canais = [
      [1, 0, 1],
      [1, 1, 0],
      [0, 1, 1],
      [1, 0, 1],
      [1, 1, 0],
      [0, 1, 1],
    ][posicao];
    canais.forEach((on, i) => {
      leds[9 + i] = falha && i === 1 ? 0 : on;
    });
  }
  if (teste === "fasesControladora" && externa && movimento && valor > 0) {
    paresFases[((passo % 6) + 6) % 6].forEach((i) => {
      if (!(falha && [1, 4].includes(i))) leds[i] = 1;
    });
  }
  if (teste === "hallControladora" && externa && !falha) leds[14] = 1;
  return leds;
}

export const posicoesLeds = [
  [692.2, 111],
  [763.5, 111],
  [834.8, 111],
  [692.2, 173],
  [763.5, 173],
  [834.8, 173],
  [692.2, 237],
  [763.5, 237],
  [834.8, 237],
  [692.2, 301],
  [763.5, 301],
  [834.8, 301],
  [692.2, 363.6],
  [763.5, 363.6],
  [834.8, 363.6],
];
export const nomesLeds = [
  "A superior",
  "B superior",
  "C superior",
  "C inferior",
  "B inferior",
  "A inferior",
  "Ha",
  "Hb",
  "Hc",
  "XA",
  "XB",
  "XC",
  "Bateria",
  "Acelerador",
  "5 V",
];
