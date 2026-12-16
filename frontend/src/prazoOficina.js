export function prazoOficina(plano, segundos) {
  const avaliacao = plano === "avaliacao";
  const minutos = Math.ceil(segundos / 60);
  const dias = Math.ceil(segundos / 86400);
  const tempo = avaliacao
    ? Math.floor(minutos / 60) +
      "h " +
      String(minutos % 60).padStart(2, "0") +
      "min restantes"
    : dias === 1
      ? "Último dia"
      : dias + " dias restantes";
  return { tempo, avisar: segundos <= (avaliacao ? 3 * 3600 : 3 * 86400) };
}
