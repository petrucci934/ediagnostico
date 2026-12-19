import { useRef } from "react";
import { ArrowLeft, ChevronRight, Zap } from "lucide-react";
import "./Rodape.css";

const versao = "1.4";

export default function Rodape() {
  const sobre = useRef(null);
  return (
    <footer className="rodape rodape-app">
      <button
        type="button"
        className="abrir-sobre"
        aria-haspopup="dialog"
        onClick={() => sobre.current.showModal()}
      >
        <Zap size={18} fill="currentColor" aria-hidden="true" />
        Sobre o E-Diagnóstico
        <ChevronRight size={17} aria-hidden="true" />
      </button>
      <p>
        Desenvolvido por <strong>Petrucci Lucena de Carvalho</strong>
      </p>
      <dialog className="sobre-app" ref={sobre} aria-labelledby="titulo-sobre">
        <div className="sobre-conteudo">
          <button
            type="button"
            className="voltar-sobre"
            onClick={() => sobre.current.close()}
          >
            <ArrowLeft size={20} aria-hidden="true" /> Voltar
          </button>
          <h2 id="titulo-sobre">Sobre o E-Diagnóstico</h2>
          <div className="sobre-ficha">
            <div className="sobre-marca">
              <Zap size={30} fill="currentColor" aria-hidden="true" />
              <div>
                <strong>E-Diagnóstico</strong>
                <span>Versão {versao}</span>
              </div>
            </div>
            <p>
              Consulte códigos de erro e siga os procedimentos de diagnóstico
              para bicicletas, motos e scooters elétricas.
            </p>
            <p>
              Organize os serviços da oficina, prepare orçamentos e acompanhe o
              histórico de cada cliente.
            </p>
            <p>
              <span>Desenvolvido por</span>
              <strong>Petrucci Lucena de Carvalho</strong>
            </p>
            <p className="sobre-direitos">
              © 2026 E-Diagnóstico
              <br />
              Todos os direitos reservados.
            </p>
          </div>
        </div>
      </dialog>
    </footer>
  );
}
