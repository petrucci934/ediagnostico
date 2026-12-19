import test from "node:test";
import assert from "node:assert/strict";
import { chaveGuia, guiaDoPerfil } from "../src/guias.js";

test("o progresso é separado por perfil, oficina e usuário", () => {
  const u = { perfil: "admin", id: 5, oficina_id: 1 };
  for (const alteracao of [
    { perfil: "mecanico" },
    { perfil: "cliente" },
    { id: 6 },
    { oficina_id: 2 },
  ])
    assert.notEqual(chaveGuia(u), chaveGuia({ ...u, ...alteracao }));
});

test("cada etapa tem identificador único e instruções para o perfil ativo", () => {
  for (const perfil of ["admin", "mecanico", "cliente"]) {
    for (const superAdmin of [true, false]) {
      const { etapas } = guiaDoPerfil({ perfil, superAdmin });
      const ids = new Set(etapas.map(([id]) => id));
      assert.equal(ids.size, etapas.length);
      assert.ok(etapas.every((etapa) => etapa.length >= 4));
      assert.equal(ids.has("licencas"), perfil === "admin" && superAdmin);
      assert.equal(ids.has("precos"), perfil === "mecanico");
      assert.equal(ids.has("pedido"), perfil === "cliente");
      assert.equal(ids.has("contato"), perfil === "mecanico" && !superAdmin);
    }
  }
});
