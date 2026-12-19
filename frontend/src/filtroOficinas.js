import { filtrarPorNome } from "./buscaCadastros.js";

export function situacaoOficina(oficina) {
  if (oficina.bloqueada) return "Suspensa";
  if (oficina.vencida) return "Vencida";
  return oficina.plano === "mensal" ? "Ativa" : "Em avaliação";
}

export function filtrarOficinas(itens, busca, situacao) {
  const termo = busca.trim();
  const numero = termo.match(/^#?\s*(\d+)$/)?.[1];
  const nomes = new Set(filtrarPorNome(itens, termo));
  return itens.filter(
    (o) =>
      (!situacao || situacaoOficina(o) === situacao) &&
      (nomes.has(o) || (numero && String(o.id) === numero)),
  );
}
