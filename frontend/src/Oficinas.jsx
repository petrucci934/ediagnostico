import { useState, useEffect, useRef } from "react";
import { reais } from "./mensalidade";
import { filtrarOficinas, situacaoOficina } from "./filtroOficinas";
import "./Oficinas.css";

const filtros = [
  ["", "Todas"],
  ["Ativa", "Ativas"],
  ["Em avaliação", "Em avaliação"],
  ["Vencida", "Vencidas"],
  ["Suspensa", "Suspensas"],
];

async function consultar(signal) {
  const resposta = await fetch("/api/licencas", { signal, cache: "no-store" });
  if (!resposta.ok) throw Error();
  return resposta.json();
}

function ExcluirOficina({ oficina, fechar, concluida }) {
  const modal = useRef(null);
  const [nome, digitar] = useState("");
  const [erro, avisar] = useState("");
  const [ocupado, aguardar] = useState(false);
  useEffect(() => {
    const dialog = modal.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  async function excluir() {
    if (ocupado || nome.trim() !== oficina.nome) return;
    aguardar(true);
    try {
      const r = await fetch("/api/licencas/" + oficina.id, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome: nome.trim() }),
      });
      if (r.status !== 204) throw Error();
      concluida();
    } catch {
      avisar(
        "Não foi possível confirmar a exclusão. Feche e atualize a lista antes de tentar novamente.",
      );
      aguardar(false);
    }
  }
  return (
    <dialog
      className="guia-perfil excluir-oficina"
      ref={modal}
      aria-labelledby="titulo-exclusao"
      onCancel={(e) => (ocupado ? e.preventDefault() : fechar())}
    >
      <div className="entrada">
        <h2 id="titulo-exclusao">Excluir oficina #{oficina.id}?</h2>
        <strong>{oficina.nome}</strong>
        <p>
          Esta ação apaga as contas, os clientes, os históricos, os testes e o
          catálogo da oficina. Não é possível desfazer.
        </p>
        <p>O limite de avaliação por e-mail e aparelho será mantido.</p>
        <label>
          Digite o nome da oficina para confirmar
          <input
            type="text"
            autoComplete="off"
            value={nome}
            disabled={ocupado}
            onChange={(e) => digitar(e.target.value)}
          />
        </label>
        {erro && <p role="alert">{erro}</p>}
        <button type="button" disabled={ocupado} onClick={fechar}>
          Cancelar
        </button>
        <button
          type="button"
          className="perigo-oficina"
          disabled={ocupado || !!erro || nome.trim() !== oficina.nome}
          onClick={excluir}
        >
          {ocupado ? "Excluindo…" : "Excluir definitivamente"}
        </button>
      </div>
    </dialog>
  );
}

export default function Oficinas({ mensalidade }) {
  const [alvo, selecionar] = useState(null);
  const [itens, listar] = useState(null);
  const [erro, avisar] = useState("");
  const [ocupado, aguardar] = useState(false);
  const [busca, buscar] = useState("");
  const [filtro, filtrar] = useState("");
  const [versao, recarregar] = useState(0);
  const [mensagem, informar] = useState("");
  useEffect(() => {
    const controle = new AbortController();
    consultar(controle.signal)
      .then((dados) => {
        if (!controle.signal.aborted) listar(dados);
      })
      .catch(() => {
        if (!controle.signal.aborted)
          avisar("Não foi possível carregar as oficinas.");
      });
    return () => controle.abort();
  }, [versao]);

  async function mudar(item, acao, titulo) {
    if (
      ocupado ||
      !confirm(titulo + " — #" + item.id + " · " + item.nome + "?")
    )
      return;
    aguardar(true);
    informar("");
    try {
      const r = await fetch("/api/licencas/" + item.id, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ acao }),
      });
      if (!r.ok) throw Error();
      listar(await consultar());
      informar("Licença atualizada · #" + item.id + " · " + item.nome);
    } catch {
      listar(null);
      avisar(
        "Não foi possível confirmar a alteração. Atualize a lista e confira a licença antes de tentar novamente.",
      );
    } finally {
      aguardar(false);
    }
  }
  if (erro)
    return (
      <div className="lista-oficinas">
        <p role="alert">{erro}</p>
        <button
          onClick={() => {
            avisar("");
            recarregar((v) => v + 1);
          }}
        >
          Atualizar lista
        </button>
      </div>
    );
  if (!itens) return <p role="status">Carregando oficinas…</p>;
  const resultados = filtrarOficinas(itens, busca, filtro);
  return (
    <section className="lista-oficinas" aria-label="Oficinas cadastradas">
      <h2>Oficinas cadastradas</h2>
      <label>
        Buscar por nome ou número
        <input
          type="search"
          placeholder="Ex. Oficina Central ou #15"
          value={busca}
          onChange={(e) => buscar(e.target.value)}
        />
      </label>
      <div
        className="filtros-oficinas"
        role="group"
        aria-label="Situação da licença"
      >
        {filtros.map(([valor, nome]) => (
          <button
            key={valor}
            type="button"
            aria-pressed={filtro === valor}
            onClick={() => filtrar(valor)}
          >
            {nome} (
            {valor
              ? itens.filter((o) => situacaoOficina(o) === valor).length
              : itens.length}
            )
          </button>
        ))}
      </div>
      <p role="status">
        {resultados.length === 0
          ? "Nenhuma oficina encontrada."
          : resultados.length === 1
            ? "1 oficina encontrada"
            : resultados.length + " oficinas encontradas"}
      </p>
      {!resultados.length && (busca || filtro) && (
        <button
          onClick={() => {
            buscar("");
            filtrar("");
          }}
        >
          Limpar filtros
        </button>
      )}
      {mensagem && <p role="status">{mensagem}</p>}
      {resultados.map((o) => (
        <article key={o.id}>
          <h3>
            #{o.id} · {o.nome}
          </h3>
          <strong data-situacao={situacaoOficina(o)}>
            {situacaoOficina(o)}
          </strong>
          <p>
            {o.email} · {o.telefone}
          </p>
          <p>Vencimento · {new Date(o.vence_em).toLocaleString("pt-BR")}</p>
          <details>
            <summary>Gerenciar licença</summary>
            <p>
              Confira o Pix antes de renovar. A renovação também remove a
              suspensão.
            </p>
            {Object.entries({
              renovar: "Renovar por 1 mês · " + reais(mensalidade),
              prorrogar: "Acrescentar 1 dia",
              ...(o.bloqueada
                ? { desbloquear: "Remover suspensão" }
                : { bloquear: "Suspender acesso" }),
            }).map(([acao, titulo]) => (
              <button
                type="button"
                key={acao}
                disabled={ocupado}
                onClick={() => mudar(o, acao, titulo)}
              >
                {titulo}
              </button>
            ))}
            <button
              type="button"
              className="perigo-oficina"
              disabled={ocupado}
              onClick={() => selecionar(o)}
            >
              Excluir oficina
            </button>
          </details>
        </article>
      ))}
      {alvo && (
        <ExcluirOficina
          oficina={alvo}
          fechar={() => selecionar(null)}
          concluida={() => {
            listar((atuais) => atuais.filter((o) => o.id !== alvo.id));
            informar("Oficina excluída · #" + alvo.id + " · " + alvo.nome);
            selecionar(null);
          }}
        />
      )}
    </section>
  );
}
