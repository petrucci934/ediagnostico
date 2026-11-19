import test from "node:test";
import assert from "node:assert/strict";
import {
  medirBancada,
  interpretarLeiturasBancada,
  exerciciosBancada,
  terminaisBancada,
} from "../src/bancadaControladora.js";
const medir = (dados) =>
  medirBancada({
    componente: "mosfet",
    estado: "bom",
    modo: "diodo",
    vermelha: "S",
    preta: "D",
    gateLigado: true,
    ...dados,
  });

test("MOSFET canal N: diodo interno conduz de S para D, bloqueia no inverso e exige G ligado a S", () => {
  const direto = medir({}),
    inverso = medir({ vermelha: "D", preta: "S" });
  assert.equal(direto.display, "0,55");
  assert.equal(direto.unidade, "V");
  assert.equal(direto.orientacao, "direto");
  assert.equal(inverso.display, "OL");
  assert.equal(inverso.unidade, "");
  assert.equal(inverso.orientacao, "inverso");
  assert.equal(medir({ gateLigado: false }).valida, false);
  assert.equal(medir({ vermelha: "G" }).valida, false);
  for (const [vermelha, preta] of [
    ["D", "S"],
    ["S", "D"],
  ]) {
    assert.equal(medir({ estado: "curto", vermelha, preta }).display, "0,00");
    assert.equal(medir({ estado: "aberto", vermelha, preta }).display, "OL");
  }
});

test("diodo: leitura direta em V e OL inverso; falhas reproduzidas nos dois sentidos", () => {
  for (const [vermelha, preta] of [
    ["A", "K"],
    ["K", "A"],
  ]) {
    const params = { componente: "diodo", vermelha, preta };
    assert.equal(medir(params).display, vermelha === "A" ? "0,65" : "OL");
    assert.equal(medir({ ...params, estado: "curto" }).display, "0,00");
    assert.equal(medir({ ...params, estado: "aberto" }).display, "OL");
  }
});

test("resistor e fusível: resistência sem dependência de polaridade; continuidade apenas no fusível bom", () => {
  for (const [vermelha, preta] of [
    ["1", "2"],
    ["2", "1"],
  ]) {
    for (const [estado, display] of [
      ["bom", "100"],
      ["alterado", "150"],
      ["aberto", "OL"],
    ]) {
      const r = medir({
        componente: "resistor",
        modo: "resistencia",
        vermelha,
        preta,
        estado,
      });
      assert.equal(r.display, display);
      assert.equal(r.bip, false);
      assert.equal(r.unidade, estado === "aberto" ? "" : "Ω");
    }
    const bom = medir({
      componente: "fusivel",
      modo: "continuidade",
      vermelha,
      preta,
    });
    assert.equal(bom.display, "0,2");
    assert.equal(bom.unidade, "Ω");
    assert.equal(bom.bip, true);
    const aberto = medir({
      componente: "fusivel",
      modo: "continuidade",
      vermelha,
      preta,
      estado: "aberto",
    });
    assert.equal(aberto.display, "OL");
    assert.equal(aberto.bip, false);
  }
});

test("capacitor: descarregar e confirmar ausência de tensão antes de medir µF", () => {
  const cap = {
    componente: "capacitor",
    vermelha: "+",
    preta: "−",
    modo: "capacitancia",
  };
  assert.equal(medir(cap).valida, false);
  assert.equal(medir({ ...cap, descarregado: true }).valida, false);
  assert.equal(medir({ ...cap, tensaoConferida: true }).valida, false);
  const carregado = medir({ ...cap, modo: "tensao" });
  assert.equal(carregado.display, "12,0");
  assert.equal(carregado.podeConfirmar, false);
  assert.equal(
    medir({ ...cap, modo: "tensao", vermelha: "−", preta: "+" }).display,
    "−12,0",
  );
  const zero = medir({ ...cap, modo: "tensao", descarregado: true });
  assert.equal(zero.display, "0,0");
  assert.equal(zero.podeConfirmar, true);
  assert.equal(zero.podeRegistrar, false);
  for (const [estado, display] of [
    ["bom", "470"],
    ["alterado", "220"],
    ["esr", "470"],
  ]) {
    const r = medir({
      ...cap,
      descarregado: true,
      tensaoConferida: true,
      estado,
    });
    assert.equal(r.display, display);
    assert.equal(r.unidade, "µF");
    assert.equal(r.podeRegistrar, true);
  }
  assert.equal(
    medir({
      ...cap,
      descarregado: true,
      tensaoConferida: true,
      vermelha: "−",
      preta: "+",
    }).valida,
    false,
  );
});

