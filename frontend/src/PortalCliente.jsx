import { LocalizacaoOficina } from "./EnderecoOficina";
import {
  contatosDaTabela,
  mensagemPedido,
  chaveServico,
  totalPedido,
} from "./mensagemServico";
import { useEffect, useRef, useState } from "react";
import CampoSenha from "./CampoSenha";
import TabelaCliente from "./TabelaCliente";
import IconeWhatsApp from "./IconeWhatsApp";
import "./PortalCliente.css";

function SenhaInicial({ sair }) {
  const [senha, editar] = useState("");
  const [confirmacao, confirmar] = useState("");
  const [erro, avisar] = useState("");
  const [ocupado, aguardar] = useState(false);
  const [salva, salvar] = useState(false);
  async function enviar(e) {
    e.preventDefault();
    if (senha !== confirmacao) return avisar("As senhas precisam ser iguais.");
    aguardar(true);
    try {
      const resposta = await fetch("/api/portal/senha", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ senha }),
      });
      if (resposta.status === 400) return avisar((await resposta.json()).erro);
      if (!resposta.ok) throw Error();
      salvar(true);
    } catch {
      avisar("Confira a conexão e use uma senha de pelo menos 8 caracteres.");
    } finally {
      aguardar(false);
    }
  }
  return (
    <main className="entrada">
      <h1>{salva ? "Senha salva" : "Crie sua senha"}</h1>
      {salva ? (
        <p>Entre novamente com o mesmo usuário e sua nova senha.</p>
      ) : (
        <form onSubmit={enviar}>
          <label>
            Nova senha (mínimo de 8 caracteres)
            <CampoSenha
              id="nova"
              autoComplete="new-password"
              value={senha}
              onChange={(e) => editar(e.target.value)}
              required
              minLength={8}
            />
          </label>
          <label>
            Confirme a senha
            <CampoSenha
              id="confirme"
              autoComplete="new-password"
              value={confirmacao}
              onChange={(e) => confirmar(e.target.value)}
              required
              minLength={8}
            />
          </label>
          {erro && <p role="alert">{erro}</p>}
          <button className="principal-acesso" disabled={ocupado}>
            Salvar senha
          </button>
        </form>
      )}
      <button onClick={sair}>Voltar ao login</button>
    </main>
  );
}

function ContatoServico({ servico, cliente, destaque = false, pedido }) {
  const [mensagem, avisar] = useState("");
  const [ocupado, aguardar] = useState(false);
  async function abrir() {
    aguardar(true);
    avisar("");
    try {
      if (!servico) {
        window.location.assign(
          "https://wa.me/" +
            cliente.whatsapp +
            "?text=" +
            encodeURIComponent(
              pedido ||
                "Olá! Sou " +
                  cliente.nome +
                  ". Quero tirar uma dúvida com o mecânico.",
            ),
        );
        return;
      }
      const resposta = await fetch(
        "/api/portal/servicos/" + servico.id + "/contato",
        { cache: "no-store" },
      );
      if (!resposta.ok) throw Error();
      const { direto: autorizado, oficina, nome } = await resposta.json();
      const direto = servico.direto && autorizado;
      const numero = direto || oficina;
      if (!numero)
        return avisar("Nenhum WhatsApp disponível para este serviço.");
      if (
        !direto &&
        servico.direto &&
        !window.confirm(
          "O contato direto está indisponível. Abrir o WhatsApp da oficina?",
        )
      )
        return;
      const saudacao = direto ? "Olá, " + nome + "!" : "Olá!";
      const veiculo = servico.veiculo ? " (" + servico.veiculo + ")" : "";
      const texto =
        pedido ||
        saudacao +
          " Sou " +
          cliente.nome +
          veiculo +
          ". Tenho uma dúvida sobre o serviço: " +
          servico.descricao +
          ".";
      window.location.assign(
        "https://wa.me/" + numero + "?text=" + encodeURIComponent(texto),
      );
    } catch {
      avisar("Não foi possível confirmar o contato. Tente novamente.");
    } finally {
      aguardar(false);
    }
  }
  return (
    <div className="contato-servico">
      {!destaque && !pedido && servico?.mecanico && (
        <small>Mecânico · {servico.mecanico}</small>
      )}
      <button
        type="button"
        disabled={ocupado || (!servico?.direto && !cliente.whatsapp)}
        onClick={abrir}
      >
        <IconeWhatsApp />
        {ocupado
          ? "Consultando…"
          : servico?.direto
            ? "Falar com " + (servico.mecanico || "o mecânico")
            : cliente.whatsapp
              ? "Falar com a oficina"
              : "Falar com o mecânico"}
      </button>
      {destaque && !servico?.direto && !cliente.whatsapp && (
        <small>
          Contato indisponível. Peça à oficina para habilitar o WhatsApp.
        </small>
      )}
      {mensagem && <p role="status">{mensagem}</p>}
    </div>
  );
}

