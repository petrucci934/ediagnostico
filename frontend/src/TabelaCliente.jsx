import ContatoTabela from "./ContatoTabela";
import { ehReferencia } from "./referenciasOficina.js";
import TabelaPrecosNeon from "./TabelaPrecosNeon";

export default function TabelaCliente({
  usuario,
  oficina,
  itens,
  carregando,
  erro,
  tentarNovamente,
  escolher,
}) {
  const servicos = itens.filter(
    (item) => item.tipo === "servico" && !ehReferencia(item),
  );
  return (
    <>
      <section className="precos-cliente" aria-label="Serviços da oficina">
        <h2>Serviços da oficina</h2>
        <small>
          {usuario?.oficina_id
            ? usuario.oficina + " · Oficina #" + usuario.oficina_id
            : oficina}
        </small>
        {escolher && (
          <p>
            Marque os serviços e revisões para enviar uma única mensagem pelo WhatsApp.
          </p>
        )}
        {carregando ? (
          <p role="status">Carregando serviços…</p>
        ) : erro ? (
          <div role="alert">
            <p>{erro}</p>
            <button type="button" onClick={tentarNovamente}>
              Tentar novamente
            </button>
          </div>
        ) : servicos.length > 0 ? (
          <dl>
            {servicos.map((item) => (
              <div key={item.id}>
                <dt>
                  <ContatoTabela item={item} escolher={escolher} />
                  {item.categoria && <small>{item.categoria}</small>}
                </dt>
                <dd>
                  {Number(item.preco).toLocaleString("pt-BR", {
                    style: "currency",
                    currency: "BRL",
                  })}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
        {!carregando && !erro && (
          <nav className="atalhos-precos" aria-label="Consultar preços">
            <a href="#servicos-individuais">Serviços individuais</a>
            <a href="#plano-revisoes">Plano de revisões</a>
          </nav>
        )}
      </section>
      {!carregando && !erro && (
        <TabelaPrecosNeon usuario={usuario} itens={itens} escolher={escolher} />
      )}
      <section className="beneficios-moto">
        <header className="beneficios-cabecalho">
          <span className="etiqueta">MANUTENÇÃO PREVENTIVA</span>
          <h2>Por que revisar sua moto elétrica?</h2>
          <p>A manutenção periódica protege você, sua moto e sua garantia.</p>
        </header>

        <div className="beneficios-grid">
          <article className="beneficio-card">
            <span className="beneficio-icone" aria-hidden="true">
              🛡️
            </span>
            <h3>Protege sua garantia</h3>
            <p>
              A manutenção periódica conforme as orientações do fabricante ajuda
              a preservar a garantia do veículo.
            </p>
          </article>

          <article className="beneficio-card">
            <span className="beneficio-icone" aria-hidden="true">
              🔋
            </span>
            <h3>Prolonga a vida da bateria</h3>
            <p>
              Verificações regulares ajudam a identificar problemas que podem
              comprometer a bateria.
            </p>
          </article>

          <article className="beneficio-card">
            <span className="beneficio-icone" aria-hidden="true">
              🚦
            </span>
            <h3>Garante sua segurança</h3>
            <p>
              Mantenha freios, pneus, luzes e suspensão em boas condições para
              uma pilotagem mais segura.
            </p>
          </article>

          <article className="beneficio-card">
            <span className="beneficio-icone" aria-hidden="true">
              💰
            </span>
            <h3>Evita gastos maiores</h3>
            <p>
              Pequenos ajustes preventivos podem evitar falhas e reparos mais
              caros no futuro.
            </p>
          </article>
        </div>
      </section>
    </>
  );
}
