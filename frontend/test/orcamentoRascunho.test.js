import test from "node:test";
import assert from "node:assert/strict";
import {
  chaveStorageRascunho,
  lerRascunho,
  salvarRascunho,
} from "../src/orcamentoRascunho.js";

function memoria() {
  const itens = new Map();
  return {
    getItem: (chave) => itens.get(chave) ?? null,
    setItem: (chave, valor) => itens.set(chave, valor),
  };
}
const dados = {
  clienteId: 12,
  veiculo: "Modelo elétrico",
  observacoes: "Revisão",
  selecionados: [1, "2", 1],
};
test("restaura IDs normalizados sem persistir dados cadastrais ou catálogo", () => {
  const storage = memoria();
  assert.equal(
    salvarRascunho(
      "oficina:a:usuario:1",
      { ...dados, nome: "Privado", telefone: "123", servicos: [{}] },
      () => storage,
    ),
    "salvo",
  );
  const texto = storage.getItem(chaveStorageRascunho("oficina:a:usuario:1"));
  assert.equal(texto.includes("Privado"), false);
  assert.equal(texto.includes("telefone"), false);
  assert.equal(texto.includes("servicos"), false);
  assert.deepEqual(lerRascunho("oficina:a:usuario:1", () => storage).dados, {
    ...dados,
    clienteId: "12",
    selecionados: ["1", "2"],
  });
});
test("isola rascunhos por identidade e não acessa storage sem chave", () => {
  const storage = memoria();
  salvarRascunho("a", dados, () => storage);
  assert.equal(lerRascunho("b", () => storage).status, "novo");
  const proibido = () => {
    throw new Error("não acessar");
  };
  assert.equal(salvarRascunho("", dados, proibido), "sem-chave");
  assert.equal(lerRascunho(undefined, proibido).status, "sem-chave");
});
test("storage bloqueado, JSON inválido e schema inválido têm fallback honesto", () => {
  assert.equal(
    salvarRascunho("a", dados, () => {
      throw new Error("bloqueado");
    }),
    "indisponivel",
  );
  for (const valor of ["{", '{"versao":1,"selecionados":[{}]}', "null"]) {
    assert.equal(
      lerRascunho("a", () => ({ getItem: () => valor })).status,
      "indisponivel",
    );
  }
});
test("preserva IDs removidos sem depender de catálogo e persiste seleção limpa", () => {
  const storage = memoria();
  salvarRascunho(
    "a",
    { ...dados, selecionados: ["removido", "1"] },
    () => storage,
  );
  assert.deepEqual(lerRascunho("a", () => storage).dados.selecionados, [
    "removido",
    "1",
  ]);
  salvarRascunho("a", { ...dados, selecionados: [] }, () => storage);
  assert.deepEqual(lerRascunho("a", () => storage).dados.selecionados, []);
});
