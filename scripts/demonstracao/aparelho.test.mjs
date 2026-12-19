import test from "node:test";
import assert from "node:assert/strict";

test("o mesmo celular simulado permanece após abrir outra janela", async () => {
  async function janela(id) {
    const { registerPlugin } = await import(`./aparelho.js?janela=${id}`);
    return registerPlugin("Aparelho").identificar();
  }
  const a = await janela(1);
  assert.match(a.chave, /^[0-9a-f]{64}$/);
  assert.deepEqual(await janela(2), a);
});
