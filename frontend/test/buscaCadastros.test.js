import { test } from "node:test";
import assert from "node:assert/strict";
import { filtrarPorNome } from "../src/buscaCadastros.js";

test("busca por nome ou sobrenome ignora caixa, acentos e espaços extras", () => {
  const pessoa = { nome: "  Plácido   Ricardo " };
  const lista = [pessoa, { nome: "Maria Silva" }];
  for (const termo of ["ricardo", " RICARDO ", "placido", "PlÁCiDo  ric"]) {
    assert.deepEqual(filtrarPorNome(lista, termo), [pessoa]);
  }
  assert.deepEqual(filtrarPorNome(lista, "   "), lista);
  assert.deepEqual(filtrarPorNome(lista, "José"), []);
});
