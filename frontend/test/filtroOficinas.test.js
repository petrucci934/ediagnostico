import test from "node:test";
import assert from "node:assert/strict";
import { filtrarOficinas, situacaoOficina } from "../src/filtroOficinas.js";

const itens = [
  { id: 15, nome: "Oficina São João", plano: "mensal" },
  { id: 5, nome: "João Centro", plano: "avaliacao" },
  { id: 3, nome: "Sul", plano: "mensal", vencida: true },
  { id: 4, nome: "Norte", vencida: true, bloqueada: true },
];
test("as situações são exclusivas e a suspensão tem prioridade", () => {
  assert.deepEqual(itens.map(situacaoOficina), [
    "Ativa",
    "Em avaliação",
    "Vencida",
    "Suspensa",
  ]);
  for (const item of itens)
    assert.deepEqual(filtrarOficinas(itens, "", situacaoOficina(item)), [item]);
});
test("pesquisa por nome ou número com filtro de licença", () => {
  assert.deepEqual(filtrarOficinas(itens, "  JOAO ", "Ativa"), [itens[0]]);
  assert.deepEqual(filtrarOficinas(itens, "sao   joao", ""), [itens[0]]);
  assert.deepEqual(filtrarOficinas(itens, "#15", "Vencida"), []);
  assert.deepEqual(filtrarOficinas(itens, "5", ""), [itens[1]]);
  assert.deepEqual(filtrarOficinas(itens, "", ""), itens);
});
