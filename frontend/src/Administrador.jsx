import MinhaOficina from "./MinhaOficina";
import Oficinas from "./Oficinas";
import LiberarCliente, { WhatsAppCliente, ContatoMecanico } from "./LiberarCliente";
import { comportamentoRolagem } from "./preferenciasInterface.js";
import { filtrarPorNome } from "./buscaCadastros";
import { useCallback, useEffect, useState } from "react";
import HistoricoCliente from "./HistoricoCliente";
import CampoSenha from "./CampoSenha";

const clienteVazio = { nome: "", telefone: "", email: "", veiculo: "" };
const mecanicoVazio = { usuario:"", nome: "", email: "", senha: "", ativo: true };
const contatoWhatsAppVazio = { nome: "", telefone: "" };

function Administrador({ token, abrirMecanico, superAdmin, mensalidade }) {
  const [aba, setAba] = useState("mecanicos");
  const [mecanicos, setMecanicos] = useState([]);
  const [buscaMecanico, setBuscaMecanico] = useState("");
  const mecanicosFiltrados = filtrarPorNome(mecanicos, buscaMecanico);
  const [clienteHistorico, verHistorico] = useState(null);
  const [clientes, setClientes] = useState([]);
  const [buscaCliente, setBuscaCliente] = useState("");
  const clientesFiltrados = filtrarPorNome(clientes, buscaCliente);
  const [contatosWhatsApp, setContatosWhatsApp] = useState([]);
  const [formWhatsApp, setFormWhatsApp] = useState(contatoWhatsAppVazio);
  const [formMecanico, setFormMecanico] = useState(mecanicoVazio);
  const [formCliente, setFormCliente] = useState(clienteVazio);
  const [mecanicoEditando, setMecanicoEditando] = useState(null);
  const [clienteEditando, setClienteEditando] = useState(null);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  const requisicao = useCallback(
    async (url, options = {}) => {
      const resposta = await fetch(url, {
        ...options,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(options.body ? { "Content-Type": "application/json" } : {}),
          ...options.headers,
        },
      });
      if (resposta.status === 204) return null;
      const dados = await resposta.json();
      if (!resposta.ok)
        throw new Error(dados.erro || "Não foi possível concluir a operação.");
      return dados;
    },
    [token],
  );

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro("");
    try {
      const [dadosMecanicos, dadosClientes, dadosWhatsApp] = await Promise.all([
        requisicao("/api/admin/mecanicos"),
        requisicao("/api/admin/clientes"),
        requisicao("/api/admin/whatsapp-contatos"),
      ]);

      setMecanicos(dadosMecanicos.mecanicos || []);
      setClientes(dadosClientes.clientes || []);
      setContatosWhatsApp(dadosWhatsApp.contatos || []);
    } catch (falha) {
      setErro(falha.message);
    } finally {
      setCarregando(false);
    }
  }, [requisicao]);

  useEffect(() => {
    // Busca os registros iniciais ao abrir a área administrativa.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregar();
  }, [carregar]);

  async function salvarMecanico(evento) {
    evento.preventDefault();
    setErro("");
    try {
      const metodo = mecanicoEditando ? "PUT" : "POST";
      const url = mecanicoEditando
        ? `/api/admin/mecanicos/${mecanicoEditando.id}`
        : "/api/admin/mecanicos";
      await requisicao(url, {
        method: metodo,
        body: JSON.stringify(mecanicoEditando && formMecanico.usuario === (mecanicoEditando.usuario || "") ? {...formMecanico,usuario:undefined} : formMecanico),
      });
      setFormMecanico(mecanicoVazio);
      setMecanicoEditando(null);
      await carregar();
    } catch (falha) {
      setErro(falha.message);
    }
  }

  async function salvarCliente(evento) {
    evento.preventDefault();
    setErro("");
    try {
      const metodo = clienteEditando ? "PUT" : "POST";
      const url = clienteEditando
        ? `/api/admin/clientes/${clienteEditando.id}`
        : "/api/admin/clientes";
      await requisicao(url, {
        method: metodo,
        body: JSON.stringify(formCliente),
      });
      setFormCliente(clienteVazio);
      setClienteEditando(null);
      await carregar();
    } catch (falha) {
      setErro(falha.message);
    }
  }

  async function salvarContatoWhatsApp(evento) {
    evento.preventDefault();
    setErro("");

    try {
      await requisicao("/api/admin/whatsapp-contatos", {
        method: "POST",
        body: JSON.stringify(formWhatsApp),
      });

      setFormWhatsApp(contatoWhatsAppVazio);
      await carregar();
    } catch (falha) {
      setErro(falha.message);
    }
  }

  async function alternarAtivo(mecanico) {
    setErro("");
    try {
      await requisicao(`/api/admin/mecanicos/${mecanico.id}`, {
        method: "PUT",
        body: JSON.stringify({
          nome: mecanico.nome,
          email: mecanico.email,
          ativo: !mecanico.ativo,
          senha: "",
        }),
      });
      await carregar();
    } catch (falha) {
      setErro(falha.message);
    }
  }

  async function excluirMecanico(mecanico) {
    if (
      !window.confirm(
        `Excluir a conta de ${mecanico.nome}? Esta ação não pode ser desfeita.`,
      )
    )
      return;
    setErro("");
    try {
      await requisicao(`/api/admin/mecanicos/${mecanico.id}`, {
        method: "DELETE",
      });
      setMecanicos((lista) => lista.filter((item) => item.id !== mecanico.id));
      if (mecanicoEditando?.id === mecanico.id) {
        setMecanicoEditando(null);
        setFormMecanico(mecanicoVazio);
      }
    } catch (falha) {
      setErro(falha.message);
    }
  }

  async function excluirCliente(cliente) {
    if (!window.confirm(`Excluir o cadastro, o acesso e o histórico de ${cliente.nome}? Esta ação não pode ser desfeita.`)) return;
    setErro("");
    try {
      await requisicao(`/api/admin/clientes/${cliente.id}`, {
        method: "DELETE",
      });
      setClientes((lista) => lista.filter((item) => item.id !== cliente.id));
    } catch (falha) {
      setErro(falha.message);
    }
  }
  async function excluirContatoWhatsApp(contato) {
    if (
      !window.confirm(`Deseja excluir o contato de WhatsApp ${contato.nome}?`)
    ) {
      return;
    }

    setErro("");

    try {
      await requisicao(`/api/admin/whatsapp-contatos/${contato.id}`, {
        method: "DELETE",
      });

      setContatosWhatsApp((lista) =>
        lista.filter((item) => item.id !== contato.id),
      );
    } catch (falha) {
      setErro(falha.message);
    }
  }

  return (
    <section className="principal cadastros-oficina admin-oficina">
      <span className="etiqueta">ADMINISTRAÇÃO</span>
      <h1>Gerenciar cadastros</h1>
      <p>Administre as contas dos mecânicos e os cadastros de clientes.</p>
      {abrirMecanico && (
        <button type="button" className="atalho-mecanico" onClick={abrirMecanico}>
          Abrir área do mecânico
        </button>
      )}
      <div
        className="cadastros-abas"
        role="tablist"
        aria-label="Cadastros administrativos"
      >
        <button
          type="button"
          role="tab"
          aria-selected={aba === "mecanicos"}
          className={aba === "mecanicos" ? "ativa" : ""}
          onClick={() => setAba("mecanicos")}
        >
          Mecânicos ({mecanicos.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={aba === "clientes"}
          className={aba === "clientes" ? "ativa" : ""}
          onClick={() => setAba("clientes")}
        >
          Clientes ({clientes.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={aba === "whatsapp"}
          className={aba === "whatsapp" ? "ativa" : ""}
          onClick={() => setAba("whatsapp")}
        >
          WhatsApp ({contatosWhatsApp.length})
        </button>
        <button type="button" role="tab" aria-selected={aba === "minha"}
          className={aba === "minha" ? "ativa" : ""} onClick={() => setAba("minha")}>
          Minha oficina
        </button>
        {superAdmin && (
          <button type="button" role="tab" aria-selected={aba === "oficinas"}
            className={aba === "oficinas" ? "ativa" : ""}
            onClick={() => setAba("oficinas")}>
            Oficinas
          </button>
        )}
      </div>
      {erro && (
        <p className="admin-erro" role="alert">
          {erro}
        </p>
      )}
      {carregando && <p role="status">Carregando cadastros…</p>}

      {aba === "minha" ? <MinhaOficina requisicao={requisicao} /> : superAdmin && aba === "oficinas" ? (
        <div role="tabpanel" aria-label="Oficinas">
          <Oficinas mensalidade={mensalidade} />
        </div>
      ) : aba === "mecanicos" ? (
        <>
          <form className="cadastro-formulario" onSubmit={salvarMecanico}>
            <h2>
              {mecanicoEditando ? "Editar mecânico" : "Cadastrar mecânico"}
            </h2>
            <label>
              Nome
              <input
                required
                value={formMecanico.nome}
                onChange={(e) =>
                  setFormMecanico({ ...formMecanico, nome: e.target.value })
                }
              />
            </label>
            <label>
              Usuário
              <input
                required
                maxLength={80}
                value={formMecanico.usuario}
                onChange={e=>setFormMecanico({...formMecanico,usuario:e.target.value})}
              />
              <small>{mecanicoEditando ? "Alterar o login encerra as sessões do mecânico." : "Use um nome de usuário exclusivo, sem espaços ou acentos."}</small>
            </label>
            <label>
              E-mail
              <input
                type="email"
                required
                value={formMecanico.email}
                onChange={(e) =>
                  setFormMecanico({ ...formMecanico, email: e.target.value })
                }
              />
            </label>
            <div className="cadastro-campo-senha">
              <label htmlFor="senha-mecanico">
                {mecanicoEditando ? "Nova senha (opcional)" : "Senha inicial"}
              </label>
              <CampoSenha
                id="senha-mecanico"
                required={!mecanicoEditando}
                minLength={8}
                autoComplete="new-password"
                value={formMecanico.senha}
                onChange={(e) =>
                  setFormMecanico({ ...formMecanico, senha: e.target.value })
                }
                placeholder={
                  mecanicoEditando
                    ? "Deixe vazio para manter a senha"
                    : "Mínimo de 8 caracteres"
                }
              />
            </div>
            {mecanicoEditando && (
              <label className="admin-status">
                <input
                  type="checkbox"
                  checked={formMecanico.ativo}
                  onChange={(e) =>
                    setFormMecanico({
                      ...formMecanico,
                      ativo: e.target.checked,
                    })
                  }
                />{" "}
                Conta ativa
              </label>
            )}
            <div className="cadastro-acoes">
              <button type="submit">
                {mecanicoEditando ? "Salvar alterações" : "Criar conta"}
              </button>
              {mecanicoEditando && (
                <button
                  type="button"
                  className="secundario"
                  onClick={() => {
                    setMecanicoEditando(null);
                    setFormMecanico(mecanicoVazio);
                  }}
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>
          <div className="cadastro-lista">
            <h2>Contas de mecânicos</h2>
            <label className="cadastro-busca">
              Buscar mecânico por nome
              <input
                type="search"
                value={buscaMecanico}
                onChange={(e) => setBuscaMecanico(e.target.value)}
                placeholder="Digite nome ou sobrenome"
              />
            </label>
            <p role="status">
              {mecanicosFiltrados.length} mecânicos encontrados
            </p>
            {mecanicosFiltrados.length ? (
              mecanicosFiltrados.map((mecanico) => (
                <article className="cadastro-registro" key={mecanico.id}>
                  <div>
                    <h3>{mecanico.nome}</h3>
                    <ContatoMecanico
                      id={mecanico.id}
                      conta={mecanico}
                      aoSalvar={({numero, autorizado}) => setMecanicos(lista =>
                        lista.map(m => m.id === mecanico.id
                          ? {...m, tem_whatsapp: Boolean(numero), contato_autorizado: autorizado}
                          : m)
                      )}
                    />
                    {mecanico.usuario && <p>Usuário para entrar: {mecanico.usuario}</p>}
                    <p>
                      {mecanico.email} ·{" "}
                      {mecanico.ativo ? "Ativo" : "Desativado"}
                    </p>
                  </div>
                  <div className="cadastro-acoes">
                    <button
                      type="button"
                      className="perigo"
                      onClick={() => excluirMecanico(mecanico)}
                    >
                      Excluir
                    </button>
                    <button
                      type="button"
                      className="secundario"
                      onClick={() => {
                        setMecanicoEditando(mecanico);
                        setFormMecanico({
                          usuario: mecanico.usuario || "",
                          nome: mecanico.nome,
                          email: mecanico.email,
                          senha: "",
                          ativo: mecanico.ativo,
                        });
                        window.scrollTo({ top: 0, behavior: comportamentoRolagem() });
                      }}
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      className={mecanico.ativo ? "perigo" : "secundario"}
                      onClick={() => alternarAtivo(mecanico)}
                    >
                      {mecanico.ativo ? "Desativar" : "Reativar"}
                    </button>
                  </div>
                </article>
              ))
            ) : (
              <p className="cadastro-vazio">
                {buscaMecanico.trim()
                  ? "Nenhum mecânico encontrado com esse nome."
                  : "Nenhuma conta de mecânico cadastrada."}
              </p>
            )}
          </div>
        </>
      ) : aba === "clientes" ? (
        <>
          <form className="cadastro-formulario" onSubmit={salvarCliente}>
            <h2>{clienteEditando ? "Editar cliente" : "Cadastrar cliente"}</h2>
            <label>
              Nome
              <input
                required
                value={formCliente.nome}
                onChange={(e) =>
                  setFormCliente({ ...formCliente, nome: e.target.value })
                }
              />
            </label>
            <label>
              Telefone
              <input
                value={formCliente.telefone}
                onChange={(e) =>
                  setFormCliente({ ...formCliente, telefone: e.target.value })
                }
                placeholder="(00) 00000-0000"
              />
            </label>
            <label>
              E-mail
              <input
                type="email"
                value={formCliente.email}
                onChange={(e) =>
                  setFormCliente({ ...formCliente, email: e.target.value })
                }
              />
            </label>
            <label>
              Veículo principal
              <input
                value={formCliente.veiculo}
                onChange={(e) =>
                  setFormCliente({ ...formCliente, veiculo: e.target.value })
                }
                placeholder="Marca e modelo"
              />
            </label>
            <div className="cadastro-acoes">
              <button type="submit">
                {clienteEditando ? "Salvar alterações" : "Adicionar cliente"}
              </button>
              {clienteEditando && (
                <button
                  type="button"
                  className="secundario"
                  onClick={() => {
                    setClienteEditando(null);
                    setFormCliente(clienteVazio);
                  }}
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>
          <div className="cadastro-lista">
            <h2>Clientes cadastrados</h2>
            <label className="cadastro-busca">
              Buscar cliente por nome
              <input
                type="search"
                value={buscaCliente}
                onChange={(e) => setBuscaCliente(e.target.value)}
                placeholder="Digite nome ou sobrenome"
              />
            </label>
            <p role="status">{clientesFiltrados.length} clientes encontrados</p>
            {clientesFiltrados.length ? (
              clientesFiltrados.map((cliente) => (
                <article className="cadastro-registro" key={cliente.id}>
                  <div>
                    <h3>{cliente.nome}</h3>
                    <p>
                      {[cliente.telefone, cliente.email, cliente.veiculo]
                        .filter(Boolean)
                        .join(" · ") || "Sem dados adicionais"}
                    </p>
                  </div>
                  <div className="cadastro-acoes">
                    <button type="button" className="secundario" onClick={() => verHistorico(cliente)}>
                      Histórico
                    </button>
                    <LiberarCliente cliente={cliente} />
                    <button
                      type="button"
                      className="secundario"
                      onClick={() => {
                        setClienteEditando(cliente);
                        setFormCliente({
                          nome: cliente.nome || "",
                          telefone: cliente.telefone || "",
                          email: cliente.email || "",
                          veiculo: cliente.veiculo || "",
                        });
                        window.scrollTo({ top: 0, behavior: comportamentoRolagem() });
                      }}
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      className="perigo"
                      onClick={() => excluirCliente(cliente)}
                    >
                      Excluir
                    </button>
                  </div>
                </article>
              ))
            ) : (
              <p className="cadastro-vazio">
                {buscaCliente.trim()
                  ? "Nenhum cliente encontrado com esse nome."
                  : "Ainda não há clientes cadastrados."}
              </p>
            )}
          </div>
        </>
      ) : (
        <>
          <WhatsAppCliente />
          <form
            className="cadastro-formulario"
            onSubmit={salvarContatoWhatsApp}
          >
            <h2>Cadastrar contato de WhatsApp</h2>

            <label>
              Nome
              <input
                required
                maxLength={100}
                value={formWhatsApp.nome}
                onChange={(e) =>
                  setFormWhatsApp({
                    ...formWhatsApp,
                    nome: e.target.value,
                  })
                }
                placeholder="Nome do contato"
              />
            </label>

            <label>
              Telefone com DDD
              <input
                required
                type="tel"
                inputMode="numeric"
                maxLength={20}
                value={formWhatsApp.telefone}
                onChange={(e) =>
                  setFormWhatsApp({
                    ...formWhatsApp,
                    telefone: e.target.value,
                  })
                }
                placeholder="(11) 99999-9999"
              />
            </label>

            <div className="cadastro-acoes">
              <button type="submit">Adicionar contato</button>
            </div>
          </form>

          <div className="cadastro-lista">
            <h2>Contatos de WhatsApp</h2>

            {contatosWhatsApp.length ? (
              contatosWhatsApp.map((contato) => (
                <article className="cadastro-registro" key={contato.id}>
                  <div>
                    <h3>{contato.nome}</h3>
                    <p>{contato.telefone}</p>
                  </div>

                  <div className="cadastro-acoes">
                    <button
                      type="button"
                      className="perigo"
                      onClick={() => excluirContatoWhatsApp(contato)}
                    >
                      Excluir
                    </button>
                  </div>
                </article>
              ))
            ) : (
              <p className="cadastro-vazio">
                Nenhum contato de WhatsApp cadastrado.
              </p>
            )}
          </div>
        </>
      )}
      {clienteHistorico && (
        <HistoricoCliente cliente={clienteHistorico} requisicao={requisicao} fechar={() => verHistorico(null)} />
      )}
    </section>
  );
}

export default Administrador;
