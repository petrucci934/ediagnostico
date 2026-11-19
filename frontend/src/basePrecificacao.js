const camposBase = [
  "inicioSemana",
  "fimSemana",
  "almocoSemana",
  "inicioSabado",
  "fimSabado",
  "almocoSabado",
  "produtividade",
];
const numero = (valor) =>
  valor !== "" && valor != null && Number.isFinite(Number(valor));

export function assinaturaBase(config) {
  return JSON.stringify([
    ...camposBase.map((campo) => config[campo]),
    Object.entries(config.despesas || {}).sort(([a], [b]) =>
      a.localeCompare(b),
    ),
  ]);
}

export function validarBase(config) {
  const erros = [];
  let minutosSemana = 0;
  for (const [periodo, dias, titulo] of [
    ["Semana", 5, "segunda a sexta"],
    ["Sabado", 1, "sábado"],
  ]) {
    const hora = (valor) =>
      /^([01]\d|2[0-3]):[0-5]\d$/.test(valor || "")
        ? Number(valor.slice(0, 2)) * 60 + Number(valor.slice(3))
        : NaN;
    const inicio = hora(config[`inicio${periodo}`]);
    const fim = hora(config[`fim${periodo}`]);
    const pausa = config[`almoco${periodo}`];
    if (
      !Number.isFinite(inicio) ||
      !Number.isFinite(fim) ||
      fim < inicio ||
      !numero(pausa) ||
      Number(pausa) < 0 ||
      Number(pausa) > fim - inicio
    ) {
      erros.push(
        `Confira a entrada, saída e pausa de ${titulo}. Para um dia sem expediente, use entrada e saída iguais e pausa zero.`,
      );
    } else minutosSemana += (fim - inicio - Number(pausa)) * dias;
  }
  if (minutosSemana <= 0)
    erros.push("Informe uma jornada com horas de trabalho disponíveis.");
  if (
    !numero(config.produtividade) ||
    Number(config.produtividade) <= 0 ||
    Number(config.produtividade) > 100
  )
    erros.push("Informe uma produtividade maior que zero e de até 100%.");
  const despesas = Object.values(config.despesas || {});
  if (
    !despesas.length ||
    despesas.some((valor) => !numero(valor) || Number(valor) < 0)
  )
    erros.push("Preencha cada despesa com zero ou um valor positivo.");
  if (
    !despesas.length ||
    despesas.reduce((total, valor) => total + (Number(valor) || 0), 0) <= 0
  )
    erros.push(
      "Informe os custos da oficina: o total mensal deve ser maior que zero.",
    );
  return erros;
}

export function baseConfirmada(config) {
  return (
    validarBase(config).length === 0 &&
    config.baseConfirmada === assinaturaBase(config)
  );
}

export function atualizarConfiguracao(config, chave, valor) {
  return {
    ...config,
    [chave]: valor,
    ...(camposBase.includes(chave) || chave === "despesas"
      ? { baseConfirmada: null }
      : {}),
  };
}