test("modo desligado, pontas soltas, contatos incorretos e modo errado não produzem leitura diagnóstica", () => {
  assert.equal(medir({ modo: "off" }).display, "OFF");
  assert.equal(medir({ vermelha: null }).valida, false);
  assert.equal(medir({ vermelha: "S", preta: "S" }).valida, false);
  for (const [componente, e] of Object.entries(exerciciosBancada)) {
    const terminais = componente === "mosfet" ? ["S", "D"] : e.terminais;
    const r = medir({
      componente,
      modo: "invalido",
      vermelha: terminais[0],
      preta: terminais[1],
    });
    assert.equal(r.valida, false);
    assert.notEqual(r.display, "OL");
    assert.deepEqual(
      terminaisBancada(componente).map((t) => t.nome),
      e.terminais,
    );
  }
  assert.equal(medir({ componente: "invalido" }).valida, false);
  assert.equal(medir({ estado: "invalido" }).valida, false);
});

const registroDiodo = (display, orientacao) => ({
  display,
  orientacao,
  unidade: display === "OL" ? "" : "V",
});
test("Parecer exige ambos os sentidos e distingue zero de OL", () => {
  for (const componente of ["diodo", "mosfet"]) {
    assert.equal(
      interpretarLeiturasBancada(componente, [registroDiodo("0,00", "direto")])
        .tipo,
      "neutro",
    );
    assert.equal(
      interpretarLeiturasBancada(componente, [
        registroDiodo("0,00", "direto"),
        registroDiodo("0,00", "inverso"),
      ]).tipo,
      "falha",
    );
    assert.match(
      interpretarLeiturasBancada(componente, [
        registroDiodo("OL", "direto"),
        registroDiodo("OL", "inverso"),
      ]).titulo,
      /aberto/,
    );
    assert.equal(
      interpretarLeiturasBancada(componente, [
        registroDiodo("0,65", "direto"),
        registroDiodo("OL", "inverso"),
      ]).tipo,
      "bom",
    );
    assert.equal(
      interpretarLeiturasBancada(componente, [
        registroDiodo("0,00", "direto"),
        registroDiodo("OL", "inverso"),
      ]).tipo,
      "atencao",
    );
  }
});
test("Parecer respeita tolerância, continuidade e limite de ESR", () => {
  for (const display of ["95", "105"])
    assert.equal(
      interpretarLeiturasBancada("resistor", [{ display, unidade: "Ω" }]).tipo,
      "bom",
    );
  assert.equal(
    interpretarLeiturasBancada("resistor", [{ display: "150", unidade: "Ω" }])
      .tipo,
    "falha",
  );
  assert.equal(
    interpretarLeiturasBancada("capacitor", [{ display: "470", unidade: "µF" }])
      .tipo,
    "atencao",
  );
  assert.match(
    interpretarLeiturasBancada("capacitor", [{ display: "470", unidade: "µF" }])
      .texto,
    /ESR/,
  );
  assert.equal(
    interpretarLeiturasBancada("capacitor", [{ display: "220", unidade: "µF" }])
      .tipo,
    "falha",
  );
  assert.equal(
    interpretarLeiturasBancada("capacitor", [{ display: "0", unidade: "V" }])
      .tipo,
    "neutro",
  );
  assert.equal(
    interpretarLeiturasBancada("fusivel", [
      { display: "0,2", unidade: "Ω", bip: true },
    ]).tipo,
    "bom",
  );
  assert.equal(
    interpretarLeiturasBancada("fusivel", [
      { display: "OL", unidade: "", bip: false },
    ]).tipo,
    "falha",
  );
});
