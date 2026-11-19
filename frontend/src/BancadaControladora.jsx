import { useEffect, useId, useRef, useState } from "react";
import { ArrowLeftRight, RotateCcw, MousePointer2, Check } from "lucide-react";
import {
  exerciciosBancada,
  modosBancada,
  medirBancada,
  interpretarLeiturasBancada,
  terminaisBancada,
} from "./bancadaControladora";
import "./BancadaControladora.css";

const iniciais = () => ({
  vermelha: { x: 72, y: 74, terminal: null },
  preta: { x: 50, y: 74, terminal: null },
});

const angulosNaArte = {
  off: -100,
  tensao: -64,
  resistencia: 41,
  capacitancia: 0,
  diodo: 107,
  continuidade: 72,
};

const arteBancada = "/images/bancada/referencia-controladora.png";

function ArteReferencia({
  regiao,
  className = "",
  rotulo,
  imagem = arteBancada,
}) {
  return (
    <svg
      className={className}
      viewBox={regiao.join(" ")}
      preserveAspectRatio="xMidYMid meet"
      role={rotulo ? "img" : undefined}
      aria-label={rotulo}
      aria-hidden={rotulo ? undefined : true}
    >
      <image href={imagem} width="1024" height="1536" />
    </svg>
  );
}

const resumosVisuais = {
  mosfet: {
    modo: "Modo diodo. Teste entre D e S nos dois sentidos.",
    bom: "0,55 V / OL",
    falha: "≈ 0 V nos dois sentidos",
    rotulo: "Em curto",
    rodape: "MOSFET canal N isolado, com G ligado a S.",
  },
  diodo: {
    modo: "Modo diodo. Teste entre A e K nos dois sentidos.",
    bom: "0,50 a 0,80 V / OL",
    falha: "≈ 0 V nos dois sentidos",
    rotulo: "Em curto",
    rodape: "Diodo de silício isolado. OL nos dois sentidos sugere aberto.",
  },
  resistor: {
    modo: "Modo Ω. Meça entre os dois terminais.",
    bom: "95 a 105 Ω",
    falha: "150 Ω / OL",
    rotulo: "Alterado / aberto",
    rodape: "Resistor isolado de 100 Ω ±5%.",
  },
  capacitor: {
    modo: "Modo µF. Confirme 0 V antes de medir.",
    bom: "376 a 564 µF",
    falha: "220 µF",
    rotulo: "Capacitância baixa",
    rodape: "470 µF ±20%, isolado e descarregado. ESR exige outro teste.",
  },
  fusivel: {
    modo: "Modo continuidade. Meça entre os dois terminais.",
    bom: "Bip e ≈ 0 Ω",
    falha: "Sem bip / OL",
    rotulo: "Aberto",
    rodape: "Fusível retirado do circuito e sem alimentação.",
  },
};

function FusivelRealista({ className, x, y, width, height }) {
  const id = useId();
  return (
    <svg
      className={className}
      x={x}
      y={y}
      width={width}
      height={height}
      viewBox="0 115 2172 500"
      role="img"
      aria-label="Fusível de vidro realista, com tampas metálicas e filamento visível"
    >
      <defs>
        <clipPath id={`${id}-fusivel`}>
          <path d="M95 135 H440 Q485 135 510 166 H1660 Q1685 135 1730 135 H2075 Q2155 135 2158 390 Q2160 595 2090 595 H1710 Q1685 595 1665 580 H500 Q480 595 440 595 H80 Q13 595 13 390 Q13 135 95 135Z" />
        </clipPath>
      </defs>
      <image
        href="/images/bancada/fusivel-realista.png"
        width="2172"
        height="724"
        clipPath={`url(#${id}-fusivel)`}
      />
    </svg>
  );
}

function ArtePlacaLimpa() {
  return (
    <>
      <image
        href="/images/bancada/placa-sem-destaque.png"
        width="2172"
        height="724"
      />
      {/* Fusível ilustrativo: a foto de origem não oferece um fusível identificável. */}
      <FusivelRealista x="1650" y="470" width="122" height="55" />
    </>
  );
}

