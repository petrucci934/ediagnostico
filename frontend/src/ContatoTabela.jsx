import { Square, SquareCheck } from "lucide-react";

import { chaveServico } from "./mensagemServico";

export default function ContatoTabela({ item, escolher }) {
  if (!escolher) return item.nome;
  const marcado = escolher.itens.some(
    (i) => chaveServico(i) === chaveServico(item),
  );
  const Caixa = marcado ? SquareCheck : Square;
  return (
    <button
      type="button"
      className="contato-tabela"
      role="checkbox"
      aria-checked={marcado}
      onClick={(evento) => {
        evento.preventDefault();
        escolher.alternar(item, marcado);
      }}
    >
      <Caixa size={21} aria-hidden="true" />
      {item.nome}
    </button>
  );
}
