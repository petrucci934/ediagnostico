import { useEffect, useState } from "react";

export function AtualizacaoObrigatoria({ dados }) {
  return (
    <main className="entrada">
      <h1>Atualização obrigatória</h1>
      <p>Esta versão do E-Diagnóstico não é mais aceita. Instale a atualização sobre o aplicativo atual para manter os dados deste celular.</p>
      <p>Versão instalada {dados.instalada} · Mínima {dados.minima}</p>
      {/^https:\/\//.test(dados.link) && (
        <a className="principal-acesso" href={dados.link} target="_blank" rel="noreferrer">Baixar atualização</a>
      )}
      <button onClick={() => location.reload()}>Verificar novamente</button>
    </main>
  );
}

export function ControleVersao() {
  const [atual, definir] = useState(null);
  const [minima, escolher] = useState(1);
  const [link, editar] = useState("");
  const [mensagem, informar] = useState("");
  const [ocupado, aguardar] = useState(false);
  useEffect(() => {
    const controle = new AbortController();
    fetch("/api/versao", { signal: controle.signal, cache: "no-store" })
      .then(async r => {
        if (!r.ok) throw Error();
        const dados = await r.json();
        if (controle.signal.aborted) return;
        definir(dados);
        escolher(dados.minima);
        editar(dados.link);
      })
      .catch(() => {
        if (!controle.signal.aborted) informar("Não foi possível consultar a versão. Reabra o painel.");
      });
    return () => controle.abort();
  }, []);

  async function salvar(e) {
    e.preventDefault();
    if (ocupado) return;
    if (!confirm(minima > 1
      ? "Exigir a versão " + minima + " em todas as oficinas? Versões anteriores e acessos sem identificação perderão acesso à API. Confirme que o link funciona."
      : "Permitir novamente todas as versões do aplicativo?")) return;
    aguardar(true);
    informar("");
    try {
      const r = await fetch("/api/versao", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ minima, link: link.trim() }),
      });
      if (!r.ok) throw Error();
      const dados = await r.json();
      definir(dados);
      editar(dados.link);
      informar("Configuração salva para todas as oficinas.");
    } catch {
      informar("Não foi possível confirmar a alteração. Reabra o painel para conferir.");
    } finally {
      aguardar(false);
    }
  }

  return (
    <details>
      <summary>Atualização obrigatória{atual && (atual.minima === 1 ? " · Desligada" : " · Mínima " + atual.minima)}</summary>
      {atual && <form onSubmit={salvar} onChange={() => informar("")}>
        <p>Código deste aplicativo: {atual.instalada}. Use 1 para desligar. O código 2 bloqueia todos os APKs anteriores a este controle.</p>
        <label>Versão mínima
          <input type="number" required min="1" max={atual.instalada} step="1" value={minima || ""}
            disabled={ocupado} onChange={e => escolher(Number(e.target.value))} />
        </label>
        <label>Link público da atualização
          <input type="url" placeholder="https://" pattern="https://.+" maxLength={2048}
            required={minima > 1} disabled={ocupado} value={link} onChange={e => editar(e.target.value)} />
        </label>
        {/^https:\/\//.test(link) && <a href={link} target="_blank" rel="noreferrer">Testar link de download</a>}
        <p>Os APKs antigos não exibem o botão de download. Envie o link aos usuários antes de bloquear.</p>
        <button type="submit" disabled={ocupado || (minima === atual.minima && link === atual.link)}>Salvar versão mínima</button>
      </form>}
      {mensagem && <p role="status">{mensagem}</p>}
    </details>
  );
}
