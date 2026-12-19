import { useEffect, useRef, useState } from "react";
import { chaveGuia, guiaDoPerfil } from "./guias";

export default function GuiaPerfil({ usuario, fechar }) {
  const { nome, etapas } = guiaDoPerfil(usuario);
  const chave = chaveGuia(usuario);
  const modal = useRef(null);
  const [feitos, marcar] = useState(
    () =>
      new Set((localStorage.getItem(chave) || "").split(",").filter(Boolean)),
  );
  const total = etapas.filter(([id]) => feitos.has(id)).length;
  const [inicial] = useState(() => etapas.find(([id]) => !feitos.has(id))?.[0]);
  useEffect(() => {
    const dialog = modal.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  function concluir(id) {
    const novo = new Set(feitos);
    if (novo.has(id)) novo.delete(id);
    else novo.add(id);
    marcar(novo);
    localStorage.setItem(chave, [...novo].join(","));
  }
  function voltar() {
    localStorage.setItem(chave + ":visto", "1");
    fechar();
  }
  return (
    <dialog
      ref={modal}
      className="guia-perfil"
      aria-labelledby="titulo-guia"
      onCancel={voltar}
    >
      <div className="entrada">
        <small>{usuario.oficina}</small>
        <h1 id="titulo-guia">Guia do {nome}</h1>
        <p>
          Abra uma etapa para ver as instruções. Marque o que já fez. Seu
          progresso fica salvo neste aparelho.
        </p>
        <progress
          aria-label="Progresso do guia"
          max={etapas.length}
          value={total}
        />
        <small aria-live="polite">
          {total} de {etapas.length} etapas concluídas
        </small>
        {etapas.map(([id, titulo, ...instrucoes], i) => (
          <details key={id} open={id === inicial}>
            <summary>
              <span>
                {i + 1}. {titulo}
              </span>
              {feitos.has(id) && <small>✓ Concluída</small>}
            </summary>
            <ol>
              {instrucoes.map((texto) => (
                <li key={texto}>{texto}</li>
              ))}
            </ol>
            <label className="passo">
              <input
                type="checkbox"
                checked={feitos.has(id)}
                onChange={() => concluir(id)}
              />
              Concluí esta etapa
            </label>
          </details>
        ))}
        <footer>
          <button type="button" className="principal-acesso" onClick={voltar}>
            {usuario.perfil === "cliente"
              ? "Voltar à tabela"
              : "Ir para a oficina"}
          </button>
        </footer>
      </div>
    </dialog>
  );
}