function PlacaControladora({ componente, onEscolher }) {
  // Coordenadas da arte limpa: cada destaque é uma camada interativa independente.
  const pontos = {
    mosfet: [60, 15, 8, 34],
    capacitor: [37, 34, 14, 30],
    resistor: [53, 50, 9, 25],
    diodo: [64, 50, 10, 27],
    fusivel: [76, 65, 6, 9],
  };
  const [x, y, w, h] = pontos[componente];
  return (
    <figure className="bc-placa">
      <div className="bc-placa-imagem">
        <svg
          viewBox="0 0 2172 724"
          role="img"
          aria-label="Placa ilustrativa de controladora sem destaques fixos"
        >
          <ArtePlacaLimpa />
        </svg>
        {Object.entries(pontos).map(([key, [x, y, w, h]]) => (
          <button
            key={key}
            type="button"
            className={`bc-placa-ponto ${componente === key ? "bc-placa-ponto-ativo" : ""}`}
            style={{
              left: `${x}%`,
              top: `${y}%`,
              width: `${w}%`,
              height: `${h}%`,
            }}
            aria-label={`Escolher ${exerciciosBancada[key].nome} na placa`}
            aria-pressed={componente === key}
            onClick={() => onEscolher(key)}
          />
        ))}
        <svg
          className="bc-zoom"
          viewBox={`${x * 21.72 - 20} ${y * 7.24 - 20} ${w * 21.72 + 40} ${h * 7.24 + 40}`}
          role="img"
          aria-label={`Detalhe de ${exerciciosBancada[componente].nome} selecionado`}
        >
          <ArtePlacaLimpa />
        </svg>
      </div>
      <figcaption className="bc-placa-legenda">
        Em destaque: <strong>{exerciciosBancada[componente].nome}</strong> ·
        Posições ilustrativas. Teste com o componente isolado.
      </figcaption>
    </figure>
  );
}

// Recortes da mesma imagem da placa, com máscara para retirar o fundo do PCB.
// A proporção do corpo é preservada; os terminais continuam nas posições do teste.
function ComponenteAxialRealista({ componente }) {
  const id = useId();
  const resistor = componente === "resistor";
  const fusivel = componente === "fusivel";
  const [x, y, w, h] = resistor ? [1163, 369, 117, 42] : [1432, 380, 115, 47];
  return (
    <>
      <svg
        className="bc-componente-svg bc-axial-terminais"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`${id}-metal`} x1="0" x2="1">
            <stop stopColor="#71818b" />
            <stop offset=".45" stopColor="#f4f9fc" />
            <stop offset=".7" stopColor="#b8c9d4" />
            <stop offset="1" stopColor="#72838e" />
          </linearGradient>
        </defs>
        <path
          d="M16 29 H11 Q8 29 8 33 V48 Q8 53 14 53 H27 Q32 53 32 58 M84 29 H89 Q92 29 92 33 V48 Q92 53 86 53 H73 Q68 53 68 58"
          fill="none"
          stroke="#435d6c"
          strokeWidth="2.2"
        />
        <path
          d="M16 29 H11 Q8 29 8 33 V48 Q8 53 14 53 H27 Q32 53 32 58 M84 29 H89 Q92 29 92 33 V48 Q92 53 86 53 H73 Q68 53 68 58"
          fill="none"
          stroke={`url(#${id}-metal)`}
          strokeWidth="1.4"
        />
      </svg>
      {fusivel ? (
        <FusivelRealista className="bc-axial-corpo bc-axial-fusivel" />
      ) : (
        <svg
          className={`bc-axial-corpo bc-axial-${componente}`}
          viewBox={`${x} ${y} ${w} ${h}`}
          role="img"
          aria-label={
            resistor
              ? "Resistor azul com faixas, recortado da placa"
              : "Diodo axial preto com faixa prateada do cátodo à direita, recortado da placa"
          }
        >
          <defs>
            <clipPath id={`${id}-corpo`}>
              <rect
                x={x + 1}
                y={y + 1}
                width={w - 2}
                height={h - 2}
                rx={resistor ? 17 : 9}
              />
            </clipPath>
          </defs>
          <image
            href="/images/bancada/placa-sem-destaque.png"
            width="2172"
            height="724"
            clipPath={`url(#${id}-corpo)`}
          />
        </svg>
      )}
      <p className="bc-axial-legenda">
        {fusivel
          ? "Fusível de vidro · componente isolado"
          : resistor
            ? "100 Ω ±5% · exemplo simulado"
            : "Faixa prateada = cátodo (K)"}
      </p>
    </>
  );
}

