export const modosBancada = [
  { id: "off", nome: "Desligado", simbolo: "OFF", angulo: -130 },
  { id: "tensao", nome: "Tensão contínua (V)", simbolo: "V ⎓", angulo: -80 },
  { id: "resistencia", nome: "Resistência (Ω)", simbolo: "Ω", angulo: -25 },
  { id: "capacitancia", nome: "Capacitância (µF)", simbolo: "µF", angulo: 30 },
  { id: "diodo", nome: "Teste de diodo (V)", simbolo: "▷|", angulo: 85 },
  {
    id: "continuidade",
    nome: "Continuidade (bip / Ω)",
    simbolo: "BIP",
    angulo: 140,
  },
];
const fluke = "https://www.fluke.com/";
export const exerciciosBancada = {
  mosfet: {
    nome: "MOSFET",
    titulo: "MOSFET canal N",
    modo: "diodo",
    terminais: ["G", "D", "S"],
    estados: { bom: "Bom", curto: "Curto D–S", aberto: "Diodo interno aberto" },
    preparo:
      "Componente isolado, sem alimentação, com G ligado a S. Pinagem G–D–S do exemplo; confirme o datasheet do componente real.",
    pontas:
      "Vermelha em S, preta em D. Registre, inverta as pontas e compare os dois sentidos.",
    bom: "0,55 V no sentido S → D e OL no inverso. 0,55 V é um exemplo simulado da queda no diodo interno.",
    falha:
      "Próximo de 0 V nos dois sentidos sugere curto D–S. OL nos dois sentidos, neste modelo, representa o diodo interno aberto.",
    limite:
      "Este teste não comprova o funcionamento completo do MOSFET nem avalia sua capacidade de comutação.",
    fonte: {
      nome: "Infineon — IRF3205, pinagem e diodo interno",
      url: "https://www.infineon.com/dgdl/Infineon-IRF3205-DataSheet-v01_01-EN.pdf?fileId=5546d462533600a4015355def244190a",
    },
  },
  capacitor: {
    nome: "Capacitor",
    titulo: "Capacitor de 470 µF ±20%",
    modo: "capacitancia",
    terminais: ["+", "−"],
    estados: {
      bom: "Bom",
      alterado: "Capacitância reduzida",
      esr: "ESR elevada",
    },
    preparo:
      "Capacitor isolado e descarregado. No exercício, simule a descarga, meça em V ⎓ e confirme a leitura de 0 V antes de selecionar µF.",
    pontas: "Vermelha no positivo (+) e preta no negativo (−).",
    bom: "Nominal de 470 µF ±20%: faixa de 376 a 564 µF. O exemplo bom mostra 470 µF.",
    falha:
      "220 µF representa capacitância reduzida. No cenário ESR elevada, a leitura continua em 470 µF: a capacitância sozinha não revela essa falha.",
    limite:
      "Uma leitura dentro da tolerância não comprova ESR adequada. A descarga aqui é apenas uma mudança de estado da simulação.",
    fonte: {
      nome: "Fluke — medição de capacitância",
      url:
        fluke +
        "en-us/learn/blog/digital-multimeters/how-to-measure-capacitance",
    },
  },
  resistor: {
    nome: "Resistor",
    titulo: "Resistor de 100 Ω ±5%",
    modo: "resistencia",
    terminais: ["1", "2"],
    estados: { bom: "Bom", alterado: "Resistência alterada", aberto: "Aberto" },
    preparo: "Resistor isolado do circuito e sem tensão aplicada.",
    pontas: "Uma ponta em cada terminal; a polaridade não altera esta medição.",
    bom: "Faixa de 95 a 105 Ω. O exemplo bom mostra 100 Ω.",
    falha:
      "150 Ω fica fora da tolerância. OL, com escala adequada e contato correto, representa resistor aberto.",
    limite: "Caminhos em paralelo no circuito real podem alterar a leitura.",
    fonte: {
      nome: "Fluke — medição de resistência",
      url:
        fluke + "en/learn/blog/digital-multimeters/how-to-measure-resistance",
    },
  },
  diodo: {
    nome: "Diodo",
    titulo: "Diodo de silício",
    modo: "diodo",
    terminais: ["A", "K"],
    estados: { bom: "Bom", curto: "Em curto", aberto: "Aberto" },
    preparo:
      "Diodo isolado do circuito e sem tensão aplicada. A = ânodo; K = cátodo, identificado pela faixa.",
    pontas:
      "Vermelha em A, preta em K. Registre, inverta as pontas e compare os dois sentidos.",
    bom: "Cerca de 0,50 a 0,80 V no sentido direto e OL no inverso. O exercício usa 0,65 V como exemplo.",
    falha:
      "No cenário de curto, o exemplo mostra 0,00 V nos dois sentidos. OL nos dois sentidos representa diodo aberto.",
    limite:
      "A queda depende do diodo, da temperatura e do instrumento. Valores do exercício não são especificações de uma peça real.",
    fonte: {
      nome: "Fluke — teste de diodos",
      url: fluke + "en-gb/learn/blog/digital-multimeters/how-to-test-diodes",
    },
  },
  fusivel: {
    nome: "Fusível",
    titulo: "Fusível removido do circuito",
    modo: "continuidade",
    terminais: ["1", "2"],
    estados: { bom: "Bom", aberto: "Aberto" },
    preparo: "Fusível retirado do circuito, sem alimentação.",
    pontas: "Uma ponta em cada terminal, no modo continuidade.",
    bom: "Bip e resistência próxima de 0 Ω. O exemplo mostra 0,2 Ω.",
    falha: "Sem bip e OL representa fusível aberto.",
    limite:
      "A continuidade não informa a corrente nominal do fusível. OL significa circuito aberto neste exercício.",
    fonte: {
      nome: "Fluke — teste de fusíveis",
      url:
        fluke +
        "en-us/learn/blog/digital-multimeters/how-to-check-fuse-with-multimeter",
    },
  },
};

