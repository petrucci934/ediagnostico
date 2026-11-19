import test from "node:test";
import assert from "node:assert/strict";
import {
  assinaturaBase,
  validarBase,
  baseConfirmada,
  atualizarConfiguracao,
} from "../src/basePrecificacao.js";
const config = () => ({
  inicioSemana: "08:00",
  fimSemana: "18:00",
  almocoSemana: 60,
  inicioSabado: "08:00",
  fimSabado: "08:00",
  almocoSabado: 0,
  produtividade: 70,
  despesas: { energia: "8", aluguel: "0" },
  horasServico: 120,
  pecas: 50,
  margem: 30,
});
const confirmar = (base) => ({ ...base, baseConfirmada: assinaturaBase(base) });
test("configuração antiga exige confirmação explícita e confirmação persiste", () => {
  const base = config();
  assert.deepEqual(validarBase(base), []);
  assert.equal(baseConfirmada(base), false);
  assert.equal(
    baseConfirmada(JSON.parse(JSON.stringify(confirmar(base)))),
    true,
  );
});
test("alterações da base invalidam confirmação; parâmetros do serviço preservam", () => {
  const base = confirmar(config());
  for (const [campo, valor] of [
    ["inicioSemana", "09:00"],
    ["fimSemana", "17:00"],
    ["almocoSemana", 30],
    ["inicioSabado", "09:00"],
    ["fimSabado", "12:00"],
    ["almocoSabado", 10],
    ["produtividade", 80],
    ["despesas", { energia: 9 }],
  ])
    assert.equal(
      baseConfirmada(atualizarConfiguracao(base, campo, valor)),
      false,
      campo,
    );
  for (const campo of ["horasServico", "pecas", "margem"])
    assert.equal(
      baseConfirmada(atualizarConfiguracao(base, campo, 40)),
      true,
      campo,
    );
});
test("custos zero, jornada inválida e produtividade inválida impedem confirmar", () => {
  for (const alteracao of [
    { despesas: { energia: 0 } },
    { despesas: { energia: -1 } },
    { despesas: { energia: "" } },
    { produtividade: 0 },
    { produtividade: 101 },
    { inicioSemana: "19:00" },
    { almocoSemana: 601 },
    { inicioSemana: "" },
    { inicioSemana: "08:00", fimSemana: "08:00", almocoSemana: 0 },
  ]) {
    const base = { ...config(), ...alteracao };
    assert.ok(validarBase(base).length > 0);
    assert.equal(baseConfirmada(confirmar(base)), false);
  }
});
test("aceita valores positivos sem piso arbitrário", () => {
  assert.deepEqual(
    validarBase({
      ...config(),
      produtividade: 0.1,
      despesas: { energia: 0.01 },
    }),
    [],
  );
});
