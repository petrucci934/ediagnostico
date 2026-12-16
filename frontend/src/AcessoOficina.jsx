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
          {texto}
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

function Licencas({ fechar }) {
  const [itens, listar] = useState([]);
  const [erro, avisar] = useState("");
  const [ocupado, aguardar] = useState(false);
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
      <p>
        Renove após conferir o Pix. A renovação também libera o acesso suspenso.
      </p>
      {erro && <p role="alert">{erro}</p>}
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
            renovar: "Renovar por 1 mês",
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
  const [bloqueio, bloquear] = useState(null);
  const [painel, abrir] = useState(null);
  const [falha, falhar] = useState(false);
  useEffect(() => {
    if (!token) return;
    let inicial = true;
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
        if (r.status === 402) return bloquear(dados);
        if (!r.ok) throw Error();
        const u = dados.usuario;
        if (inicial) usarSessao({ ...dados, token });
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
        if (!cancelado) falhar(true);
      } finally {
        processando = false;
      }
    }
    verificar();
    window.addEventListener("focus", verificar);
    window.addEventListener("storage", trocar);
    window.addEventListener(EVENTO_SESSAO_ENCERRADA, sair);
    window.addEventListener("oficina-bloqueada", negar);
    return () => {
      cancelado = true;
      clearTimeout(timer);
      window.removeEventListener("focus", verificar);
      window.removeEventListener("storage", trocar);
      window.removeEventListener(EVENTO_SESSAO_ENCERRADA, sair);
      window.removeEventListener("oficina-bloqueada", negar);
    };
  }, [token]);
  if (bloqueio)
    return (
      <main className="entrada">
        <h1>{bloqueio.erro}</h1>
        <p>
          Os dados da oficina #{bloqueio.oficina} estão preservados. Fale com o
          responsável pelo E-Diagnóstico para ativar a licença via Pix.
        </p>
        {bloqueio.suporte && (
          <a
            className="principal-acesso"
            href={
              bloqueio.suporte +
              "?text=" +
              encodeURIComponent(
                "Quero ativar a licença da oficina #" + bloqueio.oficina,
              )
            }
          >
            Ativar pelo WhatsApp
          </a>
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
      {avisar &&
        (conta.suporte ? (
          <a
            href={
              conta.suporte +
              "?text=" +
              encodeURIComponent(
                "Quero ativar ou renovar a licença da oficina #" + u.oficina_id,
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
        <Licencas fechar={fechar} />
      ) : (
        <Aplicativo
          prazo={prazo}
          usuarioLogado={u}
          token={token}
          sair={sair}
          abrirGuia={() => abrir("guia")}
          abrirLicencas={() => abrir("licencas")}
        />
      )}
    </>
  );
}