export function terminaisBancada(componente) {
  return (exerciciosBancada[componente]?.terminais || []).map(
    (nome, i, arr) => ({
      nome,
      x: arr.length === 3 ? 28 + i * 22 : 32 + i * 36,
      y: 58,
    }),
  );
}

export function medirBancada({
  componente,
  estado = "bom",
  modo = "off",
  vermelha,
  preta,
  gateLigado = true,
  descarregado = false,
  tensaoConferida = false,
}) {
  const semLeitura = (mensagem) => ({
    display: "—",
    unidade: "",
    bip: false,
    valida: false,
    mensagem,
  });
  const e = exerciciosBancada[componente];
  if (!e || !Object.hasOwn(e.estados, estado))
    return semLeitura("Escolha um exercício e um estado válido.");
  if (modo === "off")
    return { ...semLeitura("Selecione o modo do multímetro."), display: "OFF" };
  if (!e.terminais.includes(vermelha) || !e.terminais.includes(preta))
    return semLeitura("Posicione as duas pontas nos terminais.");
  if (vermelha === preta)
    return semLeitura("Coloque as pontas em terminais diferentes.");
  if (
    componente === "mosfet" &&
    ![vermelha, preta].every((t) => ["D", "S"].includes(t))
  )
    return semLeitura("Este exercício mede o diodo interno entre D e S.");
  const valor = (display, unidade, mensagem, extra = {}) => ({
    display,
    unidade,
    bip: false,
    valida: true,
    mensagem,
    podeRegistrar: modo === e.modo,
    ...extra,
  });
  if (modo === "tensao") {
    const v =
      componente === "capacitor" && !descarregado
        ? vermelha === "+"
          ? "12,0"
          : "−12,0"
        : "0,0";
    return valor(
      v,
      "V",
      v === "0,0"
        ? "Ausência de tensão no modelo simulado."
        : "Capacitor ainda carregado no modelo simulado.",
      { podeConfirmar: componente === "capacitor" && descarregado },
    );
  }
  if (modo !== e.modo)
    return semLeitura(
      `Para este exercício, selecione ${modosBancada.find((m) => m.id === e.modo).nome}.`,
    );
  if (componente === "mosfet" && !gateLigado)
    return semLeitura(
      "Ligue G a S para manter o MOSFET desligado neste exercício.",
    );
  if (componente === "capacitor") {
    if (!descarregado || !tensaoConferida)
      return semLeitura(
        "Antes de medir µF, simule a descarga e confirme 0 V no modo V ⎓.",
      );
    if (vermelha !== "+")
      return semLeitura(
        "Neste capacitor polarizado, use vermelha em + e preta em −.",
      );
    return valor(
      estado === "alterado" ? "220" : "470",
      "µF",
      estado === "esr"
        ? "Capacitância dentro da faixa, mesmo com ESR elevada. Este modo não mede ESR."
        : "Compare com a faixa de 376 a 564 µF.",
    );
  }
  if (e.modo === "diodo") {
    const direto = vermelha === (componente === "mosfet" ? "S" : "A");
    const orientacao = direto ? "direto" : "inverso";
    if (estado === "curto")
      return valor(
        "0,00",
        "V",
        "Queda próxima de zero nos dois sentidos no cenário de curto.",
        { orientacao },
      );
    if (estado === "aberto" || !direto)
      return valor("OL", "", "Sem condução no sentido medido.", { orientacao });
    return valor(
      componente === "mosfet" ? "0,55" : "0,65",
      "V",
      "Queda de tensão simulada no sentido direto.",
      { orientacao },
    );
  }
  if (estado === "aberto")
    return valor("OL", "", "Circuito aberto no exemplo. Sem bip.");
  if (componente === "fusivel")
    return valor("0,2", "Ω", "Continuidade detectada. Bip simulado.", {
      bip: true,
    });
  return valor(
    estado === "alterado" ? "150" : "100",
    "Ω",
    "Compare com a faixa de 95 a 105 Ω.",
  );
}

