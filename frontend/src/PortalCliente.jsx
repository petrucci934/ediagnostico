import { useEffect, useState } from "react";
import CampoSenha from "./CampoSenha";
import { ehReferencia, referenciasOficina } from "./referenciasOficina";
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

function Tabela({ titulo, itens }) {
  return (
    <details>
      <summary>{titulo}</summary>
      {itens.map((item) => (
        <article key={item.id ?? item.nome}>
          <strong>
            {item.nome} {item.prazo && "· " + item.prazo}
          </strong>
          <span>
            {Number(item.preco).toLocaleString("pt-BR", {
              style: "currency",
              currency: "BRL",
            })}
          </span>
          <small>{item.descricao || item.categoria}</small>
        </article>
      ))}
    </details>
  );
}

function ContatoServico({ servico, cliente }) {
  const [mensagem, avisar] = useState("");
  const [ocupado, aguardar] = useState(false);
  async function abrir() {
    aguardar(true);
    avisar("");
    try {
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
      {servico.mecanico && <small>Mecânico · {servico.mecanico}</small>}
      {(servico.direto || cliente.whatsapp) && (
        <button disabled={ocupado} onClick={abrir}>
          {ocupado
            ? "Consultando…"
            : servico.direto
              ? "Falar com o mecânico"
              : "Tirar dúvida com a oficina"}
        </button>
      )}
      {mensagem && <p role="status">{mensagem}</p>}
    </div>
  );
}

export default function PortalCliente({ usuario, sair }) {
  const [dados, mostrar] = useState(null);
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
  const { individuais, revisoes } = referenciasOficina(null, itens);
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
    <main className="entrada portal-cliente">
      <strong>{usuario.oficina}</strong>
      <h1>Olá, {cliente.nome}</h1>
      {cliente.veiculo && <p>Meu veículo · {cliente.veiculo}</p>}
      {cliente.whatsapp ? (
        <>
          <a
            className="principal-acesso"
            href={destino("Gostaria de solicitar um orçamento.")}
          >
            Solicitar orçamento
          </a>
          <p>
            O WhatsApp da oficina vai abrir. Você pode editar a mensagem e
            anexar fotos antes de enviar.
          </p>
        </>
      ) : (
        <p>A oficina ainda não informou o WhatsApp para orçamentos.</p>
      )}
      <details open>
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
      <Tabela
        titulo="Tabela de serviços"
        itens={[...itens.filter((item) => !ehReferencia(item)), ...individuais]}
      />
      <Tabela titulo="Plano de revisões" itens={revisoes} />
      <button onClick={() => location.reload()}>Atualizar dados</button>
      <button onClick={sair}>Sair da conta</button>
    </main>
  );
}
