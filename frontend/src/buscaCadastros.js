function normalizarNome(valor) {
  return String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("pt-BR");
}

export function filtrarPorNome(registros, busca) {
  const termo = normalizarNome(busca);
  return registros.filter((registro) =>
    normalizarNome(registro.nome).includes(termo),
  );
}