// O parecer usa somente as leituras registradas, nunca o cenário escolhido.
export function interpretarLeiturasBancada(componente, registros = []) {
  const resultado = (titulo, texto, tipo = "neutro") => ({
    titulo,
    texto,
    tipo,
  });
  const numero = (r) =>
    r?.display === "OL" ? NaN : Number(String(r?.display).replace(",", "."));
  const ultimo = registros.at(-1);
  if (!ultimo)
    return resultado(
      "Ainda falta medir",
      "Posicione as pontas e registre uma leitura. O parecer aparecerá aqui.",
    );
  if (["mosfet", "diodo"].includes(componente)) {
    const direto = registros.findLast((r) => r.orientacao === "direto");
    const inverso = registros.findLast((r) => r.orientacao === "inverso");
    if (!direto || !inverso)
      return resultado(
        "Compare os dois sentidos",
        "Uma leitura só não permite concluir. Inverta as pontas e registre o sentido que falta.",
      );
    const valido = (r) =>
      r.display === "OL"
        ? !r.unidade
        : r.unidade === "V" && Number.isFinite(numero(r));
    if (!valido(direto) || !valido(inverso))
      return resultado(
        "Leituras inconclusivas",
        "Confira o modo diodo, os contatos e as unidades antes de comparar.",
      );
    if (direto.display === "OL" && inverso.display === "OL")
      return resultado(
        "Indício de circuito aberto",
        componente === "mosfet"
          ? "OL nos dois sentidos representa diodo interno aberto neste exemplo. O MOSFET apresenta defeito no cenário simulado."
          : "OL nos dois sentidos indica que o diodo não conduz no exemplo: indício de diodo aberto.",
        "falha",
      );
    if (
      numero(direto) >= 0 &&
      numero(direto) <= 0.05 &&
      numero(inverso) >= 0 &&
      numero(inverso) <= 0.05
    )
      return resultado(
        componente === "mosfet"
          ? "Indício de curto D–S"
          : "Indício de diodo em curto",
        "Próximo de 0 V no direto e no inverso significa condução nos dois sentidos. Componente com defeito no exemplo simulado.",
        "falha",
      );
    const n = numero(direto),
      minimo = componente === "diodo" ? 0.5 : 0.1,
      maximo = componente === "diodo" ? 0.8 : 1.5;
    if (n >= minimo && n <= maximo && inverso.display === "OL")
      return resultado(
        "Padrão esperado no exemplo",
        componente === "mosfet"
          ? "O diodo interno conduz de S para D e bloqueia no sentido oposto, com G ligado a S. Esse resultado sozinho não comprova o funcionamento completo do MOSFET."
          : "O diodo conduz no sentido A → K e bloqueia no inverso. As leituras correspondem ao exemplo de um diodo de silício bom.",
        "bom",
      );
    return resultado(
      "Padrão diferente do esperado",
      "Estas leituras não correspondem ao exemplo bom. Confira modo, contato e polaridade; 0 V não é o mesmo que OL. A comparação exige as duas leituras.",
      "atencao",
    );
  }
  const n = numero(ultimo);
  if (componente === "resistor") {
    if (ultimo.display === "OL")
      return resultado(
        "Indício de resistor aberto",
        "Com escala adequada e bom contato, OL representa circuito aberto neste exercício.",
        "falha",
      );
    if (ultimo.unidade !== "Ω" || !Number.isFinite(n))
      return resultado("Leitura inconclusiva", "Use Ω e registre novamente.");
    return n >= 95 && n <= 105
      ? resultado(
          "Resistência dentro da tolerância",
          `${ultimo.display} Ω está entre 95 e 105 Ω, faixa esperada para 100 Ω ±5%.`,
          "bom",
        )
      : resultado(
          "Resistência fora da tolerância",
          `${ultimo.display} Ω está fora de 95 a 105 Ω. Indício de resistência alterada no exemplo.`,
          "falha",
        );
  }
  if (componente === "capacitor") {
    if (ultimo.unidade !== "µF" || !Number.isFinite(n))
      return resultado(
        "Leitura inconclusiva",
        "Confirme 0 V e registre a capacitância em µF.",
      );
    if (n >= 376 && n <= 564)
      return resultado(
        "Capacitância dentro da faixa — teste limitado",
        `${ultimo.display} µF está dentro de 376 a 564 µF. Isso não exclui ESR elevada: o multímetro neste modo não permite concluir que o capacitor está totalmente bom.`,
        "atencao",
      );
    return resultado(
      "Capacitância fora da tolerância",
      `${ultimo.display} µF está fora de 376 a 564 µF. Indício de capacitância alterada no exemplo simulado.`,
      "falha",
    );
  }
  if (componente === "fusivel") {
    if (ultimo.display === "OL" && !ultimo.bip)
      return resultado(
        "Indício de fusível aberto",
        "Sem bip e OL representam interrupção da continuidade no fusível isolado.",
        "falha",
      );
    if (
      ultimo.unidade === "Ω" &&
      Number.isFinite(n) &&
      n >= 0 &&
      n < 1 &&
      ultimo.bip
    )
      return resultado(
        "Continuidade presente",
        "Bip e resistência próxima de 0 Ω correspondem ao fusível bom no exemplo. O teste não informa sua corrente nominal.",
        "bom",
      );
  }
  return resultado(
    "Leitura inconclusiva",
    "Confira o modo do multímetro e registre novamente.",
  );
}
