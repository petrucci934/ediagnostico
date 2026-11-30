import test from "node:test";
import assert from "node:assert/strict";
import {
  buscarRespostaCodigo,
  carregarListaConsulta,
  mensagemFalhaConsulta,
} from "../src/listasConsulta.js";

test("lista distingue ausência de dados de falha HTTP e payload incompleto", async () => {
  const fake = (ok, dados) => async () => ({ ok, json: async () => dados });
  assert.deepEqual(
    await carregarListaConsulta("/api/modelos", "modelos", {
      fetcher: fake(true, { modelos: [] }),
    }),
    [],
  );
  await assert.rejects(
    carregarListaConsulta("/api/modelos", "modelos", {
      fetcher: fake(false, {}),
    }),
  );
  await assert.rejects(
    carregarListaConsulta("/api/modelos", "modelos", {
      fetcher: fake(true, {}),
    }),
  );
});
test("lista encaminha cancelamento e permite nova tentativa independente", async () => {
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(
    carregarListaConsulta("/api/fabricantes", "fabricantes", {
      signal: controller.signal,
      fetcher: async (_, { signal }) => {
        signal.throwIfAborted();
      },
    }),
    { name: "AbortError" },
  );
  assert.deepEqual(
    await carregarListaConsulta("/api/fabricantes", "fabricantes", {
      fetcher: async () => ({
        ok: true,
        json: async () => ({ fabricantes: [{ id: 1, name: "Exemplo" }] }),
      }),
    }),
    [{ id: 1, name: "Exemplo" }],
  );
});
test("mensagem de falha de rede e JSON evita jargão e preserva erro de negócio", () => {
  assert.match(
    mensagemFalhaConsulta(new TypeError("Failed to fetch")),
    /conexão/,
  );
  assert.match(
    mensagemFalhaConsulta(new SyntaxError("Unexpected token")),
    /conexão/,
  );
  assert.equal(
    mensagemFalhaConsulta(new Error("Código não encontrado.")),
    "Código não encontrado.",
  );
});

test("consulta preserva E1 e tenta o formato legado somente após 404", async () => {
  for (const [statusInicial, esperados, codigoEsperado] of [
    [200, ["/api/E1"], "E1"],
    [404, ["/api/E1", "/api/E001"], "E001"],
    [500, ["/api/E1"], "E1"],
  ]) {
    const chamadas = [];
    const { codigoConsultado } = await buscarRespostaCodigo("E1", (codigo) => `/api/${codigo}`, {
      fetcher: async (url) => {
        chamadas.push(url);
        return { status: chamadas.length === 1 ? statusInicial : 200 };
      },
    });
    assert.deepEqual(chamadas, esperados);
    assert.equal(codigoConsultado, codigoEsperado);
  }
});