function DesenhoComponente({ componente, gateLigado }) {
  if (componente === "capacitor")
    return (
      <>
        <img
          className="bc-capacitor-real"
          src="/images/bancada/capacitor-realista.png"
          alt="Capacitor eletrolítico realista de 470 µF, com faixa negativa à direita"
        />
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="bc-componente-svg"
          aria-hidden="true"
        >
          <path
            d="M41 54 V55 Q41 57 36 57 L32 58 M59 54 V55 Q59 57 64 57 L68 58"
            fill="none"
            stroke="#c1d1db"
            strokeWidth="1.2"
          />
        </svg>
      </>
    );
  if (["resistor", "diodo", "fusivel"].includes(componente))
    return <ComponenteAxialRealista componente={componente} />;
  return (
    <svg
      viewBox="0 0 400 320"
      preserveAspectRatio="none"
      className="bc-componente-svg"
      aria-hidden="true"
    >
      {componente === "mosfet" ? (
        <>
          <svg
            x="56"
            y="0"
            width="288"
            height="186"
            viewBox="648 603 147 252"
            preserveAspectRatio="none"
          >
            <image href={arteBancada} width="1024" height="1536" />
          </svg>
          {gateLigado && (
            <path
              className="bc-ligacao-gs"
              d="M 112 186 V 236 H 288 V 186"
              fill="none"
              stroke="#b7ef60"
              strokeWidth="2"
              strokeDasharray="4 4"
            />
          )}
        </>
      ) : null}
    </svg>
  );
}

