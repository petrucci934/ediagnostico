import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  Info,
  Pause,
  Play,
  Power,
  RotateCcw,
  ZoomIn,
} from "lucide-react";
import {
  exerciciosTestador,
  ledsTestador,
  nomesLeds,
  posicoesLeds,
} from "./testadorVirtual.js";
import "./TestadorVirtual.css";

const arte = "/images/testador/cena-aparelho-original.webp";
const prancha = "/images/testador/conexoes-referencia.png";
const chicotes = [
  ["Fases da controladora", "3 fios"],
  ["Hall da controladora", "5 fios"],
  ["Hall do motor", "5 fios"],
  ["Fases do motor", "3 fios"],
  ["Acelerador / freio", "3 fios"],
];
const regioesChicotes = [
  [35, 550, 220, 160],
  [225, 575, 140, 110],
  [375, 575, 155, 120],
  [510, 560, 200, 150],
  [1290, 420, 250, 140],
];
const abas = [
  ["Sensores Hall", "hallMotor"],
  ["Fases do motor", "fasesMotor"],
  ["Controladora", "fasesControladora"],
  ["Acelerador", "acelerador"],
  ["Freio", "freio"],
];

function Luzes({ leds }) {
  return (
    <g aria-hidden="true">
      {posicoesLeds.map(([cx, cy], i) => (
        <circle
          key={i}
          cx={cx}
          cy={cy}
          r="11.5"
          className="tv-luz-painel"
          data-led={nomesLeds[i]}
          opacity={leds[i] > 0 ? 0.1 + leds[i] * 0.9 : 0}
          style={{ "--brilho": leds[i] }}
        />
      ))}
    </g>
  );
}
function Painel({ leds, ampliado = false }) {
  return (
    <svg
      className="tv-painel-foto"
      viewBox={ampliado ? "610 20 370 540" : "0 0 1040 724"}
      role="img"
      aria-label="Testador completo com LEDs do exercício"
    >
      <image href={arte} width="2172" height="724" />
      <Luzes leds={leds} />
    </svg>
  );
}
function FotoChicote({ indice }) {
  return (
    <svg
      className="tv-chicote-foto"
      viewBox={regioesChicotes[indice].join(" ")}
      aria-hidden="true"
    >
      <image href={arte} width="2172" height="724" />
    </svg>
  );
}

