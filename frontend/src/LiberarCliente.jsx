import { useEffect, useRef, useState } from "react";
import "./PortalCliente.css";

async function solicitar(url, method, body) {
  const resposta = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const dados = await resposta.json().catch(() => null);
  if (!resposta.ok || !dados)
    throw Error(dados?.erro || "Confira a conexão e atualize a lista.");
  return dados;
}

export function WhatsAppCliente() {
  const [numero, editar] = useState(null);
  const [mensagem, avisar] = useState("");
  const [ocupado, aguardar] = useState(false);
  useEffect(() => {
    solicitar("/api/admin/whatsapp-cliente", "GET")
      .then((d) => editar(d.numero || ""))
      .catch(() =>
        avisar(
          "Não foi possível consultar o WhatsApp. Abra esta aba novamente.",
        ),
      );
  }, []);
  return (
    <form
      className="cadastro-formulario"
      onSubmit={async (e) => {
        e.preventDefault();
        aguardar(true);
        try {
          const dados = await solicitar("/api/admin/whatsapp-cliente", "PUT", {
            numero,
          });
          editar(dados.numero || "");
          avisar(dados.numero ? "WhatsApp salvo." : "Contato desativado.");
        } catch (erro) {
          avisar(erro.message);
        } finally {
          aguardar(false);
        }
      }}
    >
      <h2>WhatsApp da oficina</h2>
      <label>
        Número para dúvidas e orçamentos
        <input
          type="tel"
          placeholder="DDD e número"
          disabled={numero === null || ocupado}
          value={numero ?? ""}
          onChange={(e) => {
            editar(e.target.value);
            avisar("");
          }}
        />
      </label>
      <p>
        Os clientes verão este número no aplicativo. Deixe em branco para
        desativar o contato.
      </p>
      <div className="cadastro-acoes">
        <button disabled={numero === null || ocupado}>Salvar WhatsApp</button>
      </div>
      {mensagem && <p role="status">{mensagem}</p>}
    </form>
  );
}

export function ContatoMecanico({ id, conta, aoSalvar }) {
  const [dados, definir] = useState(null);
  const [mensagem, avisar] = useState("");
  const [ocupado, aguardar] = useState(false);
  async function carregar(e) {
    if (!e.currentTarget.open) return;
    definir(null);
    aguardar(true);
    avisar("");
    try {
      const lista = await solicitar("/api/contato-mecanico", "GET");
      const registro = lista.mecanicos.find((m) => String(m.id) === String(id));
      if (!registro) throw Error("Abra o cadastro usando a conta do mecânico.");
      definir({ ...registro, proprio: lista.proprio });
    } catch (erro) {
      avisar(erro.message);
    } finally {
      aguardar(false);
    }
  }
  async function salvar(e) {
    e.preventDefault();
    aguardar(true);
    avisar("");
    try {
      const resultado = await solicitar("/api/contato-mecanico/" + id, "PUT", {
        numero: dados.numero || "",
        autorizado: dados.autorizado,
      });
      definir({ ...dados, ...resultado });
      aoSalvar?.(resultado);
      avisar(
        resultado.autorizado
          ? "Contato direto autorizado."
          : "Número salvo. Contato direto desativado.",
      );
    } catch (erro) {
      avisar(erro.message);
    } finally {
      aguardar(false);
    }
  }
  return (
    <details className="contato-mecanico" onToggle={carregar}>
      <summary>
        WhatsApp profissional
        {conta && (
          <small className="estado-contato">
            {!conta.ativo
              ? "Conta inativa"
              : !conta.tem_whatsapp
                ? "Sem número"
                : conta.contato_autorizado
                  ? "Contato autorizado"
                  : "Contato desativado"}
          </small>
        )}
      </summary>
      {dados && (
        <form onSubmit={salvar}>
          <label>
            Número com DDD
            <input
              type="tel"
              disabled={ocupado}
              value={dados.numero || ""}
              onChange={(e) => {
                definir({
                  ...dados,
                  numero: e.target.value,
                  autorizado: false,
                });
                avisar("");
              }}
            />
          </label>
          <label className="autorizar-contato">
            <input
              type="checkbox"
              disabled={ocupado || !dados.numero}
              checked={dados.autorizado}
              onChange={(e) => {
                definir({ ...dados, autorizado: e.target.checked });
                avisar("");
              }}
            />{" "}
            {dados.proprio
              ? "Autorizo meus clientes a ver este número no WhatsApp e falar comigo sobre os serviços que realizei."
              : "Autorizar os clientes atendidos por este mecânico a falar com ele pelo WhatsApp."}
          </label>
          {!dados.proprio && (
            <small>
              Confirme com o mecânico antes de liberar o número profissional.
            </small>
          )}
          <button type="submit" disabled={ocupado}>
            Salvar contato profissional
          </button>
        </form>
      )}
      <p role="status">{ocupado ? "Aguarde…" : mensagem}</p>
    </details>
  );
}

