import CodigoEmail from "./CodigoEmail";
import { caixaSimulada } from "./caixaSimulada";
import EnderecoOficina from "./EnderecoOficina";
import { useEffect, useState } from "react";
import CampoSenha from "./CampoSenha";
import "./MinhaOficina.css";

const rota = "/api/admin/minha-oficina";
export default function MinhaOficina({ requisicao }) {
  const [dados, definir] = useState(null);
  const [original, guardar] = useState(null);
  const [erro, falha] = useState("");
  const [aviso, informar] = useState("");
  const [ocupado, aguardar] = useState(false);
  const [entrar, renovar] = useState(false);
  useEffect(() => {
    const c = new AbortController();
    requisicao(rota, { signal: c.signal })
      .then((d) => {
        if (!c.signal.aborted) {
          definir(d);
          guardar(d);
        }
      })
      .catch((e) => {
        if (!c.signal.aborted) falha(e.message);
      });
    return () => c.abort();
  }, [requisicao]);

  if (!dados)
    return erro ? (
      <p role="alert">{erro}</p>
    ) : (
      <p role="status">Carregando oficina…</p>
    );
  if (entrar)
    return (
      <div role="status">
        <h2>Alterações salvas</h2>
        <p>Suas sessões foram encerradas. Entre com os dados atualizados.</p>
        <button type="button" onClick={() => window.location.reload()}>
          Voltar ao login
        </button>
      </div>
    );
  const novoEmail =
    dados.email.trim().toLowerCase() !== original.email.toLowerCase();
  const encerrar =
    novoEmail || dados.usuario?.trim() !== original.usuario || dados.senha;
  function mudar(chave, valor) {
    falha("");
    informar("");
    definir((d) => ({
      ...d,
      [chave]: valor,
      ...(chave === "email" ? { codigo: "" } : {}),
    }));
  }
  function campo(chave, titulo, maxLength, extra = {}) {
    return (
      <label>
        {titulo}
        <input
          value={dados[chave] ?? ""}
          maxLength={maxLength}
          onChange={(e) => mudar(chave, e.target.value)}
          {...extra}
        />
      </label>
    );
  }
  function senha(chave, titulo) {
    const id = "oficina-" + chave;
    return (
      <div className="cadastro-campo-senha">
        <label htmlFor={id}>{titulo}</label>
        <CampoSenha
          id={id}
          value={dados[chave] || ""}
          required={
            chave === "atual" || (chave === "repetir" && Boolean(dados.senha))
          }
          autoComplete={chave === "atual" ? "current-password" : "new-password"}
          minLength={8}
          onChange={(e) => mudar(chave, e.target.value)}
        />
      </div>
    );
  }
  function logo(e) {
    const arquivo = e.target.files[0];
    if (!arquivo) return;
    e.target.value = "";
    if (
      arquivo.size > 40960 ||
      !["image/jpeg", "image/png", "image/webp"].includes(arquivo.type)
    )
      return falha("Selecione uma imagem PNG, JPG ou WebP de até 40 KB.");
    const leitor = new FileReader();
    aguardar(true);
    leitor.onload = () => mudar("logo", leitor.result);
    leitor.onerror = () => falha("Não foi possível ler a imagem.");
    leitor.onloadend = () => aguardar(false);
    leitor.readAsDataURL(arquivo);
  }
  async function enviar(codigo) {
    if (ocupado) return;
    falha("");
    informar("");
    if (!dados.atual) return falha("Informe a senha atual em Segurança.");
    if (!codigo && (dados.senha || "") !== (dados.repetir || ""))
      return falha("As novas senhas devem ser iguais.");
    aguardar(true);
    try {
      if (codigo) {
        await requisicao(rota + "/codigo", {
          method: "POST",
          body: JSON.stringify({ email: dados.email, atual: dados.atual }),
        });
        mudar("codigo", "");
        informar(caixaSimulada() ? "Código disponível em E-mails de teste por 10 minutos." : "Código enviado ao novo e-mail. Ele vale por 10 minutos.");
        return;
      }
      const corpo = { ...dados };
      delete corpo.repetir;
      delete corpo.confirmacao;
      const resposta = await requisicao(rota, {
        method: "PUT",
        body: JSON.stringify(corpo),
      });
      if (resposta.entrar) {
        localStorage.removeItem("ediagnostico-token");
        localStorage.removeItem("ediagnostico-usuario");
        renovar(true);
      } else {
        definir({ ...dados, atual: "", senha: "", repetir: "", codigo: "" });
        informar("Alterações salvas.");
      }
    } catch (e) {
      falha(e.message);
    } finally {
      aguardar(false);
    }
  }
  return (
    <form
      role="tabpanel"
      aria-label="Minha oficina"
      className="minha-oficina"
      onSubmit={(e) => {
        e.preventDefault();
        enviar(false);
      }}
    >
      <fieldset className="cadastro-formulario" disabled={ocupado}>
        <h2>Dados da oficina</h2>
        {campo("oficina", "Nome da oficina", 160, { required: true })}
        {campo("cnpj", "CNPJ (opcional)", 18, { inputMode: "numeric" })}
        {campo("telefone", "Telefone", 40, { type: "tel" })}
        {campo("whatsapp", "WhatsApp para orçamentos", 22, {
          type: "tel",
          placeholder: "DDD e número",
        })}
        <label>
          Logotipo (PNG, JPG ou WebP até 40 KB)
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={logo}
          />
        </label>
        {dados.logo && (
          <div className="cadastro-acoes">
            <img src={dados.logo} alt="Logotipo da oficina" />
            <button
              type="button"
              className="secundario"
              onClick={() => mudar("logo", "")}
            >
              Remover logotipo
            </button>
          </div>
        )}
        <EnderecoOficina valor={dados.endereco} alterar={mudar} />
      </fieldset>
      <fieldset className="cadastro-formulario" disabled={ocupado}>
        <h2>Minha conta</h2>
        {campo("nome", "Nome do administrador", 160, { required: true })}
        {campo("usuario", "Usuário para entrar", 80, {
          required: true,
          autoCapitalize: "none",
        })}
        {campo("email", "E-mail do administrador", 254, {
          type: "email",
          required: true,
          readOnly: !dados.confirmacao,
        })}
        {!dados.confirmacao && (
          <small>
            Para trocar o e-mail, o envio de códigos precisa estar ativo neste
            ambiente.
          </small>
        )}
      </fieldset>
      <fieldset className="cadastro-formulario" disabled={ocupado}>
        <h2>Segurança</h2>
        {senha("atual", "Senha atual")}
        {novoEmail && caixaSimulada() && <small>Na demonstração, o código aparece apenas em E-mails de teste. Nenhuma mensagem é enviada para a caixa pessoal.</small>}
        {novoEmail && (
          <button type="button" onClick={() => enviar(true)}>
            {caixaSimulada() ? "Gerar código de teste" : "Enviar código ao novo e-mail"}
          </button>
        )}
        {novoEmail && <CodigoEmail valor={dados.codigo} alterar={v=>mudar("codigo",v)} />}
        {senha("senha", "Nova senha (opcional)")}
        {dados.senha && senha("repetir", "Confirmar nova senha")}
        <small>
          {encerrar
            ? "Ao salvar, você precisará entrar novamente em todos os aparelhos."
            : "Para manter a senha atual, deixe a nova senha em branco. Use pelo menos 8 caracteres para uma nova senha."}
        </small>
        {erro && (
          <p role="alert" className="admin-erro">
            {erro}
          </p>
        )}
        {aviso && <p role="status">{aviso}</p>}
        <div className="cadastro-acoes">
          <button type="submit">
            {ocupado ? "Aguarde…" : "Salvar alterações"}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
