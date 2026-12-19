import IconeWhatsApp from "./IconeWhatsApp";
import Oficinas from "./Oficinas";
import GuiaPerfil from "./GuiaPerfil";
import { chaveGuia } from "./guias";
import PortalCliente from "./PortalCliente";
import Mensalidade from "./Mensalidade";
import { reais, pedidoLicenca } from "./mensalidade";
import { ControleVersao, AtualizacaoObrigatoria } from "./VersaoApk";
import { prazoOficina } from "./prazoOficina.js";
import { useState, useEffect } from "react";
import CadastroOficina from "./CadastroOficina";
import { usarSessao } from "./api";
import { EVENTO_SESSAO_ENCERRADA } from "./sessao";
import "./AcessoOficina.css";

const chave = "ediagnostico-token";
function sair() {
  localStorage.removeItem(chave);
  localStorage.removeItem("ediagnostico-usuario");
  location.reload();
}
function entrar(token) {
  localStorage.setItem(chave, token);
  location.reload();
}

function Licencas({ fechar, mensalidade, atualizar }) {
  const [ocupado, aguardar] = useState(false);
  const [email, definirEmail] = useState("");
  const [mensagem, informar] = useState("");
  async function liberar(evento) {
    evento.preventDefault();
    if (ocupado || !confirm("Autorizar uma avaliação para " + email + "?")) return;
    aguardar(true);
    informar("");
    try {
      const r = await fetch("/api/licencas/excecoes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!r.ok) throw Error();
      informar("Liberação para " + email + " válida por uma hora. Peça ao administrador que confirme o cadastro.");
      definirEmail("");
    } catch {
      informar("Não foi possível liberar. Confira o e-mail e tente novamente.");
    } finally {
      aguardar(false);
    }
  }
  return (
    <main className="entrada">
      <button onClick={fechar}>Voltar à oficina</button>
      <h1>Licenças</h1>
      <Mensalidade valor={mensalidade} atualizar={atualizar} />
      <ControleVersao />
      <details>
        <summary>Liberar avaliação em celular compartilhado</summary>
        <form onSubmit={liberar}>
          <p>Autorize um cadastro em até uma hora. As 24 horas começam quando a nova oficina concluir o cadastro.</p>
          <label>E-mail do novo administrador
            <input type="email" required maxLength={254} value={email} disabled={ocupado}
              onChange={(e) => { definirEmail(e.target.value); informar(""); }} />
          </label>
          <button disabled={ocupado}>Liberar uma avaliação</button>
          {mensagem && <p role="status">{mensagem}</p>}
        </form>
      </details>
      <Oficinas mensalidade={mensalidade} />
    </main>
  );
}

export default function AcessoOficina({ Aplicativo }) {
  const [token] = useState(() => localStorage.getItem(chave));
  const [conta, definir] = useState(null);
  const [atualizacao, exigirAtualizacao] = useState(null);
  useEffect(() => {
    const bloquearVersao = e => exigirAtualizacao(e.detail);
    window.addEventListener("atualizacao-apk", bloquearVersao);
    const controle = new AbortController();
    if (!token) fetch("/api/versao", { signal: controle.signal, cache: "no-store" }).catch(() => {});
    return () => {
      controle.abort();
      window.removeEventListener("atualizacao-apk", bloquearVersao);
    };
  }, [token]);
  const [bloqueio, bloquear] = useState(null);
  const [modoMecanico, alternar] = useState(false);
  const [painel, abrir] = useState(null);
  const [falha, falhar] = useState(false);
  useEffect(() => {
    if (!token) return;
    let inicial = true;
    let vencimento;
    let cancelado = false,
      timer,
      processando = false;
    function negar(e) {
      bloquear(e.detail);
    }
    function trocar(e) {
      if (e.key === chave) location.reload();
    }
    async function verificar() {
      if (processando || cancelado) return;
      processando = true;
      clearTimeout(timer);
      try {
        const r = await fetch(
          inicial ? "/api/auth/acesso" : "/api/auth/acesso?revalidar=1",
          {
            headers: { Authorization: "Bearer " + token },
            signal: AbortSignal.timeout(15000),
          },
        );
        if (cancelado) return;
        if (r.status === 401) return sair();
        const dados = await r.json();
        if (cancelado) return;
        if (r.status === 402) {
          bloquear(dados);
          timer = setTimeout(verificar, 60000);
          return;
        }
        if (!r.ok) throw Error();
        const u = dados.usuario;
        // A permissão para a biblioteca expira junto com a licença anterior.
        if (inicial || u.vence_em !== vencimento) usarSessao({ ...dados, token });
        vencimento = u.vence_em;
        bloquear(null);
        falhar(false);
        inicial = false;
        definir((anterior) =>
          anterior
            ? { ...dados, usuario: { ...u, logo: anterior.usuario.logo } }
            : dados,
        );
        abrir(
          (aba) =>
            aba ??
            (["admin", "mecanico", "cliente"].includes(u.perfil) && u.plano !== "original" &&
            !u.deve_trocar_credenciais && !localStorage.getItem(chaveGuia(u) + ":visto")
              ? "guia"
              : "app"),
        );
        timer = setTimeout(
          verificar,
          Math.min(60000, Math.max(100, (u.restante ?? 60) * 1000)),
        );
      } catch {
        if (!cancelado) {
          falhar(true);
          timer = setTimeout(verificar, 60000);
        }
      } finally {
        processando = false;
      }
    }
    function aoRetornar() {
      if (document.visibilityState === "visible") verificar();
    }
    verificar();
    document.addEventListener("visibilitychange", aoRetornar);
    window.addEventListener("focus", verificar);
    window.addEventListener("storage", trocar);
    window.addEventListener(EVENTO_SESSAO_ENCERRADA, sair);
    window.addEventListener("oficina-bloqueada", negar);
    return () => {
      cancelado = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", aoRetornar);
      window.removeEventListener("focus", verificar);
      window.removeEventListener("storage", trocar);
      window.removeEventListener(EVENTO_SESSAO_ENCERRADA, sair);
      window.removeEventListener("oficina-bloqueada", negar);
    };
  }, [token]);
  if (atualizacao) return <AtualizacaoObrigatoria dados={atualizacao} />;
  if (bloqueio?.cliente) return <main className="entrada"><p>{bloqueio.erro}</p><button onClick={sair}>Voltar ao login</button></main>;
  if (bloqueio) {
    const suporte = /^https:\/\/wa\.me\/\d{12,13}$/.test(bloqueio.suporte)
      ? bloqueio.suporte
      : "https://wa.me/5511919621788";
    const numero = suporte.split("/").pop().replace(
      /^55(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3",
    );
    const mensagem = pedidoLicenca(bloqueio.oficina, bloqueio.mensalidade);
    return (
      <main className="entrada">
        <h1>{bloqueio.erro}</h1>
        <p>
          Os dados da oficina #{bloqueio.oficina} estão preservados. Para ativar a licença,
          envie a mensagem pelo WhatsApp e solicite os dados para o Pix.
        </p>
        <strong>{reais(bloqueio.mensalidade)} por mês por oficina</strong>
        <a className="principal-acesso solicitar-liberacao"
          href={suporte + "?text=" + encodeURIComponent(mensagem)}
          target="_blank" rel="noopener noreferrer">
          <IconeWhatsApp /> Ativar pelo WhatsApp
        </a>
        <p>WhatsApp do E-Diagnóstico · <b style={{whiteSpace:"nowrap"}}>{numero}</b></p>
        <p>{token
          ? "Após a confirmação do pagamento, toque em Verificar liberação."
          : "Após a confirmação do pagamento, volte ao login e entre novamente."}</p>
        {token && (
          <button onClick={() => location.reload()}>Verificar liberação</button>
        )}
        <button onClick={sair}>Voltar ao login</button>
      </main>
    );
  }
  if (!token) return <CadastroOficina entrar={entrar} bloquear={bloquear} />;
  if (falha)
    return (
      <main className="entrada">
        <p>Não foi possível verificar a licença. Confira sua conexão.</p>
        <button onClick={() => location.reload()}>Tentar novamente</button>
        <button onClick={sair}>Sair</button>
      </main>
    );
  if (!conta) return <main className="entrada">Verificando acesso…</main>;
  const u = conta.usuario;

  const podeAlternar = u.superAdmin === true && u.perfil === "admin" && !u.deve_trocar_credenciais;
  // Somente a interface muda. A sessão e a identidade da oficina permanecem as mesmas.
  const emOficina = podeAlternar && modoMecanico;
  function trocarArea() {
    alternar(!emOficina);
    window.scrollTo(0, 0);
  }
  const fechar = () => {
    window.scrollTo(0, 0);
    abrir("app");
  };
  const perfilAtual = emOficina ? { ...u, perfil: "mecanico" } : u;
  const abrirGuia = () => abrir("guia");
  const guia = painel === "guia" && <GuiaPerfil key={chaveGuia(perfilAtual)} usuario={perfilAtual} fechar={() => abrir("app")} />;
  if (u.perfil === "cliente") return <>
    <PortalCliente usuario={u} sair={sair} abrirGuia={abrirGuia} />
    {guia}
  </>;
  const { tempo, avisar } = prazoOficina(u.plano, u.restante);
  const prazo = u.vence_em && (
    <aside className="prazo" role="status">
      {u.plano === "mensal" ? "Licença" : "Avaliação"} · {tempo} · até{" "}
      {new Date(u.vence_em).toLocaleString("pt-BR", {
        dateStyle: "short",
        timeStyle: "short",
      })}{" "}
      · {reais(u.mensalidade)}/mês{" "}
      {avisar &&
        (conta.suporte ? (
          <a
            href={
              conta.suporte +
              "?text=" +
              encodeURIComponent(
                pedidoLicenca(u.oficina_id, u.mensalidade),
              )
            }
          >
            {u.plano === "avaliacao"
              ? "Ativar pelo WhatsApp"
              : "Renovar pelo WhatsApp"}
          </a>
        ) : (
          "Entre em contato com o suporte."
        ))}
    </aside>
  );
  return (
    <>
      {guia}
      {painel === "licencas" && u.superAdmin ? (
        <Licencas fechar={fechar} mensalidade={u.mensalidade}
          atualizar={mensalidade => definir(c => ({ ...c, usuario: { ...c.usuario, mensalidade } }))} />
      ) : (
        <Aplicativo
          prazo={prazo}
          suporte={conta.suporte}
          key={emOficina ? "oficina" : "padrao"}
          trocarArea={podeAlternar ? trocarArea : undefined}
          usuarioLogado={perfilAtual}
          token={token}
          sair={sair}
          abrirGuia={abrirGuia}
          abrirLicencas={() => abrir("licencas")}
        />
      )}
    </>
  );
}