export default function LiberarCliente({ cliente }) {
  const modal = useRef(null);
  const [equipe, listar] = useState(null);
  async function abrir() {
    avisar("");
    listar(null);
    modal.current.showModal();
    aguardar(true);
    try {
      listar(await solicitar("/api/contato-mecanico", "GET"));
    } catch {
      avisar("Não foi possível consultar a equipe. Feche e tente novamente.");
    } finally {
      aguardar(false);
    }
  }
  const [ativo, ativar] = useState(cliente.acesso_ativo);
  const [acesso, mostrar] = useState(null);
  const [mensagem, avisar] = useState("");
  const [ocupado, aguardar] = useState(false);
  async function enviar(e) {
    e.preventDefault();
    if (ocupado) return;
    const form = e.currentTarget;
    const acao =
      e.nativeEvent.submitter?.value || (ativo ? "registrar" : "liberar");
    if (
      acao === "suspender" &&
      !confirm(
        "Suspender o acesso de " + cliente.nome + " e encerrar as sessões?",
      )
    )
      return;
    if (
      acao === "redefinir" &&
      !confirm(
        "Encerrar as sessões e gerar uma nova senha para " + cliente.nome + "?",
      )
    )
      return;
    aguardar(true);
    avisar("");
    try {
      const dados = await solicitar(
        "/api/clientes/" + cliente.id + "/portal",
        "POST",
        {
          acao,
          mecanicoId: form.elements.responsavel?.value || undefined,
          descricao: form.elements.descricao.value,
          concluido: form.elements.concluido.checked,
        },
      );
      ativar(dados.ativo);
      mostrar(dados.acesso);
      form.reset();
      avisar(
        dados.acesso
          ? ""
          : dados.ativo
            ? "Serviço registrado no histórico."
            : "Acesso suspenso.",
      );
    } catch {
      avisar(
        "Não foi possível confirmar a operação. Atualize a lista antes de tentar novamente.",
      );
    } finally {
      aguardar(false);
    }
  }
  return (
    <>
      <button type="button" className="secundario" onClick={abrir}>
        {ativo ? "Gerenciar acesso" : "Liberar acesso"}
      </button>
      <dialog
        className="liberar-cliente"
        ref={modal}
        aria-label="Acesso do cliente"
        onCancel={(e) => {
          if (ocupado) e.preventDefault();
        }}
        onClose={() => {
          mostrar(null);
          modal.current.querySelector("form")?.reset();
        }}
      >
        <h2>{cliente.nome}</h2>
        <p>
          {cliente.veiculo || cliente.telefone || "Cadastro nº " + cliente.id}
        </p>
        {acesso ? (
          <section>
            <p>
              Entregue estes dados somente ao cliente. A senha de oito números
              aparece uma única vez e deve ser trocada no primeiro acesso.
            </p>
            <p>
              Usuário <strong>{acesso.usuario}</strong>
            </p>
            <p>
              Senha temporária <strong>{acesso.senha}</strong>
            </p>
          </section>
        ) : (
          <form onSubmit={enviar}>
            <label>
              Serviço concluído
              <input
                name="descricao"
                required
                maxLength={300}
                placeholder="Ex. Troca das pastilhas de freio"
              />
            </label>
            {equipe?.proprio ? (
              <p>Responsável pelo serviço · {equipe.mecanicos[0]?.nome}</p>
            ) : (
              equipe && (
                <label>
                  Mecânico responsável
                  <select name="responsavel" defaultValue="">
                    <option value="">Atendimento pela oficina</option>
                    {equipe.mecanicos
                      .filter((m) => m.ativo)
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.nome}
                        </option>
                      ))}
                  </select>
                </label>
              )
            )}
            <label>
              <input name="concluido" type="checkbox" required /> Confirmo que o
              serviço foi realizado para este cliente e pode aparecer no
              histórico dele.
            </label>
            <button
              disabled={ocupado || !equipe}
              value={ativo ? "registrar" : "liberar"}
            >
              {ativo ? "Adicionar ao histórico" : "Registrar e liberar acesso"}
            </button>
            {ativo && (
              <>
                <button
                  type="submit"
                  disabled={ocupado}
                  formNoValidate
                  value="redefinir"
                >
                  Gerar nova senha
                </button>
                <button
                  type="submit"
                  className="perigo"
                  disabled={ocupado}
                  formNoValidate
                  value="suspender"
                >
                  Suspender acesso
                </button>
              </>
            )}
          </form>
        )}
        {mensagem && <p role="status">{mensagem}</p>}
        <button
          type="button"
          disabled={ocupado}
          onClick={() => modal.current.close()}
        >
          Fechar
        </button>
      </dialog>
    </>
  );
}