export default function BancadaControladora() {
  const id = useId();
  const [componente, setComponente] = useState("mosfet");
  const [estado, setEstado] = useState("bom");
  const [modo, setModo] = useState("diodo");
  const [pontas, setPontas] = useState(iniciais);
  const [ativa, setAtiva] = useState("vermelha");
  const [gateLigado, setGateLigado] = useState(true);
  const [descarregado, setDescarregado] = useState(false);
  const [tensaoConferida, setTensaoConferida] = useState(false);
  const [registros, setRegistros] = useState([]);
  const [geometria, setGeometria] = useState(null);
  const bancadaRef = useRef(null),
    areaRef = useRef(null),
    metroRef = useRef(null),
    pretaPortRef = useRef(null),
    vermelhaPortRef = useRef(null),
    dragRef = useRef(null);
  const e = exerciciosBancada[componente];
  const terminais = terminaisBancada(componente);
  const leitura = medirBancada({
    componente,
    estado,
    modo,
    vermelha: pontas.vermelha.terminal,
    preta: pontas.preta.terminal,
    gateLigado,
    descarregado,
    tensaoConferida,
  });
  const modos = modosBancada.find((m) => m.id === modo);
  const comparar = e.modo === "diodo";
  const parecer = interpretarLeiturasBancada(componente, registros);
  const sentidos = ["direto", "inverso"].filter((s) =>
    registros.some((r) => r.orientacao === s),
  );

  useEffect(() => {
    const medir = () => {
      const b = bancadaRef.current?.getBoundingClientRect(),
        a = areaRef.current?.getBoundingClientRect(),
        p = pretaPortRef.current?.getBoundingClientRect(),
        v = vermelhaPortRef.current?.getBoundingClientRect();
      if (!b || !a || !p || !v) return;
      setGeometria({
        w: b.width,
        h: b.height,
        ax: a.x - b.x,
        ay: a.y - b.y,
        aw: a.width,
        ah: a.height,
        preta: { x: p.x - b.x + p.width / 2, y: p.y - b.y + p.height / 2 },
        vermelha: { x: v.x - b.x + v.width / 2, y: v.y - b.y + v.height / 2 },
      });
    };
    const observer = new ResizeObserver(medir);
    [bancadaRef, areaRef, metroRef].forEach((ref) => {
      if (ref.current) observer.observe(ref.current);
    });
    window.addEventListener("resize", medir);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", medir);
    };
  }, []);

  function escolher(novo) {
    setComponente(novo);
    setEstado("bom");
    setModo(exerciciosBancada[novo].modo);
    setPontas(iniciais());
    setAtiva("vermelha");
    setGateLigado(true);
    setDescarregado(false);
    setTensaoConferida(false);
    setRegistros([]);
    dragRef.current = null;
  }
  function colocar(cor, t) {
    setPontas((p) => ({ ...p, [cor]: { x: t.x, y: t.y, terminal: t.nome } }));
    if (cor === "vermelha") setAtiva("preta");
  }
  function iniciarArraste(event, cor) {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setAtiva(cor);
    dragRef.current = {
      cor,
      pointer: event.pointerId,
      cx: event.clientX,
      cy: event.clientY,
      x: pontas[cor].x,
      y: pontas[cor].y,
    };
  }
  function posicaoArraste(event) {
    const d = dragRef.current,
      a = areaRef.current.getBoundingClientRect();
    return {
      x: Math.max(
        5,
        Math.min(95, d.x + ((event.clientX - d.cx) / a.width) * 100),
      ),
      y: Math.max(
        8,
        Math.min(80, d.y + ((event.clientY - d.cy) / a.height) * 100),
      ),
      terminal: null,
    };
  }
  function mover(event) {
    const d = dragRef.current;
    if (!d || d.pointer !== event.pointerId) return;
    if (Math.hypot(event.clientX - d.cx, event.clientY - d.cy) < 4) return;
    const pos = posicaoArraste(event);
    setPontas((p) => ({ ...p, [d.cor]: pos }));
  }
  function soltar(event) {
    const d = dragRef.current;
    if (!d || d.pointer !== event.pointerId) return;
    if (Math.hypot(event.clientX - d.cx, event.clientY - d.cy) >= 4) {
      const pos = posicaoArraste(event),
        a = areaRef.current.getBoundingClientRect();
      const proximos = terminais
        .map((t) => ({
          terminal: t,
          distancia: Math.min(
            Math.hypot(
              ((t.x - pos.x) / 100) * a.width,
              ((t.y - pos.y) / 100) * a.height,
            ),
            Math.hypot(
              a.x + (t.x / 100) * a.width - event.clientX,
              a.y + (t.y / 100) * a.height - event.clientY,
            ),
          ),
        }))
        .sort((a, b) => a.distancia - b.distancia);
      const perto = proximos[0]?.distancia <= 30 ? proximos[0].terminal : null;
      if (perto) colocar(d.cor, perto);
      else setPontas((p) => ({ ...p, [d.cor]: pos }));
    }
    dragRef.current = null;
  }
  function registrar() {
    if (!leitura.podeRegistrar) return;
    setRegistros((r) => [
      ...(comparar
        ? r.filter((item) => item.orientacao !== leitura.orientacao)
        : r.slice(-1)),
      {
        display: leitura.display,
        unidade: leitura.unidade,
        bip: leitura.bip,
        orientacao: leitura.orientacao,
        vermelha: pontas.vermelha.terminal,
        preta: pontas.preta.terminal,
      },
    ]);
  }
  return (
    <section className="bc-ferramenta" aria-labelledby={`${id}-titulo`}>
      <header className="bc-cabecalho">
        <ArteReferencia
          className="bc-marca"
          regiao={[44, 86, 432, 68]}
          rotulo="E-Diagnóstico · Trilha do Conhecimento"
        />
        <ArteReferencia
          className="bc-titulo-arte"
          regiao={[42, 160, 607, 82]}
        />
        <h2 className="bc-sr-only" id={`${id}-titulo`}>
          Multímetro virtual
        </h2>
        <p className="bc-subtitulo bc-sr-only">Bancada da controladora</p>
      </header>
      <div
        className="bc-exercicios"
        role="group"
        aria-label="Escolher exercício"
      >
        {Object.entries(exerciciosBancada).map(([key, item]) => (
          <button
            key={key}
            type="button"
            aria-pressed={componente === key}
            onClick={() => escolher(key)}
          >
            {item.nome}
          </button>
        ))}
      </div>
      <PlacaControladora componente={componente} onEscolher={escolher} />
      <section className="bc-pratica" aria-labelledby={`${id}-pratica`}>
        <div className="bc-pratica-topo">
          <h3 id={`${id}-pratica`}>Pratique o teste</h3>
          <span>
            Leitura simulada:{" "}
            <strong>
              {leitura.display} {leitura.unidade}
              {leitura.bip ? " · Bip" : ""}
            </strong>
          </span>
        </div>
        <div className="bc-configuracoes">
          {" "}
          <label className="bc-modo-select" htmlFor={`${id}-modo`}>
            Seletor do multímetro
            <select
              id={`${id}-modo`}
              value={modo}
              onChange={(event) => setModo(event.target.value)}
            >
              {modosBancada.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nome}
                </option>
              ))}
            </select>
          </label>{" "}
          <div className="bc-controles">
            <label htmlFor={`${id}-estado`}>
              Estado simulado
              <select
                id={`${id}-estado`}
                value={estado}
                onChange={(event) => {
                  setEstado(event.target.value);
                  setRegistros([]);
                  setTensaoConferida(false);
                }}
              >
                {Object.entries(e.estados).map(([key, nome]) => (
                  <option key={key} value={key}>
                    {nome}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
        <div className="bc-acoes">
          <button
            type="button"
            onClick={() =>
              setPontas((p) => ({ vermelha: p.preta, preta: p.vermelha }))
            }
          >
            <ArrowLeftRight size={18} aria-hidden="true" /> Inverter pontas
          </button>

          <button
            type="button"
            className="bc-registrar"
            disabled={!leitura.podeRegistrar}
            onClick={registrar}
          >
            Registrar leitura
          </button>
        </div>
        <div className="bc-posicionar">
          {" "}
          <div
            className="bc-selecao-ponta"
            role="group"
            aria-label="Ponta a posicionar"
          >
            {["vermelha", "preta"].map((cor) => (
              <button
                key={cor}
                type="button"
                aria-pressed={ativa === cor}
                onClick={() => setAtiva(cor)}
              >
                <span className={`bc-bolinha bc-bolinha-${cor}`} /> Ponta {cor}
              </button>
            ))}
          </div>
          <div
            className="bc-terminal-controles"
            role="group"
            aria-label="Posicionar ponta no terminal"
          >
            {terminais.map((t) => (
              <button
                key={t.nome}
                type="button"
                onClick={() => colocar(ativa, t)}
              >
                Terminal {t.nome}
              </button>
            ))}
          </div>
        </div>
        <p className="bc-status" role="status">
          {leitura.mensagem}{" "}
          {leitura.valida ? "Valor de exemplo simulado." : ""}
        </p>
        {componente === "mosfet" && (
          <label className="bc-condicao">
            <input
              type="checkbox"
              checked={gateLigado}
              onChange={(event) => {
                setGateLigado(event.target.checked);
                setRegistros([]);
              }}
            />{" "}
            G ligado a S no componente isolado
          </label>
        )}
        {componente === "capacitor" && (
          <div className="bc-capacitor-controles">
            <button
              type="button"
              onClick={() => {
                setDescarregado((d) => !d);
                setTensaoConferida(false);
                setRegistros([]);
              }}
            >
              {descarregado
                ? "Simular capacitor carregado (12 V)"
                : "Simular capacitor descarregado (0 V)"}
            </button>
            <button
              type="button"
              disabled={!leitura.podeConfirmar}
              onClick={() => setTensaoConferida(true)}
            >
              {tensaoConferida ? "0 V confirmado" : "Confirmar leitura de 0 V"}
            </button>
            <span>
              {tensaoConferida && <Check size={17} aria-hidden="true" />}{" "}
              {tensaoConferida
                ? "Pronto para medir µF."
                : "Meça V ⎓ e confirme 0 V antes de medir µF."}
            </span>
          </div>
        )}
        <details className="bc-detalhes-como">
          <summary>Orientações completas para {e.nome.toLowerCase()}</summary>
          <div className="bc-ajuda-conteudo">
            <p>
              <MousePointer2 size={15} aria-hidden="true" /> Selecione a ponta e
              toque no terminal, ou arraste a ponta até ele.
            </p>
            <div className="bc-acoes">
              <button type="button" onClick={() => escolher(componente)}>
                <RotateCcw size={17} aria-hidden="true" /> Reiniciar exercício
              </button>{" "}
              <button
                type="button"
                onClick={() => {
                  setPontas(iniciais());
                  setAtiva("vermelha");
                }}
              >
                Retirar pontas
              </button>
            </div>
            <p>
              <strong>Preparo:</strong> {e.preparo}
            </p>
            <p>
              <strong>Pontas:</strong> {e.pontas}
            </p>
            <p>
              <strong>Bom:</strong> {e.bom}
            </p>
            <p>
              <strong>Falhas:</strong> {e.falha}
            </p>
            <p>{e.limite}</p>
          </div>
        </details>
      </section>
      <div className="bc-bancada" ref={bancadaRef}>
        <div className="bc-instrumento">
          <div className="bc-metro" ref={metroRef}>
            <ArteReferencia
              className="bc-metro-arte"
              imagem="/images/bancada/referencia-multimetro-limpo.png"
              regiao={[137, 597, 294, 424]}
            />
            <span className="bc-face-cap" aria-hidden="true">
              µF
            </span>
            <span className="bc-face-off" aria-hidden="true">
              OFF
            </span>
            <div className="bc-lcd">
              <small>LEITURA SIMULADA</small>
              <output aria-label="Leitura do multímetro" aria-live="polite">
                {leitura.display === "—" ? "---" : leitura.display}
                <span>{leitura.unidade}</span>
              </output>
              <span className="bc-bip">
                {leitura.bip ? "BIP · continuidade" : " "}
              </span>
            </div>
            <div className="bc-seletor">
              {modosBancada.map((m) => (
                <span
                  key={m.id}
                  className={modo === m.id ? "bc-modo-ativo" : ""}
                  style={{
                    left: `${50 + 42 * Math.sin((m.angulo * Math.PI) / 180)}%`,
                    top: `${50 - 42 * Math.cos((m.angulo * Math.PI) / 180)}%`,
                  }}
                >
                  {m.simbolo}
                </span>
              ))}
              <button
                className="bc-dial"
                type="button"
                aria-label={`Girar seletor. Modo atual: ${modos.nome}`}
                onClick={() =>
                  setModo(
                    modosBancada[
                      (modosBancada.findIndex((m) => m.id === modo) + 1) %
                        modosBancada.length
                    ].id,
                  )
                }
              >
                <span
                  className="bc-agulha"
                  style={{
                    transform: `rotate(${angulosNaArte[modo] - 107}deg)`,
                  }}
                >
                  <ArteReferencia
                    className="bc-dial-arte"
                    regiao={[210, 773, 146, 133]}
                  />
                </span>
              </button>
            </div>
            <div className="bc-portas">
              <span>
                <b>COM</b>
                <i ref={pretaPortRef} />
              </span>
              <span>
                <b>V Ω µF</b>
                <i ref={vermelhaPortRef} />
              </span>
            </div>
          </div>
        </div>
        <div className="bc-lado-componente">
          <h3 className="bc-sr-only">{e.titulo}</h3>
          <div className="bc-area-ensaio" ref={areaRef}>
            <DesenhoComponente
              componente={componente}
              gateLigado={gateLigado}
            />
            {terminais.map((t) => (
              <button
                className="bc-terminal"
                key={t.nome}
                type="button"
                style={{ left: `${t.x}%`, top: `${t.y}%` }}
                aria-label={`Terminal ${t.nome}: posicionar ponta ${ativa}`}
                onClick={() => colocar(ativa, t)}
              >
                <span>{t.nome}</span>
                <i />
              </button>
            ))}
            {Object.entries(pontas).map(([cor, p]) => (
              <button
                key={cor}
                type="button"
                className={`bc-ponta bc-ponta-${cor} ${ativa === cor ? "bc-ponta-ativa" : ""}`}
                style={{ left: `${p.x}%`, top: `${p.y}%` }}
                aria-label={`Ponta ${cor}${p.terminal ? ` no terminal ${p.terminal}` : ", solta"}. Arraste ou selecione e toque em um terminal.`}
                onClick={(event) => {
                  if (event.detail === 0) setAtiva(cor);
                }}
                onPointerDown={(event) => iniciarArraste(event, cor)}
                onPointerMove={mover}
                onPointerUp={soltar}
                onPointerCancel={() => {
                  dragRef.current = null;
                }}
              >
                <ArteReferencia
                  className="bc-probe-arte"
                  regiao={
                    cor === "vermelha"
                      ? [758, 900, 55, 143]
                      : [639, 900, 48, 143]
                  }
                />
              </button>
            ))}
          </div>
        </div>
        {geometria && (
          <svg
            className="bc-cabos"
            viewBox={`0 0 ${geometria.w} ${geometria.h}`}
            aria-hidden="true"
          >
            {Object.entries(pontas).map(([cor, p]) => {
              const start = geometria[cor],
                x = geometria.ax + (p.x / 100) * geometria.aw,
                y =
                  geometria.ay +
                  (p.y / 100) * geometria.ah +
                  geometria.w * 0.1131;
              const escala = geometria.w / 984;
              const baixo = geometria.h - (cor === "preta" ? 10 : 23) * escala;
              const raio = Math.max(
                2 * escala,
                Math.min(44 * escala, baixo - y, baixo - start.y),
              );
              const d =
                x > start.x + raio * 2
                  ? `M ${start.x} ${start.y} V ${baixo - raio} Q ${start.x} ${baixo} ${start.x + raio} ${baixo} H ${x - raio} Q ${x} ${baixo} ${x} ${baixo - raio} V ${y}`
                  : `M ${start.x} ${start.y} C ${start.x} ${baixo}, ${x} ${baixo}, ${x} ${y}`;
              const vermelho = cor === "vermelha";
              const gradiente = `${id}-plug-${cor}`;
              return (
                <g key={cor}>
                  <defs>
                    <linearGradient id={gradiente}>
                      <stop stopColor={vermelho ? "#7b1022" : "#080e13"} />
                      <stop
                        offset=".4"
                        stopColor={vermelho ? "#ff7777" : "#81909a"}
                      />
                      <stop
                        offset=".65"
                        stopColor={vermelho ? "#ef243e" : "#25313a"}
                      />
                      <stop
                        offset="1"
                        stopColor={vermelho ? "#920e24" : "#090e14"}
                      />
                    </linearGradient>
                  </defs>
                  <path
                    d={d}
                    stroke={cor === "vermelha" ? "#8e142d" : "#020a14"}
                    strokeWidth={9 * escala}
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d={d}
                    stroke={cor === "vermelha" ? "#ff526c" : "#66788b"}
                    strokeWidth={4 * escala}
                    strokeLinecap="round"
                    fill="none"
                  />
                  <g
                    transform={`translate(${start.x} ${start.y}) scale(${escala})`}
                  >
                    <ellipse
                      rx="12"
                      ry="11"
                      fill={`url(#${gradiente})`}
                      stroke={vermelho ? "#ff7080" : "#596974"}
                      strokeWidth="2"
                    />
                    <path
                      d="M-8 0 Q-9 15 -6 28 L-5 40 H5 L6 28 Q9 15 8 0Z"
                      fill={`url(#${gradiente})`}
                      stroke={vermelho ? "#ac1631" : "#15222c"}
                      strokeWidth="1"
                    />
                    {[22, 27, 32].map((y) => (
                      <path
                        key={y}
                        d={`M-6 ${y} H6`}
                        stroke={vermelho ? "#990e24" : "#080f16"}
                        strokeWidth="2"
                      />
                    ))}
                  </g>
                </g>
              );
            })}
          </svg>
        )}
      </div>
      <section className="bc-como-testar" aria-labelledby={`${id}-como`}>
        <h3 id={`${id}-como`}>
          Como testar o {e.nome === "MOSFET" ? "MOSFET" : e.nome.toLowerCase()}
        </h3>
        <p className="bc-instrucao-principal">
          {resumosVisuais[componente].modo}
        </p>
        <dl>
          <div>
            <dt>Bom (exemplo)</dt>
            <dd>{resumosVisuais[componente].bom}</dd>
          </div>
          <div>
            <dt>{resumosVisuais[componente].rotulo}</dt>
            <dd>{resumosVisuais[componente].falha}</dd>
          </div>
        </dl>
        <p className="bc-nota-principal">{resumosVisuais[componente].rodape}</p>
        <small className="bc-exemplo-nota">Leituras de exemplo simulado.</small>
      </section>
      <section className="bc-registros" aria-labelledby={`${id}-registros`}>
        <h3 id={`${id}-registros`}>Compare suas leituras</h3>
        {comparar && (
          <p>
            {sentidos.length === 2
              ? "Os dois sentidos foram registrados. Compare os resultados abaixo."
              : "Registre uma leitura, inverta as pontas e registre a segunda."}
          </p>
        )}
        <ol>
          {(comparar ? ["direto", "inverso"] : [0, 1]).map((sentido, i) => {
            const r = comparar
              ? registros.find((item) => item.orientacao === sentido)
              : registros[i];
            return (
              <li key={sentido}>
                <span>
                  {comparar
                    ? `Sentido ${sentido}`
                    : `${i + 1}ª leitura${i ? " (opcional)" : ""}`}
                </span>
                {r ? (
                  <>
                    <strong>
                      {r.display} {r.unidade}
                      {r.bip ? " · Bip" : ""}
                    </strong>
                    <span>
                      Vermelha: {r.vermelha} · Preta: {r.preta}
                    </span>
                  </>
                ) : (
                  <p>Aguardando registro.</p>
                )}
              </li>
            );
          })}
          <li className={`bc-parecer bc-parecer-${parecer.tipo}`}>
            <h4>O que isso significa</h4>
            <strong>{parecer.titulo}</strong>
            <p>{parecer.texto}</p>
          </li>
        </ol>
      </section>
      <details className="bc-fontes">
        <summary>Referência técnica e limites da simulação</summary>
        <p>
          Todos os valores são exemplos simulados. OL não representa uma tensão
          numérica. A placa é ilustrativa; as medições usam um componente
          isolado. A ferramenta não substitui treinamento, manual do instrumento
          ou datasheet.
        </p>
        <a href={e.fonte.url} target="_blank" rel="noreferrer">
          {e.fonte.nome}
        </a>
      </details>
    </section>
  );
}
