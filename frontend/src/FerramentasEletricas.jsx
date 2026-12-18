import { useEffect, useRef, useState } from "react";
import {
  colors,
  decodeSmd,
  ohms,
  parseDecimal,
  settings,
  tools,
} from "./calculosEletricos";
import "./FerramentasEletricas.css";

const numeros = new Intl.NumberFormat("pt-BR", { maximumSignificantDigits: 8 });
const porcentagem = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});
const digitos = colors.map((cor, indice) => [indice, cor]);
const tolerancias = [
  [5, "Dourado"],
  [10, "Prateado"],
  [1, "Marrom"],
  [2, "Vermelho"],
  [0.5, "Verde"],
  [0.25, "Azul"],
  [0.1, "Violeta"],
  [0.05, "Cinza"],
];
const modosResistor = [
  ["0", "Código impresso SMD"],
  ["4", "4 faixas coloridas"],
  ["5", "5 faixas coloridas"],
];

function Seletor({ titulo, opcoes, valor, alterar }) {
  return (
    <label>
      {titulo}
      <select value={valor} onChange={(event) => alterar(event.target.value)}>
        {opcoes.map(([id, rotulo]) => (
          <option key={id} value={id}>
            {rotulo}
          </option>
        ))}
      </select>
    </label>
  );
}

function Campo({ titulo, valor, alterar, modo = "decimal" }) {
  return (
    <label>
      {titulo}
      <input
        type="text"
        inputMode={modo}
        autoComplete="off"
        spellCheck={false}
        value={valor}
        onChange={(event) => alterar(event.target.value)}
      />
    </label>
  );
}

function Resultado({ titulo, children }) {
  return (
    <div className="fe-resultado">
      <dt>{titulo}</dt>
      <dd>{children}</dd>
    </div>
  );
}

const abas = [
  ["resistor", "Resistores"],
  ["ohm", "Lei de Ohm"],
  ["power", "Potência"],
  ["energy", "Wh ↔ Ah"],
];

const tintas = [
  "#18171b",
  "#713b25",
  "#e3323c",
  "#ff8b24",
  "#ffdf39",
  "#2cb563",
  "#3188ed",
  "#914bcb",
  "#838a92",
  "#f1f4f6",
];
const coresTolerancia = {
  5: "#d3a841",
  10: "#c7cdd3",
  1: tintas[1],
  2: tintas[2],
  0.5: tintas[5],
  0.25: tintas[6],
  0.1: tintas[7],
  0.05: tintas[8],
};

function EstacaoEletrica({
  seletor,
  children,
  titulo,
  resultado,
  formula,
  ilustracao,
}) {
  return (
    <div className="fe-estacao">
      <div className="fe-campos">
        {seletor}
        {children}
      </div>
      <div className="fe-instrumento">
        {ilustracao}
        <dl className="fe-resultados" aria-live="polite">
          <Resultado titulo={titulo}>{resultado}</Resultado>
        </dl>
        {formula && <p>{formula}</p>}
      </div>
    </div>
  );
}

function Resistores({ modo, seletor }) {
  const [codigo, setCodigo] = useState("103");
  const [faixas, setFaixas] = useState(["1", "0", "0", "3", "5"]);
  const [primeira, segunda, terceira, multiplicador, tolerancia] = faixas;
  const valor =
    modo === "0"
      ? decodeSmd(codigo)
      : Number(primeira + segunda + (modo === "5" ? terceira : "")) *
        10 ** Number(multiplicador);
  const resultado = Number.isFinite(valor)
    ? ohms(valor) +
      (modo === "0" ? "" : ` ± ${numeros.format(Number(tolerancia))}%`)
    : "Informe um código SMD válido.";
  const seletores = [
    ["Primeira faixa", digitos.slice(1), 0],
    ["Segunda faixa", digitos, 1],
    ...(modo === "5" ? [["Terceira faixa", digitos, 2]] : []),
    ["Multiplicador", [...digitos, [-1, "Dourado"], [-2, "Prateado"]], 3],
    ["Tolerância", tolerancias, 4],
  ];
  const tintasFaixas = [
    tintas[primeira],
    tintas[segunda],
    ...(modo === "5" ? [tintas[terceira]] : []),
    tintas[multiplicador] ?? (multiplicador === "-1" ? "#d3a841" : "#c7cdd3"),
    coresTolerancia[tolerancia],
  ];
  return (
    <EstacaoEletrica
      seletor={seletor}
      titulo="Resistência"
      resultado={resultado}
      formula={
        modo === "0"
          ? "Formatos aceitos: 3 ou 4 dígitos, letra R e EIA-96."
          : "Resistência = dígitos das primeiras faixas × multiplicador."
      }
      ilustracao={
        <div className="fe-ilustracao" aria-hidden="true">
          {modo === "0" ? (
            <div className="fe-smd">
              <span>{codigo.trim().toUpperCase().slice(0, 12) || "—"}</span>
            </div>
          ) : (
            <div className="fe-resistor">
              <div>
                {tintasFaixas.map((cor, i) => (
                  <span key={i} style={{ backgroundColor: cor }} />
                ))}
              </div>
            </div>
          )}
        </div>
      }
    >
      {modo === "0" ? (
        <Campo
          titulo="Código SMD (ex.: 103, 4R7 ou 01C)"
          valor={codigo}
          alterar={setCodigo}
          modo="text"
        />
      ) : (
        seletores.map(([titulo, opcoes, indice]) => (
          <Seletor
            key={titulo}
            titulo={titulo}
            opcoes={opcoes}
            valor={faixas[indice]}
            alterar={(valor) =>
              setFaixas((atual) =>
                atual.map((faixa, i) => (i === indice ? valor : faixa)),
              )
            }
          />
        ))
      )}
    </EstacaoEletrica>
  );
}

