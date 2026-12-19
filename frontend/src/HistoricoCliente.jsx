import { useEffect, useRef, useState } from "react";
import "./HistoricoCliente.css";

const dataHora = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
});

export default function HistoricoCliente({ cliente, requisicao, fechar }) {
  const modal = useRef(null);
  const [servicos, definir] = useState(null);
  const [erro, avisar] = useState("");
  const [tentativa, tentar] = useState(0);

  useEffect(() => {
    modal.current.showModal();
  }, []);

  useEffect(() => {
    const controle = new AbortController();
    requisicao("/api/admin/clientes/" + cliente.id + "/historico", {
      signal: controle.signal,
      cache: "no-store",
    })
      .then(({ historico }) => {
        if (!controle.signal.aborted) definir(historico);
      })
      .catch(() => {
        if (!controle.signal.aborted)
          avisar("Não foi possível carregar o histórico deste cliente.");
      });
    return () => controle.abort();
  }, [cliente.id, requisicao, tentativa]);

  return (
    <dialog
      className="historico-cliente"
      ref={modal}
      onClose={fechar}
      aria-labelledby="titulo-historico"
    >
      <header>
        <div>
          <span>Histórico de serviços</span>
          <h2 id="titulo-historico">{cliente.nome}</h2>
        </div>
        <button type="button" onClick={() => modal.current.close()}>
          Fechar
        </button>
      </header>
      {erro ? (
        <div role="alert">
          <p>{erro}</p>
          <button
            type="button"
            onClick={() => {
              avisar("");
              tentar(tentativa + 1);
            }}
          >
            Tentar novamente
          </button>
        </div>
      ) : !servicos ? (
        <p role="status">Consultando serviços…</p>
      ) : !servicos.length ? (
        <p>Nenhum serviço registrado para este cliente.</p>
      ) : (
        <ol>
          {servicos.map((s) => (
            <li key={s.id}>
              <time dateTime={s.criado_em}>
                {dataHora.format(new Date(s.criado_em))}
              </time>
              <h3>{s.descricao}</h3>
              <dl>
                {s.veiculo && (
                  <>
                    <dt>Veículo</dt>
                    <dd>{s.veiculo}</dd>
                  </>
                )}
                <dt>Mecânico</dt>
                <dd>{s.mecanico || "Não identificado"}</dd>
                <dt>Registrado por</dt>
                <dd>{s.registrado_por || "Conta indisponível"}</dd>
              </dl>
            </li>
          ))}
        </ol>
      )}
    </dialog>
  );
}
