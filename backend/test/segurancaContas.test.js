const { test } = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcryptjs");
const { senhaValida, verificarLogin } = require("../src/segurancaContas");

test("Novas senhas respeitam o mínimo e o limite em bytes do bcrypt", () => {
  assert.equal(senhaValida("a".repeat(11)), false);
  assert.equal(senhaValida("a".repeat(12)), true);
  assert.equal(senhaValida("á".repeat(36)), true);
  assert.equal(senhaValida("á".repeat(37)), false);
  assert.equal(senhaValida(null), false);
});

test("Uma troca de credenciais durante a validação impede nova sessão", async () => {
  const senha = "senha-de-teste";
  const usuario = {
    id: "1",
    versao_sessao: 2,
    senha_hash: await bcrypt.hash(senha, 4),
  };
  let chamadas = 0;
  const db = {
    query: async (_, params) => {
      assert.deepEqual(params, ["1", 2]);
      return { rowCount: ++chamadas === 1 ? 1 : 0 };
    },
  };
  assert.equal(await verificarLogin(db, usuario, senha), "invalido");
  assert.equal(await verificarLogin(db, usuario, senha), "aguardar");
  assert.equal(await verificarLogin(db, null, senha), "invalido");
});