function CalculoEletrico({ grupo, modo, seletor }) {
  const [
    ,
    primeiro,
    segundo,
    unidade,
    formula,
    inicialA,
    inicialB,
    calcular,
    divisor,
  ] = tools[grupo][Number(modo)];
  const [a, setA] = useState(inicialA);
  const [b, setB] = useState(inicialB);
  const numeroA = parseDecimal(a);
  const numeroB = parseDecimal(b);
  const valor = calcular(numeroA, numeroB);
  const resultado =
    (divisor || grupo === "energy") && numeroB === 0
      ? "O segundo valor deve ser maior que zero."
      : [numeroA, numeroB, valor].every(Number.isFinite)
        ? `${numeros.format(valor)} ${unidade}`
        : "Informe dois valores válidos.";
  return (
    <EstacaoEletrica
      seletor={seletor}
      titulo="Resultado"
      resultado={resultado}
      ilustracao={
        <div className="fe-ilustracao">
          <div className="fe-formula">{formula}</div>
        </div>
      }
    >
      <Campo titulo={primeiro} valor={a} alterar={setA} />
      <Campo titulo={segundo} valor={b} alterar={setB} />
    </EstacaoEletrica>
  );
}

export function CalculadoraEletrica() {
  const [grupo, setGrupo] = useState("resistor");
  const [modo, setModo] = useState("0");
  const [titulo, descricao] = settings[grupo];
  const rotulos = {
    resistor: "Tipo de identificação",
    ohm: "O que calcular",
    power: "Grandezas conhecidas",
    energy: "Conversão",
  };
  const seletor = (
    <Seletor
      titulo={rotulos[grupo]}
      valor={modo}
      alterar={setModo}
      opcoes={
        grupo === "resistor"
          ? modosResistor
          : tools[grupo].map(([rotulo], i) => [i, rotulo])
      }
    />
  );
  return (
    <section className="fe-oficina" aria-label="Modos da calculadora elétrica">
      <nav className="tv-abas" aria-label="Cálculos elétricos">
        {abas.map(([id, rotulo]) => (
          <button
            key={id}
            type="button"
            aria-current={grupo === id ? "page" : undefined}
            onClick={() => {
              if (grupo !== id) {
                setGrupo(id);
                setModo("0");
              }
            }}
          >
            {rotulo}
          </button>
        ))}
      </nav>
      <div className="fe-painel">
        <div className="fe-introducao">
          <h3>{titulo}</h3>
          <p>{descricao}</p>
        </div>
        {grupo === "resistor" ? (
          <Resistores modo={modo} seletor={seletor} />
        ) : (
          <CalculoEletrico
            key={`${grupo}-${modo}`}
            grupo={grupo}
            modo={modo}
            seletor={seletor}
          />
        )}
      </div>
    </section>
  );
}

const abasBldc = [
  ["simulacao", "Kv, espiras e conexão", "kv-espiras-conexao.html"],
  ["enrolamento", "Enrolamento do motor", "enrolamento-do-motor.html"],
];

function CalculadoraBldcOriginal({ arquivo, titulo, oculto }) {
  const quadroRef = useRef(null);

  useEffect(() => {
    const quadro = quadroRef.current;
    let observador;

    function acompanharAltura() {
      observador?.disconnect();
      const conteudo = quadro.contentDocument?.querySelector("main");
      if (!conteudo) return;

      function ajustarAltura() {
        const altura = Math.ceil(conteudo.getBoundingClientRect().height);
        if (altura > 0) quadro.style.height = `${altura}px`;
      }

      observador = new ResizeObserver(ajustarAltura);
      observador.observe(conteudo);
      ajustarAltura();
    }

    quadro.addEventListener("load", acompanharAltura);
    acompanharAltura();
    return () => {
      observador?.disconnect();
      quadro.removeEventListener("load", acompanharAltura);
    };
  }, []);

  return (
    <iframe
      ref={quadroRef}
      className="fe-bldc-preview-original"
      src={`${import.meta.env.BASE_URL}calculadoras/${arquivo}`}
      title={titulo}
      hidden={oculto}
    />
  );
}

export function CalculadoraMotorBldc() {
  const [aba, setAba] = useState("simulacao");
  return (
    <section
      className="fe-oficina fe-bldc"
      aria-label="Ferramentas de motores BLDC"
    >
      <nav className="fe-bldc-abas" aria-label="Motores BLDC">
        {abasBldc.map(([id, titulo]) => (
          <button
            key={id}
            type="button"
            aria-current={aba === id ? "page" : undefined}
            onClick={() => setAba(id)}
          >
            {titulo}
          </button>
        ))}
      </nav>
      {abasBldc.map(([id, titulo, arquivo]) => (
        <CalculadoraBldcOriginal
          key={id}
          arquivo={arquivo}
          titulo={titulo}
          oculto={aba !== id}
        />
      ))}
    </section>
  );
}
