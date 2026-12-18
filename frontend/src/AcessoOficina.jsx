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

const passos = [
  "Confira os dois perfis. No painel do administrador, abra Mecânicos para gerenciar a equipe.",
  "No menu de perfil, saia da conta. Entre com o usuário e a senha do mecânico.",
  "Em Precificação de Serviços, preencha horários, despesas e produtividade. Confirme os custos antes de definir seus preços.",
  "Em Cadastros da oficina, adicione clientes, peças e serviços.",
  "Em WhatsApp, o administrador define o contato da oficina. Após o serviço, abra Clientes, toque em Liberar acesso e entregue os dados temporários ao cliente.",
  "Em Cadastros da oficina, abra WhatsApp profissional para autorizar o contato direto dos seus clientes. Orçamentos continuam no WhatsApp da oficina.",
  "Em Diagnóstico, escolha o fabricante e o modelo e consulte o código de falha.",
  "Em Orçamento, selecione o cliente, adicione os serviços e confira o total antes de compartilhar.",
];
function Guia({ usuario, fechar }) {
  const id = "guia:" + usuario.id;
  const [feitos, marcar] = useState(() => localStorage.getItem(id) || "");
  return (
    <main className="entrada">
      <small>{usuario.oficina}</small>
      <h1>Guia de primeiro acesso</h1>
      <p>
        Marque cada etapa quando terminar. Para voltar ao guia, abra o menu do
        seu perfil.
      </p>
      <progress max={passos.length} value={feitos.length} />
      <small>
        {feitos.length} de {passos.length} etapas
      </small>
      {passos.map((texto, i) => (
        <label key={i} className="passo">
          <input
            type="checkbox"
            checked={feitos.includes(i)}
            onChange={(e) => {
              const valor = e.target.checked
                ? feitos + i
                : feitos.replace(String(i), "");
              marcar(valor);
              localStorage.setItem(id, valor);
            }}
          />
          {i === 1 && usuario.superAdmin
            ? "No menu Administrador, toque em Abrir área do mecânico. Para voltar, toque em Mecânico e depois em Voltar à administração."
            : texto}
        </label>
      ))}
      <button
        className="principal-acesso"
        onClick={() => {
          localStorage.setItem(id + ":visto", "1");
          fechar();
        }}
      >
        Ir para a oficina
      </button>
    </main>
  );
}

function Licencas({ fechar, mensalidade, atualizar }) {
  const [itens, listar] = useState([]);
  const [erro, avisar] = useState("");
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
  async function carregar() {
    const r = await fetch("/api/licencas");
    if (!r.ok) throw Error();
    listar(await r.json());
  }
  useEffect(() => {
    Promise.resolve()
      .then(carregar)
      .catch(() => avisar("Não foi possível carregar as licenças."));
  }, []);
  async function mudar(item, acao, titulo) {
    if (!confirm(titulo + " — " + item.nome + "?")) return;
    aguardar(true);
    avisar("");
    try {
      const r = await fetch("/api/licencas/" + item.id, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ acao }),
      });
      if (!r.ok) throw Error();
      await carregar();
    } catch {
      avisar("Confira o estado da licença antes de tentar novamente.");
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
      <p>
        Renove após conferir o Pix. A renovação também libera o acesso suspenso.
      </p>
      {erro && <p role="alert">{erro}</p>}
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
      {itens.length === 0 && !erro && <p>Nenhuma oficina na lista.</p>}
      {itens.map((o) => (
        <article key={o.id}>
          <h2>
            #{o.id} · {o.nome}
          </h2>
          <p>
            {o.email} {o.telefone}
          </p>
          <strong>
            {o.bloqueada
              ? "Suspensa"
              : o.vencida
                ? "Vencida"
                : o.plano === "mensal"
                  ? "Mensal"
                  : "Avaliação"}{" "}
            · {new Date(o.vence_em).toLocaleString("pt-BR")}
          </strong>
          {Object.entries({
            renovar: "Renovar por 1 mês · " + reais(mensalidade),
            prorrogar: "Acrescentar 1 dia",
            ...(o.bloqueada
              ? { desbloquear: "Remover suspensão" }
              : { bloquear: "Suspender acesso" }),
          }).map(([acao, titulo]) => (
            <button
              key={acao}
              disabled={ocupado}
              onClick={() => mudar(o, acao, titulo)}
            >
              {titulo}
            </button>
          ))}
        </article>
      ))}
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
            (u.plano !== "original" &&
            !localStorage.getItem("guia:" + u.id + ":visto")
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
  if (bloqueio)
    return (
      <main className="entrada">
        <h1>{bloqueio.erro}</h1>
        <p>
          Os dados da oficina #{bloqueio.oficina} estão preservados. Fale com o
          responsável pelo E-Diagnóstico para ativar a licença via Pix.
        </p>
        <strong>{reais(bloqueio.mensalidade)} por mês por oficina</strong>
        {bloqueio.suporte && (
          <a
            className="principal-acesso"
            href={
              bloqueio.suporte +
              "?text=" +
              encodeURIComponent(
                pedidoLicenca(bloqueio.oficina, bloqueio.mensalidade),
              )
            }
          >
            Ativar pelo WhatsApp
          </a>
        )}
        {token && (
          <button onClick={() => location.reload()}>Verificar liberação</button>
        )}
        <button onClick={sair}>Voltar ao login</button>
      </main>
    );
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
  if (u.perfil === "cliente") return <PortalCliente usuario={u} sair={sair} />;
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
      {painel === "guia" && prazo}
      {painel === "guia" ? (
        <Guia usuario={u} fechar={fechar} />
      ) : painel === "licencas" && u.superAdmin ? (
        <Licencas fechar={fechar} mensalidade={u.mensalidade}
          atualizar={mensalidade => definir(c => ({ ...c, usuario: { ...c.usuario, mensalidade } }))} />
      ) : (
        <Aplicativo
          prazo={prazo}
          suporte={conta.suporte}
          key={emOficina ? "oficina" : "padrao"}
          trocarArea={podeAlternar ? trocarArea : undefined}
          usuarioLogado={emOficina ? { ...u, perfil: "mecanico" } : u}
          token={token}
          sair={sair}
          abrirGuia={() => abrir("guia")}
          abrirLicencas={() => abrir("licencas")}
        />
      )}
    </>
  );
}
