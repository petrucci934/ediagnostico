const { test } = require("node:test");
const assert = require("node:assert/strict");
const { acesso, negarAcesso } = require("../src/oficinas");

test("Vencimento inclui o instante exato e suspensão prevalece sobre prazo", () => {
  const res = {
    status(n) {
      assert.equal(n, 402);
      return this;
    },
    json(body) {
      assert.ok(body.erro);
    },
  };
  for (const restante of [0, -1])
    assert.equal(negarAcesso({ restante }, res), true);
  assert.equal(negarAcesso({ restante: 999, bloqueada: true }, res), true);
  for (const restante of [0.1, null])
    assert.equal(negarAcesso({ restante }, res), false);
});

test("Somente o administrador designado da oficina original controla licenças", async (t) => {
  const antes = process.env.SUPER_ADMIN_ID;
  t.after(() => {
    if (antes === undefined) delete process.env.SUPER_ADMIN_ID;
    else process.env.SUPER_ADMIN_ID = antes;
  });
  process.env.SUPER_ADMIN_ID = "9";
  for (const [id, perfil, plano, permitido] of [
    ["9", "admin", "original", true],
    ["8", "admin", "original", false],
    ["9", "mecanico", "original", false],
    ["9", "admin", "mensal", false],
  ]) {
    const db = {
      query: async () => ({ rows: [{ id, perfil, plano, ativo: true }] }),
    };
    assert.equal((await acesso(db, id)).superAdmin, permitido);
  }
});
