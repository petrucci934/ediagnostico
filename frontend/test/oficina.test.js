import assert from "node:assert/strict";
import { chaveOficina } from "../src/oficina.js";
for (const chave of [
  "ediagnostico-precificacao",
  "ediagnostico-historico",
  "ediagnostico-servicos-oficina",
]) {
  assert.equal(chaveOficina(chave, { plano: "original" }), chave);
  assert.notEqual(
    chaveOficina(chave, { oficina_id: 2 }),
    chaveOficina(chave, { oficina_id: 3 }),
  );
  assert.equal(chaveOficina(chave, null), null);
}
