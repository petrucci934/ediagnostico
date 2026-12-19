import { linhasEndereco } from "./enderecoOficina";
import { useEffect, useRef, useState } from "react";
import { lerRascunho, salvarRascunho } from "./orcamentoRascunho.js";
import "./Orcamento.css";
import { criarLinkWhatsApp } from "./whatsappUtils.js";
import {
  ListChecks,
  Wrench,
  Database,
  Calculator,
  UserRound,
  FileText,
  Trash2,
  X,
  Search,
} from "lucide-react";

function moeda(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function calcularValores(servico) {
  const separados =
    servico.maoDeObra != null ||
    servico.mao_de_obra != null ||
    servico.materiais != null;

  if (separados) {
    return {
      maoDeObra: Number(servico.maoDeObra ?? servico.mao_de_obra) || 0,
      materiais: Number(servico.materiais) || 0,
    };
  }

  const preco = Number(servico.preco) || 0;

  return servico.tipo === "peca"
    ? { maoDeObra: 0, materiais: preco }
    : { maoDeObra: preco, materiais: 0 };
}

function OrcamentoFormulario({ oficina, onPrecificar, ativo, token, chaveRascunho }) {
  const [inicial] = useState(() => lerRascunho(chaveRascunho));
  const [statusRascunho, setStatusRascunho] = useState(inicial.status);
  const [desfazerSelecao, setDesfazerSelecao] = useState(null);
  const [catalogoCarregado, setCatalogoCarregado] = useState(false);
  const [servicos, setServicos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [clienteId, setClienteId] = useState(inicial.dados.clienteId);
  const [veiculo, setVeiculo] = useState(inicial.dados.veiculo);
  const [observacoes, setObservacoes] = useState(inicial.dados.observacoes);
  const [busca, setBusca] = useState("");
  const [filtroVeiculo, setFiltroVeiculo] = useState("Todos");
  const [selecionados, setSelecionados] = useState(inicial.dados.selecionados);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [tentativa, setTentativa] = useState(0);
  const [erroEnvio, setErroEnvio] = useState("");

  const ultimoRascunho = useRef(JSON.stringify(inicial.dados));

  useEffect(() => {
    const dados = { clienteId, veiculo, observacoes, selecionados };
    const serializado = JSON.stringify(dados);
    if (ultimoRascunho.current === serializado) return;
    ultimoRascunho.current = serializado;
    // Persist only draft fields; catalog and customer details never enter storage.
    const status = salvarRascunho(chaveRascunho, dados);
    setStatusRascunho(status);
  }, [chaveRascunho, clienteId, veiculo, observacoes, selecionados]);

  useEffect(() => {
    if (!ativo || !token) return;

    let atual = true;

    async function carregarDados() {
      setCarregando(true);
      setErro("");

      try {
        const headers = {
          Authorization: `Bearer ${token}`,
        };

        const [resServicos, resClientes] = await Promise.all([
          fetch("/api/catalogo-oficina", { headers }),
          fetch("/api/clientes", { headers }),
        ]);

        const [dadosServicos, dadosClientes] = await Promise.all([
          resServicos.json(),
          resClientes.json(),
        ]);

        if (!resServicos.ok) {
          throw new Error(dadosServicos.erro || "Erro ao carregar serviços.");
        }

        if (!resClientes.ok) {
          throw new Error(dadosClientes.erro || "Erro ao carregar clientes.");
        }

        if (
          !Array.isArray(dadosServicos.itens) ||
          !Array.isArray(dadosClientes.clientes)
        ) {
          throw new Error(
            "Os dados recebidos estão incompletos. Reabra o orçamento para tentar novamente; sua seleção foi preservada.",
          );
        }

        if (atual) {
          setServicos(dadosServicos.itens);
          setCatalogoCarregado(true);
          setClientes(dadosClientes.clientes);
        }
      } catch (erro) {
        if (atual)
          setErro(
            erro instanceof TypeError || erro instanceof SyntaxError
              ? "Não foi possível carregar o catálogo e os clientes. Confira sua conexão e tente novamente."
              : erro.message,
          );
      } finally {
        if (atual) setCarregando(false);
      }
    }

    carregarDados();

    return () => {
      atual = false;
    };
  }, [ativo, token, tentativa]);

  const clienteSelecionado = clientes.find(
    (cliente) => String(cliente.id) === String(clienteId),
  );

  const itensSelecionados = servicos.filter((servico) =>
    selecionados.includes(String(servico.id)),
  );

  const totalMO = itensSelecionados.reduce(
    (soma, servico) => soma + calcularValores(servico).maoDeObra,
    0,
  );

  const totalMA = itensSelecionados.reduce(
    (soma, servico) => soma + calcularValores(servico).materiais,
    0,
  );

  const total = totalMO + totalMA;

  const tiposVeiculo = [
    ...new Set(servicos.map((servico) => servico.categoria).filter(Boolean)),
  ].sort((a, b) => a.localeCompare(b, "pt-BR"));

  const normalizarBusca = (texto) =>
    texto
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim()
      .replace(/\s+/g, " ");
  const termosBusca = normalizarBusca(busca).split(" ").filter(Boolean);
  const servicosFiltrados = servicos.filter((servico) => {
    const texto = normalizarBusca(`${servico.nome} ${servico.categoria || ""}`);
    const correspondeBusca = termosBusca.every((termo) =>
      texto.includes(termo),
    );

    const correspondeFiltro =
      filtroVeiculo === "Todos" || servico.categoria === filtroVeiculo;

    return correspondeBusca && correspondeFiltro;
  });

  function alternarServico(valor) {
    const id = String(valor);
    setErroEnvio("");
    setDesfazerSelecao(null);
    setSelecionados((atuais) =>
      atuais.includes(id)
        ? atuais.filter((item) => item !== id)
        : [...atuais, id],
    );
  }

  function selecionarCliente(valor) {
    setErroEnvio("");
    setClienteId(valor);

    const cliente = clientes.find((item) => String(item.id) === String(valor));

    setVeiculo(cliente?.veiculo || "");
  }

  function enviarWhatsApp() {
    if (!clienteSelecionado?.telefone) {
      setErroEnvio(
        "Selecione um cliente com telefone cadastrado para enviar por WhatsApp. Você pode imprimir ou salvar a proposta em PDF.",
      );
      return;
    }

    if (!itensSelecionados.length) {
      setErroEnvio(
        "Selecione pelo menos um serviço antes de enviar a proposta.",
      );
      return;
    }

    let telefone = String(clienteSelecionado.telefone).replace(/\D/g, "");

    if (telefone.length === 10 || telefone.length === 11) {
      telefone = `55${telefone}`;
    }

    const lista = itensSelecionados
      .map((servico) => {
        const valores = calcularValores(servico);
        return `• ${servico.nome}: ${moeda(
          valores.maoDeObra + valores.materiais,
        )}`;
      })
      .join("\n");

    const mensagem = `Olá, ${clienteSelecionado.nome}! Tudo bem? 😊

Preparamos seu orçamento${veiculo ? ` para o veículo ${veiculo}` : ""}. Confira os detalhes abaixo:

🔧 *Serviços e peças*

${lista}

📋 *Resumo do orçamento*

Mão de obra: ${moeda(totalMO)}
Materiais e peças: ${moeda(totalMA)}

💰 *Total: ${moeda(total)}*

${observacoes ? `📝 Observações: ${observacoes}\n\n` : ""}Podemos seguir com o serviço? É só responder por aqui para confirmar ou tirar suas dúvidas. 💬

Obrigado pela confiança! Será um prazer cuidar do seu veículo elétrico. 🤝

⚡ *${oficina.plano === "original" ? "E-Diagnóstico" : oficina.oficina}*
Tecnologia e precisão para cuidar do seu veículo elétrico.`;

    const urlWhatsApp = criarLinkWhatsApp(
      telefone,
      mensagem,
      navigator.userAgent,
    );

    window.open(urlWhatsApp, "_blank", "noopener,noreferrer");
  }

  return (
    <section className="orcamento-mecanico" aria-labelledby="titulo-orcamento">
      <header className="orcamento-cabecalho">
        <h1 id="titulo-orcamento">Orçamento</h1>
        <p className="orcamento-descricao">
          Selecione os serviços e prepare uma proposta para o cliente.
        </p>
      </header>

      <p className="orcamento-rascunho" role="status">
        {statusRascunho === "salvo"
          ? "Rascunho salvo neste dispositivo"
          : statusRascunho === "novo"
            ? "O rascunho será salvo neste dispositivo quando você editar."
            : "Salvamento local indisponível. Mantenha esta tela aberta para preservar o orçamento."}
      </p>
      {catalogoCarregado &&
        !carregando &&
        !erro &&
        selecionados.some(
          (id) => !servicos.some((item) => String(item.id) === id),
        ) && (
          <p className="orcamento-erro" role="status">
            Há serviços do rascunho que não estão mais no catálogo. Eles foram
            preservados no rascunho, mas não entram no total nem na proposta.
            Revise antes de enviar.
          </p>
        )}
      {catalogoCarregado &&
        !carregando &&
        !erro &&
        clienteId &&
        !clienteSelecionado && (
          <p className="orcamento-erro" role="status">
            O cliente do rascunho não está disponível. Selecione outro cliente
            antes de enviar.
          </p>
        )}
      {erro && (
        <div className="orcamento-estado-erro">
          <p role="alert">{erro}</p>
          <button
            type="button"
            onClick={() => setTentativa((atual) => atual + 1)}
          >
            Tentar carregar catálogo e clientes novamente
          </button>
        </div>
      )}
      {carregando && <p role="status">Carregando catálogo e clientes...</p>}

      <div className="orcamento-layout">
        <aside className="orcamento-resumo">
          <div className="orcamento-titulo-painel">
            <div>
              {oficina.plano !== "original" && <>
                {oficina.logo && <img src={oficina.logo} width="64" alt="" />}
                <strong>{oficina.oficina}</strong>
                <p>{[oficina.cnpj,oficina.telefone,...linhasEndereco(oficina.endereco)].filter(Boolean).join(" · ")}</p>
              </>}
              <h3>Resumo do orçamento</h3>
              <p>Confira os valores e os itens selecionados.</p>
            </div>
          </div>

          <div className="orcamento-indicadores">
            <div>
              <span>
                <ListChecks size={17} /> Serviços
              </span>
              <strong>{itensSelecionados.length}</strong>
            </div>
            <div>
              <span>
                <Wrench size={17} /> Mão de obra
              </span>
              <strong>{moeda(totalMO)}</strong>
            </div>
            <div>
              <span>
                <Database size={17} /> Materiais
              </span>
              <strong>{moeda(totalMA)}</strong>
            </div>
          </div>

          <div className="orcamento-total">
            <span>
              <Calculator size={19} /> Total do orçamento
            </span>
            <strong>{moeda(total)}</strong>
          </div>

          <div className="orcamento-identificacao">
            <label>
              <UserRound size={17} />
              Cliente
              <select
                value={clienteId}
                onChange={(e) => selecionarCliente(e.target.value)}
              >
                <option value="">Selecione um cliente</option>
                {clienteId && !clienteSelecionado && (
                  <option value={clienteId}>
                    Cliente do rascunho indisponível
                  </option>
                )}
                {clientes.map((cliente) => (
                  <option key={cliente.id} value={cliente.id}>
                    {cliente.nome}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Veículo
              <input
                value={veiculo}
                onChange={(e) => setVeiculo(e.target.value)}
                placeholder="Marca e modelo"
              />
            </label>

            <details className="orcamento-opcionais">
              <summary>Observações (opcional)</summary>
              <label>
                <FileText size={17} /> Observações
                <textarea
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                  placeholder="Prazo, condições ou detalhes..."
                  rows={3}
                />
              </label>
            </details>
          </div>

          <div className="orcamento-itens-cabecalho">
            <strong>Serviços selecionados</strong>
            <button
              type="button"
              onClick={() => {
                setDesfazerSelecao([...selecionados]);
                setSelecionados([]);
              }}
              disabled={!selecionados.length}
            >
              <Trash2 size={15} /> Limpar
            </button>
          </div>

          {desfazerSelecao && (
            <p className="orcamento-desfazer" role="status">
              Seleção de serviços limpa.{" "}
              <button
                type="button"
                onClick={() => {
                  setSelecionados(desfazerSelecao);
                  setDesfazerSelecao(null);
                }}
              >
                Desfazer
              </button>
            </p>
          )}
          {itensSelecionados.length ? (
            <details className="orcamento-detalhes-selecao">
              <summary>
                Ver serviços selecionados ({itensSelecionados.length})
              </summary>
              <div className="orcamento-itens-selecionados">
                {itensSelecionados.map((servico) => (
                  <div className="orcamento-item-resumo" key={servico.id}>
                    <div>
                      <strong>{servico.nome}</strong>
                      <small>
                        {moeda(
                          calcularValores(servico).maoDeObra +
                            calcularValores(servico).materiais,
                        )}
                      </small>
                    </div>
                    <button
                      type="button"
                      className="orcamento-remover-item"
                      onClick={() => alternarServico(servico.id)}
                      aria-label={`Remover ${servico.nome}`}
                    >
                      <X size={17} />
                    </button>
                  </div>
                ))}
              </div>
            </details>
          ) : (
            <div className="orcamento-resumo-vazio">
              Selecione serviços na lista de serviços cadastrados.
            </div>
          )}
        </aside>
        <div className="orcamento-painel-servicos">
          <div className="orcamento-titulo-painel">
            <div>
              <h3>Serviços cadastrados</h3>
              <p>Marque os serviços que deseja incluir.</p>
            </div>
            <span className="orcamento-contador">
              {servicos.length} serviços
            </span>
          </div>

          <div className="orcamento-filtros">
            <label className="orcamento-busca">
              <Search className="icone-busca-orcamento" aria-hidden="true" />
              <input
                type="search"
                aria-label="Buscar serviço"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar serviço..."
              />
            </label>

            <label className="orcamento-filtro-veiculo">
              <span>Tipo de veículo</span>
              <select
                value={filtroVeiculo}
                onChange={(e) => setFiltroVeiculo(e.target.value)}
              >
                <option value="Todos">Todos</option>
                {tiposVeiculo.map((tipo) => (
                  <option key={tipo} value={tipo}>
                    {tipo}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {servicosFiltrados.length ? (
            <div className="orcamento-lista-servicos">
              {servicosFiltrados.map((servico) => {
                const valores = calcularValores(servico);
                const marcado = selecionados.includes(String(servico.id));

                return (
                  <label
                    className={`orcamento-servico ${marcado ? "selecionado" : ""}`}
                    key={servico.id}
                  >
                    <input
                      type="checkbox"
                      checked={marcado}
                      onChange={() => alternarServico(servico.id)}
                    />

                    <span
                      className="orcamento-servico-icone"
                      aria-hidden="true"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M14.7 6.3a5 5 0 0 0-6.4 6.4L3 18l3 3 5.3-5.3a5 5 0 0 0 6.4-6.4l-3 3-3-3z" />
                      </svg>
                    </span>

                    <span className="orcamento-servico-detalhes">
                      <strong>{servico.nome}</strong>
                      <small>{servico.categoria || "Serviço geral"}</small>
                    </span>

                    <span className="orcamento-servico-valor">
                      <small>MO</small>
                      <strong>{moeda(valores.maoDeObra)}</strong>
                    </span>

                    <span className="orcamento-servico-valor">
                      <small>MA</small>
                      <strong>{moeda(valores.materiais)}</strong>
                    </span>

                    <span className="orcamento-servico-preco">
                      {moeda(valores.maoDeObra + valores.materiais)}
                    </span>
                  </label>
                );
              })}
            </div>
          ) : (
            <div className="orcamento-sem-servicos">
              <p>
                {servicos.length
                  ? "Nenhum serviço corresponde à sua busca."
                  : carregando
                    ? "Carregando serviços…"
                    : erro
                      ? "Não foi possível carregar o catálogo."
                      : "Nenhum serviço cadastrado."}
              </p>
              {!servicos.length && !carregando && !erro && (
                <button type="button" onClick={onPrecificar}>
                  Ir para Precificar
                </button>
              )}
            </div>
          )}
        </div>
        <div className="orcamento-envio">
          {" "}
          <div className="orcamento-acoes">
            <button
              type="button"
              className="botao-whatsapp-orcamento"
              onClick={enviarWhatsApp}
              disabled={
                !itensSelecionados.length ||
                carregando ||
                Boolean(erro) ||
                !clienteSelecionado?.telefone
              }
              aria-describedby="orcamento-dica-envio"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 32 32"
                width="22"
                height="22"
                aria-hidden="true"
                focusable="false"
              >
                <path
                  fill="currentColor"
                  d="M16 2.7a13.1 13.1 0 0 0-11.2 20L3 29.3l6.8-1.8A13.1 13.1 0 1 0 16 2.7Zm0 23.8a10.7 10.7 0 0 1-5.4-1.5l-.4-.2-4 1.1 1.1-3.9-.3-.4A10.7 10.7 0 1 1 16 26.5Zm5.9-8c-.3-.2-1.8-.9-2.1-1s-.5-.2-.7.2-.8 1-1 1.2-.3.2-.6.1a8.8 8.8 0 0 1-2.6-1.6 9.8 9.8 0 0 1-1.8-2.2c-.2-.3 0-.5.2-.7l.5-.6c.2-.2.2-.4.3-.6s0-.4 0-.6-.7-1.7-1-2.3-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4s-1.2 1.2-1.2 2.9 1.2 3.3 1.4 3.5 2.4 3.8 5.9 5.2c.8.3 1.4.5 2 .6.8.2 1.5.2 2 .1.6-.1 1.9-.8 2.1-1.5s.3-1.3.2-1.5-.3-.2-.6-.4Z"
                />
              </svg>
              Enviar orçamento por WhatsApp
            </button>

            <button
              type="button"
              className="botao-imprimir-orcamento"
              onClick={() => window.print()}
              disabled={
                !itensSelecionados.length || carregando || Boolean(erro)
              }
            >
              <FileText size={19} /> Imprimir / salvar PDF
            </button>

            <small>{itensSelecionados.length} serviço(s) selecionado(s)</small>
          </div>
          <p id="orcamento-dica-envio" className="orcamento-aviso-envio">
            {!itensSelecionados.length
              ? "Selecione serviços para liberar a impressão e o envio."
              : !clienteSelecionado
                ? "Selecione um cliente com telefone para enviar por WhatsApp. A impressão já está disponível."
                : !clienteSelecionado.telefone
                  ? "Este cliente não possui telefone cadastrado. Você pode imprimir ou salvar a proposta em PDF."
                  : "A mensagem será aberta no WhatsApp para você conferir antes de enviar."}
          </p>
          {erroEnvio && <p role="alert">{erroEnvio}</p>}
          <p className="orcamento-aviso-envio">
            Confira os dados e os valores antes de enviar ou imprimir a
            proposta.
          </p>
        </div>
      </div>
    </section>
  );
}

function Orcamento(props) {
  return (
    <OrcamentoFormulario key={props.chaveRascunho || "sem-chave"} {...props} />
  );
}

export default Orcamento;
