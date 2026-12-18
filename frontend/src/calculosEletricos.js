const fmt = new Intl.NumberFormat("pt-BR", { maximumSignificantDigits: 8 });
export const settings = {
  resistor: [
    "Identificador de resistores",
    "Leia a marcação SMD ou selecione as cores do resistor.",
  ],
  ohm: [
    "Lei de Ohm",
    "Escolha a grandeza que deseja calcular e informe as outras duas.",
  ],
  power: [
    "Potência elétrica",
    "Calcule a potência em watts em um circuito de corrente contínua.",
  ],
  energy: [
    "Energia e capacidade",
    "Use a tensão nominal do pack de bateria para converter entre Wh e Ah.",
  ],
};
export const colors = [
  "Preto",
  "Marrom",
  "Vermelho",
  "Laranja",
  "Amarelo",
  "Verde",
  "Azul",
  "Violeta",
  "Cinza",
  "Branco",
];
const eia = [
  100, 102, 105, 107, 110, 113, 115, 118, 121, 124, 127, 130, 133, 137, 140,
  143, 147, 150, 154, 158, 162, 165, 169, 174, 178, 182, 187, 191, 196, 200,
  205, 210, 215, 221, 226, 232, 237, 243, 249, 255, 261, 267, 274, 280, 287,
  294, 301, 309, 316, 324, 332, 340, 348, 357, 365, 374, 383, 392, 402, 412,
  422, 432, 442, 453, 464, 475, 487, 499, 511, 523, 536, 549, 562, 576, 590,
  604, 619, 634, 649, 665, 681, 698, 715, 732, 750, 768, 787, 806, 825, 845,
  866, 887, 909, 931, 953, 976,
];
const multipliers = {
  Z: -3,
  Y: -2,
  R: -2,
  X: -1,
  S: -1,
  A: 0,
  B: 1,
  C: 2,
  D: 3,
  E: 4,
  F: 5,
  H: 1,
};
export const tools = {
  ohm: [
    [
      "Tensão (V)",
      "Corrente (A)",
      "Resistência (Ω)",
      "V",
      "V = I × R",
      "2",
      "10",
      (a, b) => a * b,
    ],
    [
      "Corrente (A)",
      "Tensão (V)",
      "Resistência (Ω)",
      "A",
      "I = V ÷ R",
      "20",
      "10",
      (a, b) => a / b,
      true,
    ],
    [
      "Resistência (Ω)",
      "Tensão (V)",
      "Corrente (A)",
      "Ω",
      "R = V ÷ I",
      "20",
      "2",
      (a, b) => a / b,
      true,
    ],
  ],
  power: [
    [
      "Tensão e corrente",
      "Tensão (V)",
      "Corrente (A)",
      "W",
      "P = V × I",
      "48",
      "10",
      (a, b) => a * b,
    ],
    [
      "Corrente e resistência",
      "Corrente (A)",
      "Resistência (Ω)",
      "W",
      "P = I² × R",
      "2",
      "10",
      (a, b) => a * a * b,
    ],
    [
      "Tensão e resistência",
      "Tensão (V)",
      "Resistência (Ω)",
      "W",
      "P = V² ÷ R",
      "20",
      "10",
      (a, b) => (a * a) / b,
      true,
    ],
  ],
  energy: [
    [
      "Wh → Ah",
      "Energia (Wh)",
      "Tensão nominal (V)",
      "Ah",
      "Ah = Wh ÷ V",
      "480",
      "48",
      (a, b) => a / b,
      true,
    ],
    [
      "Ah → Wh",
      "Capacidade (Ah)",
      "Tensão nominal (V)",
      "Wh",
      "Wh = Ah × V",
      "10",
      "48",
      (a, b) => a * b,
    ],
  ],
};
export function parseDecimal(value) {
  const clean = value.trim().replace(",", ".");
  return /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(clean) ? Number(clean) : NaN;
}
export function decodeSmd(value) {
  const code = value.trim().toUpperCase();
  if (/^0{1,4}$/.test(code)) return 0;
  if (/^\d*R\d*$/.test(code) && /\d/.test(code))
    return Number(code.replace("R", "."));
  if (/^\d{3,4}$/.test(code))
    return Number(code.slice(0, -1)) * 10 ** Number(code.slice(-1));
  const match = /^(\d{2})([ZYRXSABCDEFH])$/.exec(code);
  return match ? eia[Number(match[1]) - 1] * 10 ** multipliers[match[2]] : NaN;
}
export function ohms(value) {
  if (value >= 1e6) return fmt.format(value / 1e6) + " MΩ";
  if (value >= 1e3) return fmt.format(value / 1e3) + " kΩ";
  return fmt.format(value) + " Ω";
}

export function calcularMotorBldc(
  kv,
  tensao,
  originais,
  novas,
  origem,
  destino,
) {
  if (
    ![kv, tensao].every((valor) => Number.isFinite(valor) && valor > 0) ||
    ![originais, novas].every(
      (valor) => Number.isSafeInteger(valor) && valor > 0,
    )
  ) {
    return null;
  }
  const fator = { estrela: 1, triangulo: Math.sqrt(3) };
  const razao = (originais / novas) * (fator[destino] / fator[origem]);
  const novoKv = kv * razao;
  const rpm = novoKv * tensao;
  if (![novoKv, rpm].every((valor) => Number.isFinite(valor) && valor > 0))
    return null;

  return { novoKv, rpm, variacaoKv: razao - 1, variacaoKt: 1 / razao - 1 };
}