export default function TestadorVirtual() {
  const [teste, setTeste] = useState("acelerador");
  const [ligado, setLigado] = useState(false);
  const [valor, setValor] = useState(0);
  const [cenario, setCenario] = useState("normal");
  const [externa, setExterna] = useState(false);
  const [rodando, setRodando] = useState(false);
  const [pulsoManual, setPulsoManual] = useState(false);
  const [passo, setPasso] = useState(0);
  const [dica, setDica] = useState("");
  const timerManual = useRef(null);
  const config = exerciciosTestador[teste];
  const movimento = rodando || pulsoManual;
  const leds = ledsTestador({
    teste,
    ligado,
    valor,
    cenario,
    externa,
    movimento,
    passo,
  });
  const nomesAcesos = nomesLeds.filter((_, i) => leds[i] > 0);

  useEffect(() => {
    if (!rodando || !ligado || (config.externa && !externa)) return;
    const timer = setInterval(() => {
      setPasso((atual) => (atual + 1) % 6);
      if (config.modo === "rotacao") setValor((atual) => (atual + 20) % 360);
    }, 320);
    return () => clearInterval(timer);
  }, [rodando, ligado, config.externa, config.modo, externa]);
  useEffect(() => () => clearTimeout(timerManual.current), []);

  function reiniciar(proximo = teste) {
    clearTimeout(timerManual.current);
    setTeste(proximo);
    setLigado(false);
    setValor(0);
    setCenario("normal");
    setExterna(false);
    setRodando(false);
    setPulsoManual(false);
    setPasso(0);
    setDica("");
  }
  function alternarTestador() {
    setLigado(!ligado);
    if (ligado) {
      setRodando(false);
      setPulsoManual(false);
      clearTimeout(timerManual.current);
    }
  }
  function mover(novo) {
    setValor(Number(novo));
    if (config.modo === "rotacao") {
      setRodando(false);
      setPulsoManual(true);
      clearTimeout(timerManual.current);
      timerManual.current = setTimeout(() => setPulsoManual(false), 800);
    }
  }
  const podeComandar = ligado && (!config.externa || externa);
  const observacao = !ligado
    ? "Ligue o testador para começar. As conexões deste exercício já estão prontas."
    : config.externa && !externa
      ? "O testador está ligado, mas a controladora simulada está desligada. Por isso, apenas o LED Bateria permanece aceso."
      : cenario === "normal"
        ? config.bom
        : config.ruim;

  return (
    <section
      className="tv-bancada"
      aria-label={`Testador virtual — ${config.titulo}`}
    >
      <nav className="tv-abas" aria-label="Testes do testador">
        {abas.map(([nome, id]) => (
          <button
            key={id}
            type="button"
            aria-current={config.aba === nome ? "page" : undefined}
            onClick={() => {
              if (config.aba !== nome) reiniciar(id);
            }}
          >
            {nome}
          </button>
        ))}
      </nav>
      {config.aba === "Controladora" && (
        <div
          className="tv-subtestes"
          role="group"
          aria-label="Teste da controladora"
        >
          {[
            ["fasesControladora", "Fases da controladora"],
            ["hallControladora", "Hall / alimentação auxiliar"],
          ].map(([id, nome]) => (
            <button
              key={id}
              type="button"
              aria-pressed={teste === id}
              onClick={() => {
                if (teste !== id) reiniciar(id);
              }}
            >
              {nome}
            </button>
          ))}
        </div>
      )}
      <div className="tv-cenario-barra">
        <fieldset>
          <legend>Cenário de teste</legend>
          {[
            ["normal", "Normal"],
            ["falha", config.falha],
          ].map(([id, nome]) => (
            <label
              key={id}
              className={cenario === id ? "tv-cenario-ativo" : ""}
            >
              <input
                type="radio"
                name="tv-cenario"
                checked={cenario === id}
                onChange={() => setCenario(id)}
              />
              {nome}
            </label>
          ))}
        </fieldset>
        <button
          className="tv-reiniciar"
          type="button"
          onClick={() => reiniciar()}
        >
          <RotateCcw size={17} aria-hidden="true" />
          Reiniciar
        </button>
      </div>

      {teste === "acelerador" ? (
        <div
          className="tv-cena"
          aria-label="Acelerador já conectado ao chicote 5"
        >
          <img
            className="tv-cena-foto"
            src={arte}
            alt="Testador completo e acelerador conectado; close de alimentação, terra e sinal"
            width="2172"
            height="724"
          />
          <svg
            className="tv-leds-sobrepostos"
            viewBox="0 0 2172 724"
            aria-hidden="true"
          >
            <Luzes leds={leds} />
          </svg>
          <button
            type="button"
            className="tv-chave"
            aria-label={
              ligado
                ? "Desligar pela chave do testador"
                : "Ligar pela chave do testador"
            }
            aria-pressed={ligado}
            onClick={alternarTestador}
          />
        </div>
      ) : (
        <div
          className="tv-cena tv-cena-outros"
          aria-label={`${config.titulo}: conexões prontas`}
        >
          <div className="tv-painel-visual">
            <Painel leds={leds} />
            <button
              type="button"
              className="tv-chave"
              aria-label={
                ligado
                  ? "Desligar pela chave do testador"
                  : "Ligar pela chave do testador"
              }
              aria-pressed={ligado}
              onClick={alternarTestador}
            />
          </div>
          <figure className="tv-referencia-conexao">
            <svg
              viewBox={config.recorte.join(" ")}
              role="img"
              aria-label={`Conexão de ${config.titulo.toLowerCase()} da prancha fornecida`}
            >
              <image href={prancha} width="1536" height="1024" />
            </svg>
            <figcaption>
              {config.titulo} · chicote {config.chicotes.join(" + ")} · já
              conectado
            </figcaption>
          </figure>
        </div>
      )}

      <div
        className="tv-chicotes"
        aria-label="Identificação dos cinco chicotes"
      >
        {chicotes.map(([nome, quantidade], i) => (
          <button
            key={nome}
            type="button"
            className={
              config.chicotes.includes(i + 1) ? "tv-chicote-ativo" : ""
            }
            aria-pressed={config.chicotes.includes(i + 1)}
            onClick={() =>
              setDica(
                `Chicote ${i + 1}: ${nome.toLowerCase()}, ${quantidade}. ${config.chicotes.includes(i + 1) ? "Já conectado neste exercício." : "Não é usado neste exercício."}`,
              )
            }
          >
            <b>{i + 1}</b>
            <span>
              <strong>{nome}</strong>
              <small>({quantidade})</small>
            </span>
            <FotoChicote indice={i} />
          </button>
        ))}
      </div>
      <details className="tv-ampliar">
        <summary>
          <ZoomIn size={18} aria-hidden="true" />
          Ver painel ampliado
        </summary>
        <Painel leds={leds} ampliado />
      </details>
      <div className="tv-controles">
        <div className="tv-progresso" role="status">
          <Info size={22} aria-hidden="true" />
          <span>
            {dica ||
              (ligado
                ? `${config.titulo}: observe ${config.grupo}.`
                : "Conexões prontas. Ligue o testador.")}
          </span>
        </div>
        <button
          type="button"
          className="tv-ligar"
          aria-pressed={ligado}
          onClick={alternarTestador}
        >
          <Power size={21} aria-hidden="true" />
          {ligado ? "Desligar testador" : "Ligar testador"}
        </button>
        {config.externa && (
          <button
            className="tv-externa"
            type="button"
            disabled={!ligado}
            aria-pressed={externa}
            onClick={() => {
              setExterna((v) => !v);
              setRodando(false);
            }}
          >
            {externa
              ? "Desligar controladora simulada"
              : "Ligar controladora simulada"}
          </button>
        )}
        {config.modo === "freio" ? (
          <button
            type="button"
            className="tv-acao-teste"
            disabled={!ligado}
            aria-pressed={valor > 0}
            onClick={() => setValor(valor > 0 ? 0 : 100)}
          >
            {valor > 0 ? "Soltar manete" : "Acionar manete"}
          </button>
        ) : (
          config.controle && (
            <label className="tv-curso">
              <span>
                {config.controle}
                <output>
                  {valor}
                  {config.unidade}
                </output>
              </span>
              <input
                type="range"
                aria-label={config.controle}
                min="0"
                max={config.max}
                value={valor}
                disabled={!podeComandar}
                aria-valuetext={`${valor}${config.unidade}`}
                onChange={(e) => mover(e.target.value)}
              />
              <span className="tv-extremos">
                <small>
                  {config.modo === "rotacao" ? "Início" : "Repouso"}
                </small>
                <small>
                  {config.max}
                  {config.unidade}
                </small>
              </span>
            </label>
          )
        )}
        {["rotacao", "comando"].includes(config.modo) && (
          <button
            className="tv-acao-teste"
            type="button"
            disabled={
              !podeComandar || (config.modo === "comando" && valor === 0)
            }
            aria-pressed={rodando}
            onClick={() => {
              setRodando((v) => !v);
              setPulsoManual(false);
              clearTimeout(timerManual.current);
            }}
          >
            {rodando ? (
              <Pause size={18} aria-hidden="true" />
            ) : (
              <Play size={18} aria-hidden="true" />
            )}
            {rodando
              ? "Parar"
              : config.modo === "rotacao"
                ? "Girar devagar"
                : "Enviar comando"}
          </button>
        )}
        <p className="tv-estado-led" role="status">
          {ligado ? "Bateria: LED aceso" : "Testador desligado"}
          <small>
            {teste === "acelerador" && ligado
              ? `Acelerador: ${Math.round(leds[13] * 100)}% de brilho`
              : `Indicadores: ${nomesAcesos.join(", ") || "apagados"}`}
          </small>
        </p>
      </div>
      <div className="tv-orientacoes">
        <section>
          <h3>1. Entenda as conexões</h3>
          <p>{config.conexao}</p>
        </section>
        <section>
          <h3>2. Como testar</h3>
          <p>{config.instrucao}</p>
        </section>
        <section>
          <h3>3. O que observar</h3>
          <p>{observacao}</p>
        </section>
      </div>
      <details className="tv-notas">
        <summary>
          Sobre esta simulação
          <ChevronDown size={16} aria-hidden="true" />
        </summary>
        <p>
          Os LEDs e sequências são exemplos didáticos, não medições reais. A
          ordem dos sinais, a pinagem, as cores e a lógica podem variar com o
          aparelho e o veículo. O LED Bateria indica que este testador virtual
          está ligado. A imagem de referência não confirma, por si só, a
          compatibilidade de uma conexão real.
        </p>
        <p>
          Referências conceituais:{" "}
          <a
            href="https://ebikes.ca/documents/HallSensorTestingFinal.pdf"
            target="_blank"
            rel="noreferrer"
          >
            teste de sensores Hall — Grin Technologies
          </a>{" "}
          e{" "}
          <a
            href="https://ebikes.ca/amfile/file/download/file/35/product/541/"
            target="_blank"
            rel="noreferrer"
          >
            tipos de sensores de freio — manual Cycle Analyst
          </a>
          . Não são manuais deste testador.
        </p>
      </details>
      <p className="tv-aviso">
        Simulação educativa · funciona localmente · confirme funções e manual
        antes de conexões reais.
      </p>
    </section>
  );
}
