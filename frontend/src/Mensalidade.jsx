import { useState } from "react";
import { emCentavos, reais } from "./mensalidade";

export default function Mensalidade({ valor, atualizar }) {
  const [texto, editar] = useState("");
  const [aviso, informar] = useState("");
  const [ocupado, aguardar] = useState(false);
  const centavos = emCentavos(texto);

  async function salvar(e) {
    e.preventDefault();
    if (ocupado || !centavos || centavos === valor) return;
    if (!confirm("Alterar a mensalidade de " + reais(valor) + " para " + reais(centavos) + " para todas as oficinas?")) return;
    aguardar(true);
    try {
      const resposta = await fetch("/api/assinatura", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ centavos, anterior: valor }),
      });
      const dados = await resposta.json();
      if (!resposta.ok) return informar(dados.erro || "Não foi possível salvar.");
      atualizar(dados.centavos);
      editar("");
      informar("Mensalidade atualizada para " + reais(dados.centavos) + ".");
    } catch {
      informar("Reabra o painel para confirmar o valor antes de tentar novamente.");
    } finally {
      aguardar(false);
    }
  }

  return (
    <details>
      <summary>Mensalidade por oficina · {reais(valor)}</summary>
      <form onSubmit={salvar}>
        <p>O preço vale para novas ativações e renovações. Os vencimentos atuais permanecem iguais.</p>
        <label>Novo valor mensal (R$)
          <input type="text" inputMode="decimal" required maxLength={9} placeholder={(valor / 100).toFixed(2).replace(".", ",")}
            value={texto} disabled={ocupado} onChange={e => { editar(e.target.value); informar(""); }} />
        </label>
        {texto && !centavos && <small>Informe um valor positivo com até duas casas decimais.</small>}
        <button disabled={ocupado || !centavos || centavos === valor}>Salvar mensalidade</button>
        {aviso && <p role="status">{aviso}</p>}
      </form>
    </details>
  );
}
