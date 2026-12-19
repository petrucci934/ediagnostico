import CodigoEmail from "./CodigoEmail";
import { caixaSimulada } from "./caixaSimulada";
import EnderecoOficina from "./EnderecoOficina";
import IconeWhatsApp from "./IconeWhatsApp";
import { linkLiberacaoAvaliacao } from "./whatsappUtils";
import { reais } from "./mensalidade";
import { useEffect, useState } from "react";
import CampoSenha from "./CampoSenha";
import RecuperacaoAdmin from "./RecuperacaoAdmin";

import { registerPlugin } from "@capacitor/core";

const aparelhoAndroid = registerPlugin("Aparelho");
const etapas = ["oficina", "admin", "mecanico", "confirmar"];
const titulos = [
  "Sua oficina",
  "Administrador",
  "Mecânico",
  "Confira os dados",
];
const descricoes = [
  "Informe o nome da oficina. Os outros dados são opcionais.",
  "Esta conta gerencia a equipe e os clientes.",
  "Use outro usuário e outro e-mail. Esta conta faz diagnósticos e orçamentos.",
  "Ao confirmar, começam suas 24 horas grátis. Usamos um código do Android para limitar a avaliação a uma por celular.",
];

export default function CadastroOficina({ entrar, bloquear }) {
  const [confirmarEmail, exigirCodigo] = useState(false);
  const [destinatario, enviadoPara] = useState("");
  const [codigo, digitarCodigo] = useState("");
  const [preco, definirPreco] = useState("");
  useEffect(() => {
    const controle = new AbortController();
    fetch("/api/assinatura", { signal: controle.signal, cache: "no-store" })
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (!controle.signal.aborted) { definirPreco(reais(d?.centavos)); exigirCodigo(d?.confirmarEmail === true); } })
      .catch(() => {});
    return () => controle.abort();
  }, []);
  const [etapa, mudar] = useState(-2);
  const [dados, salvar] = useState({
    oficina: {},
    admin: {},
    mecanico: {},
    login: {},
  });
  const [suporte, definirSuporte] = useState(null);
  const [erro, avisar] = useState("");
  const [ocupado, aguardar] = useState(false);
  const chave = etapas[etapa] || "login";
  const atual = dados[chave];
  function ir(n) {
    definirSuporte(null);
    avisar("");
    mudar(n);
    window.scrollTo(0, 0);
  }
  function atualizar(nome, valor) {
    salvar((d) => ({ ...d, [chave]: { ...d[chave], [nome]: valor } }));
  }
  function campo(nome, label, props = {}) {
    return (
      <label>
        {label}
        <input
          required
          maxLength={160}
          value={atual[nome] || ""}
          onChange={(e) => atualizar(nome, e.target.value)}
          {...props}
        />
      </label>
    );
  }
  const podeLiberarDemo = import.meta.env.DEV && etapa === 3 &&
    typeof window.abrirLiberacaoDemo === "function" &&
    erro?.startsWith("Este celular já iniciou uma avaliação");

  async function liberarDemo() {
    aguardar(true);
    try {
      const liberada = await window.abrirLiberacaoDemo(dados.admin.email.trim());
      if (liberada) {
        definirSuporte(null);
        avisar("Avaliação autorizada. Toque em Iniciar 24 horas grátis dentro de uma hora para concluir o cadastro.");
      }
    } finally {
      aguardar(false);
    }
  }

  const confirmar = etapa === 3 && confirmarEmail;
  const email = dados.admin.email?.trim().toLowerCase();
  const enviado = confirmar && destinatario === email;
  async function solicitarCodigo() {
    if (ocupado) return;
    aguardar(true);
    avisar("");
    try {
      const aparelho = (await aparelhoAndroid.identificar()).chave;
      const r = await fetch("/api/oficinas/codigo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, aparelho }),
      });
      if (!r.ok) return avisar((await r.json()).erro);
      enviadoPara(email);
      digitarCodigo("");
      avisar(caixaSimulada() ? "" : "Código enviado. Confira a caixa de entrada e a pasta de spam.");
    } catch {
      avisar("Não foi possível solicitar o código. Confira a conexão e use o aplicativo Android atualizado.");
    } finally {
      aguardar(false);
    }
  }
  async function enviar(e) {
    e.preventDefault();
    if (ocupado) return;
    if (confirmar && !enviado) return solicitarCodigo();
    if (etapa >= 0 && etapa < 3) return ir(etapa + 1);
    aguardar(true);
    definirSuporte(null);
    avisar("");
    try {
      const { oficina, admin, mecanico, login } = dados;
      const cadastro = etapa === 3;
      let aparelho;
      if (cadastro) {
        try {
          aparelho = (await aparelhoAndroid.identificar()).chave;
        } catch {
          return avisar("Não foi possível identificar o celular. Use o aplicativo Android atualizado.");
        }
      }
      const res = await fetch(cadastro ? "/api/oficinas" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cadastro ? { oficina, admin, mecanico, aparelho, codigo } : login),
      });
      const resultado = await res.json();
      if (res.status === 402) return bloquear(resultado);
      if (!res.ok) {
        if (resultado.confirmarEmail) exigirCodigo(true);
        if (cadastro && res.status === 409) {
          const destino = import.meta.env.DEV && resultado.erro?.startsWith("Este celular já iniciou uma avaliação")
            ? window.suporteAvaliacaoDemo || resultado.suporte
            : resultado.suporte;
          definirSuporte(linkLiberacaoAvaliacao(destino, oficina.nome, admin.email));
        }
        return avisar(resultado.erro);
      }
      if (cadastro) {
        enviadoPara("");
        digitarCodigo("");
        salvar({
          oficina: {},
          admin: {},
          mecanico: {},
          login: { login: admin.email },
        });
        ir(-1);
        avisar(
          "Oficina cadastrada. Entre com a senha do administrador para abrir o guia.",
        );
      } else entrar(resultado.token);
    } catch {
      avisar(
        "Sem conexão com o servidor. Confira a internet e tente novamente.",
      );
    } finally {
      aguardar(false);
    }
  }
  return (
    <main className="entrada">
      <strong className="assinatura">
        <svg viewBox="26 34 56 40" width="40" aria-hidden="true">
          <path
            fill="currentColor"
            d="M42 34H80L74 43H36Z M59 45L26 55H47L41 63L82 52H53Z M35 65H77L71 74H29Z"
          />
        </svg>
        E-DIAGNÓSTICO
      </strong>
      {etapa === -2 ? (
        <>
          <h1>Bem-vindo à sua oficina</h1>
          <p>
            Cadastre sua equipe para testar por 24 horas. Se a oficina já está
            cadastrada, entre com sua conta.
          </p>
          {preco && <p>Após as 24 horas grátis, <strong>{preco} por mês por oficina</strong>. Sem cobrança automática.</p>}
          <button className="principal-acesso" onClick={() => ir(0)}>
            Cadastrar minha oficina
          </button>
          <button onClick={() => ir(-1)}>Já tenho cadastro</button>
        </>
      ) : (
        <>
          {etapa >= 0 && (
            <>
              <small>ETAPA {etapa + 1} DE 4</small>
              <progress value={etapa + 1} max="4" />
            </>
          )}
          <h1>{titulos[etapa] || "Entrar na oficina"}</h1>
          <p>{descricoes[etapa] || "Use as credenciais do seu perfil."}</p>
          {etapa === 3 && preco && <p>Depois do teste, {preco} por mês por oficina. A ativação é opcional.</p>}
          <form key={chave} onSubmit={enviar}>
            {etapa === 0 && (
              <>
                {campo("nome", "Nome da oficina")}
                {campo("cnpj", "CNPJ", {
                  required: false,
                  maxLength: 18,
                  inputMode: "numeric",
                  pattern:
                    "[0-9]{14}|[0-9]{2}\\.[0-9]{3}\\.[0-9]{3}/[0-9]{4}-[0-9]{2}",
                })}
                {campo("telefone", "Telefone", {
                  type: "tel",
                  required: false,
                  maxLength: 40,
                })}
                <EnderecoOficina valor={atual.endereco} alterar={atualizar} />
                <label>
                  Logotipo (PNG, JPG ou WebP até 40 KB)
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => {
                      const file = e.target.files[0];
                      atualizar("logo", "");
                      definirSuporte(null);
    avisar("");
                      if (!file) return;
                      if (file.size > 40960) {
                        e.target.value = "";
                        return avisar("Escolha uma imagem de até 40 KB.");
                      }
                      const reader = new FileReader();
                      reader.onload = () => atualizar("logo", reader.result);
                      reader.readAsDataURL(file);
                    }}
                  />
                </label>
                {atual.logo && (
                  <img width="64" src={atual.logo} alt="Logotipo escolhido" />
                )}
              </>
            )}
            {(etapa === 1 || etapa === 2) && (
              <>
                {campo("nome", "Nome completo")}
                {campo("email", "E-mail", { type: "email", maxLength: 254 })}
                {campo("usuario", "Usuário", {
                  onBlur: (e) => atualizar("usuario", e.target.value.trim()),
                  pattern: "[A-Za-z0-9._\\-]{3,80}",
                  title:
                    "De 3 a 80 letras sem acento, números, ponto, hífen ou sublinhado.",
                  autoComplete: "off",
                })}
              </>
            )}
            {etapa === -1 &&
              campo("login", "Usuário ou e-mail", {
                autoComplete: "username",
                maxLength: 254,
              })}
            {etapa !== 0 && etapa !== 3 && (
              <div>
                <label htmlFor="senha">
                  Senha {etapa !== -1 && "(mínimo de 8 caracteres)"}
                </label>
                <CampoSenha
                  id="senha"
                  value={atual.senha || ""}
                  required
                  autoComplete={
                    etapa === -1 ? "current-password" : "new-password"
                  }
                  minLength={etapa === -1 ? 1 : 8}
                  onChange={(e) => atualizar("senha", e.target.value)}
                />
              </div>
            )}
            {etapa === 3 &&
              etapas.slice(0, 3).map((k, i) => (
                <div key={k}>
                  <strong>{titulos[i]}</strong>
                  <p>
                    {[
                      dados[k].nome,
                      dados[k].usuario,
                      dados[k].email,
                      dados[k].cnpj,
                      dados[k].telefone,
                      dados[k].endereco,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={() => ir(i)}
                  >
                    Editar {titulos[i].toLowerCase()}
                  </button>
                </div>
              ))}
            {confirmar && (
              <section className="confirmacao-email">
                <strong>Confirme o e-mail do administrador</strong>
                {caixaSimulada() ? (
                  <p>Na demonstração, o código aparece somente em <b>E-mails de teste</b>. Nenhuma mensagem é enviada para a caixa pessoal.</p>
                ) : <p>{enviado ? "Código enviado para " : "Vamos enviar um código para "}<b>{email}</b>.</p>}
                {enviado && <>
                  <CodigoEmail valor={codigo} alterar={digitarCodigo} />
                  <small>Válido por 10 minutos. Use o código mais recente.</small>
                  <button type="button" disabled={ocupado} onClick={solicitarCodigo}>Reenviar código</button>
                </>}
              </section>
            )}
            {erro && <p role="status">{erro}</p>}
            {podeLiberarDemo && (
              <button type="button" disabled={ocupado} onClick={liberarDemo}>
                Abrir liberação do Super Administrador
              </button>
            )}
            {suporte && (
              <>
                <a className="principal-acesso solicitar-liberacao" href={suporte}
                  target="_blank" rel="noopener noreferrer">
                  <IconeWhatsApp />
                  Solicitar liberação pelo WhatsApp
                </a>
                <p>
                  {podeLiberarDemo
                    ? "O botão abre o WhatsApp real do suporte. Use dados fictícios e confira a mensagem sem enviar."
                    : "Confira o nome da oficina e o e-mail do administrador na mensagem e envie pelo WhatsApp."}{" "}
                  Mantenha esta tela aberta. Após a autorização, volte aqui e conclua o cadastro em até uma hora.
                </p>
              </>
            )}
            {podeLiberarDemo && (
              <button type="button" disabled={ocupado} onClick={() => ir(-2)}>
                Voltar ao início
              </button>
            )}
            {!podeLiberarDemo && <button className={suporte ? "" : "principal-acesso"} disabled={ocupado}>
              {ocupado
                ? "Aguarde…"
                : confirmar && !enviado
                  ? (caixaSimulada() ? "Gerar código de teste" : "Enviar código por e-mail")
                : suporte
                  ? "Concluir cadastro após liberação"
                  : etapa === 3
                  ? "Iniciar 24 horas grátis"
                  : etapa === -1
                    ? "Entrar"
                    : "Continuar"}
            </button>}
            <button
              type="button"
              disabled={ocupado}
              onClick={() => ir(etapa <= 0 ? -2 : etapa - 1)}
            >
              Voltar
            </button>
          </form>
          {etapa === -1 && <RecuperacaoAdmin />}
        </>
      )}
    </main>
  );
}
