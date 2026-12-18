import { useState } from "react";
import { categoriasReferencia, referenciasOficina } from "./referenciasOficina.js";

const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export default function EditorReferencias({ usuario, itens, atualizar }) {
  const { individuais, revisoes, hora } = referenciasOficina(usuario, itens);
  const [nome, escolher] = useState("");
  const [valor, alterar] = useState("");
  const [ocupado, aguardar] = useState(false);
  const [mensagem, avisar] = useState("");
  const grupos = [individuais, revisoes];
  const selecionado = [...individuais, ...revisoes].find(item => item.nome === nome);

  async function salvar(evento) {
    evento.preventDefault();
    if (!selecionado || ocupado || !valor) return;
    const id = selecionado.catalogoId;
    const categoria = categoriasReferencia[selecionado.mes ? 1 : 0];
    aguardar(true);
    avisar("");
    try {
      const resposta = await fetch(id ? "/api/catalogo-oficina/" + id : "/api/catalogo-oficina", {
        method: id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome, categoria, tipo: "servico", preco: Number(valor) }),
      });
      if (!resposta.ok) throw Error();
      const { item } = await resposta.json();
      atualizar(lista => [...lista.filter(antigo => antigo.id !== item.id), item]);
      avisar(nome + " salvo por " + moeda.format(item.preco) + " nesta oficina.");
    } catch {
      avisar("Não foi possível confirmar o preço. Reabra o catálogo antes de tentar novamente.");
    } finally {
      aguardar(false);
    }
  }

  return (
    <details className="editor-referencias">
      <summary>Editar preços de serviços e revisões</summary>
      <form className="cadastro-formulario" onSubmit={salvar}>
        <p>A hora de referência é {moeda.format(hora)}. O preço salvo substitui a sugestão apenas nesta oficina.</p>
        <label>Serviço ou revisão
          <select required disabled={ocupado} value={nome} onChange={e => {
            const novo = e.target.value;
            escolher(novo);
            alterar([...individuais, ...revisoes].find(item => item.nome === novo)?.preco.toFixed(2) ?? "");
            avisar("");
          }}>
            <option value="">Selecione um item</option>
            {grupos.map((grupo, i) => (
              <optgroup key={i} label={categoriasReferencia[i]}>
                {grupo.map(item => <option key={item.nome} value={item.nome}>{item.nome} · {moeda.format(item.preco)}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        {selecionado && <>
          <label>Preço para o cliente (R$)
            <input type="number" inputMode="decimal" required min="0" max="9999999999.99" step="0.01"
              disabled={ocupado} value={valor} onChange={e => { alterar(e.target.value); avisar(""); }} />
          </label>
          <button type="submit" disabled={ocupado}>{ocupado ? "Salvando…" : "Salvar preço"}</button>
        </>}
        {mensagem && <p role="status">{mensagem}</p>}
      </form>
    </details>
  );
}