function PedidoServico({
  itens,
  perguntar,
  continuar,
  limpar,
  cliente,
  historico,
  fechar,
}) {
  const modal = useRef(null);
  const contatos = contatosDaTabela(historico);
  const texto = mensagemPedido(cliente, itens);
  useEffect(() => {
    modal.current.showModal();
  }, []);
  return (
    <dialog
      className="pedido-servico"
      ref={modal}
      onClose={fechar}
      aria-labelledby="titulo-pedido-servico"
    >
      {perguntar ? (
        <>
          <h2 id="titulo-pedido-servico">Quer acrescentar mais serviços?</h2>
          <p>Você adicionou {itens.at(-1).nome} ao pedido.</p>
          <strong>
            {itens.length === 1 ? "1 item" : itens.length + " itens"} · Total
            estimado {totalPedido(itens)}
          </strong>
          <button
            type="button"
            className="cancelar-pedido adicionar-itens"
            onClick={() => modal.current.close()}
          >
            Adicionar mais serviços
          </button>
          <button type="button" className="cancelar-pedido" onClick={continuar}>
            Conferir mensagem do WhatsApp
          </button>
        </>
      ) : (
        <>
          <h2 id="titulo-pedido-servico">Mensagem pelo WhatsApp</h2>
          <p>{texto}</p>
          {contatos.length > 0 ? (
            <>
              {contatos.length > 1 && <strong>Escolha o mecânico</strong>}
              {contatos.map((s) => (
                <div key={s.id}>
                  <ContatoServico
                    servico={s}
                    cliente={cliente}
                    pedido={texto}
                  />
                  {contatos.length > 1 && (
                    <small>
                      Último serviço com este mecânico · {s.descricao}
                    </small>
                  )}
                </div>
              ))}
            </>
          ) : cliente.whatsapp ? (
            <>
              <small>
                O contato direto está indisponível. Você pode falar com a
                oficina.
              </small>
              <ContatoServico
                servico={historico[0]}
                cliente={cliente}
                pedido={texto}
              />
            </>
          ) : (
            <small>
              Peça à oficina para habilitar o contato pelo WhatsApp.
            </small>
          )}
          <button
            className="cancelar-pedido"
            type="button"
            onClick={() => modal.current.close()}
          >
            Voltar à tabela
          </button>
          <button type="button" className="cancelar-pedido" onClick={limpar}>
            Limpar seleção
          </button>
        </>
      )}
    </dialog>
  );
}

export default function PortalCliente({ usuario, sair, abrirGuia }) {
  const [dados, mostrar] = useState(null);
  const [pedido, definirPedido] = useState([]);
  const [etapa, abrir] = useState(null);
  function alternar(item, marcado) {
    if (marcado) {
      definirPedido(
        pedido.filter((i) => chaveServico(i) !== chaveServico(item)),
      );
    } else {
      definirPedido([...pedido, item]);
      abrir("adicionar");
    }
  }
  const [falha, falhar] = useState(false);
  const troca = usuario.deve_trocar_credenciais;
  useEffect(() => {
    if (troca) return;
    const controle = new AbortController();
    fetch("/api/portal", { signal: controle.signal })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then(mostrar)
      .catch(() => {
        if (!controle.signal.aborted) falhar(true);
      });
    return () => controle.abort();
  }, [troca]);
  if (troca) return <SenhaInicial sair={sair} />;
  if (!dados)
    return (
      <main className="entrada">
        {falha ? (
          <>
            <p>Não foi possível carregar os serviços.</p>
            <button onClick={() => location.reload()}>Tentar novamente</button>
          </>
        ) : (
          <p>Consultando serviços…</p>
        )}
        <button onClick={sair}>Sair da conta</button>
      </main>
    );
  const { cliente, historico, itens } = dados;
  const principal = historico.find((s) => s.direto) ?? historico[0];
  function destino(pedido) {
    const veiculo = cliente.veiculo ? " (" + cliente.veiculo + ")" : "";
    return (
      "https://wa.me/" +
      cliente.whatsapp +
      "?text=" +
      encodeURIComponent("Olá! Sou " + cliente.nome + veiculo + ". " + pedido)
    );
  }
  return (
    <main className="pagina">
      <section className="principal portal-cliente">
        <header className="portal-topo">
          <div>
            <strong className="etiqueta">Perfil: Cliente</strong>
            <p>{usuario.oficina}</p>
          </div>
          <button type="button" onClick={abrirGuia}>Guia do cliente</button>
          <button type="button" onClick={sair}>
            Sair da conta
          </button>
        </header>
        <h1>Tabela de serviços</h1>
        <p className="portal-veiculo">
          {cliente.nome}
          {cliente.veiculo && " · " + cliente.veiculo}
        </p>
        <div className="portal-contatos">
          <ContatoServico cliente={cliente} servico={principal} destaque />
          {cliente.whatsapp && (
            <a href={destino("Gostaria de solicitar um orçamento.")}>
              Solicitar orçamento
            </a>
          )}
        </div>
        <LocalizacaoOficina valor={cliente.endereco} />
        <details className="portal-historico">
          <summary>Meus serviços</summary>
          {historico.map((s) => (
            <article key={s.id}>
              <strong>{s.descricao}</strong>
              <time dateTime={s.criado_em}>
                {new Date(s.criado_em).toLocaleDateString("pt-BR")}
              </time>
              {s.veiculo && <small>{s.veiculo}</small>}
              <ContatoServico cliente={cliente} servico={s} />
            </article>
          ))}
          {!historico.length && <p>Nenhum serviço registrado.</p>}
        </details>
        <div className="painel-tabela-precos">
          <TabelaCliente
            oficina={usuario.oficina}
            itens={itens}
            escolher={{ itens: pedido, alternar }}
          />
          {pedido.length > 0 && !etapa && (
            <button
              type="button"
              className="ver-pedido"
              onClick={() => abrir("conferir")}
            >
              Ver pedido ({pedido.length}) · {totalPedido(pedido)}
            </button>
          )}
          {etapa && (
            <PedidoServico
              key={etapa}
              itens={pedido}
              perguntar={etapa === "adicionar"}
              continuar={() => abrir("conferir")}
              limpar={() => {
                definirPedido([]);
                abrir(null);
              }}
              cliente={cliente}
              historico={historico}
              fechar={() => abrir(null)}
            />
          )}
        </div>
        <button className="portal-atualizar" onClick={() => location.reload()}>
          Atualizar dados
        </button>
      </section>
    </main>
  );
}
