import { useState } from "react";
import CampoSenha from "./CampoSenha";
import RecuperacaoAdmin from "./RecuperacaoAdmin";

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
  "As 24 horas começam ao confirmar. Não há cobrança automática.",
];

export default function CadastroOficina({ entrar, bloquear }) {
  const [etapa, mudar] = useState(-2);
  const [dados, salvar] = useState({
    oficina: {},
    admin: {},
    mecanico: {},
    login: {},
  });
  const [erro, avisar] = useState("");
  const [ocupado, aguardar] = useState(false);
  const chave = etapas[etapa] || "login";
  const atual = dados[chave];
  function ir(n) {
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
  async function enviar(e) {
    e.preventDefault();
    if (ocupado) return;
    if (etapa >= 0 && etapa < 3) return ir(etapa + 1);
    aguardar(true);
    avisar("");
    try {
      const { oficina, admin, mecanico, login } = dados;
      const cadastro = etapa === 3;
      const res = await fetch(cadastro ? "/api/oficinas" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cadastro ? { oficina, admin, mecanico } : login),
      });
      const resultado = await res.json();
      if (res.status === 402) return bloquear(resultado);
      if (!res.ok) return avisar(resultado.erro);
      if (cadastro) {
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
                {campo("endereco", "Endereço", {
                  required: false,
                  maxLength: 250,
                })}
                <label>
                  Logotipo (PNG, JPG ou WebP até 40 KB)
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => {
                      const file = e.target.files[0];
                      atualizar("logo", "");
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
                  Senha {etapa !== -1 && "(mínimo de 12 caracteres)"}
                </label>
                <CampoSenha
                  id="senha"
                  value={atual.senha || ""}
                  required
                  autoComplete={
                    etapa === -1 ? "current-password" : "new-password"
                  }
                  minLength={etapa === -1 ? 1 : 12}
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
            {erro && <p role="status">{erro}</p>}
            <button className="principal-acesso" disabled={ocupado}>
              {ocupado
                ? "Aguarde…"
                : etapa === 3
                  ? "Iniciar 24 horas grátis"
                  : etapa === -1
                    ? "Entrar"
                    : "Continuar"}
            </button>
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
