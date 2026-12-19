const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { createRequire } = require("node:module");

function preparar() {
  const arquivo = path.join(__dirname, "../src/server.js");
  const carregar = createRequire(arquivo);
  const rotas = [];
  const consultas = [];
  const db = Object.assign(new (require("node:events").EventEmitter)(), {
    async query(sql, valores) {
      consultas.push({ sql, valores });
      return { rows: [{ id: "1", nome: "Cliente" }], rowCount: 1 };
    },
    async connect() {
      throw new Error("Banco indisponível");
    },
  });
  const app = { disable() {}, listen() {} };
  for (const metodo of ["get", "post", "put", "delete", "patch", "use"]) {
    app[metodo] = (urls, ...handlers) => {
      for (const url of [urls].flat()) rotas.push({ metodo, url, handlers });
    };
  }
  const express = () => app;
  express.json = () => () => {};
  vm.runInNewContext(fs.readFileSync(arquivo, "utf8"), {
    require(nome) {
      if (nome === "dotenv") return { config() {} };
      if (nome === "express") return express;
      if (nome === "pg")
        return {
          Pool: function () {
            return db;
          },
        };
      return carregar(nome);
    },
    process: { env: { JWT_SECRET: "somente-para-teste" } },
    console: { log() {}, error() {} },
  });
  return {
    db,
    consultas,
    rota(metodo, url) {
      const rota = rotas.find((r) => r.metodo === metodo && r.url === url);
      assert.ok(rota, `${metodo} ${url}`);
      return rota;
    },
  };
}
function resposta() {
  return {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
    end() {
      return this;
    },
  };
}

test("procedimentos filtram fabricante e modelo usando parâmetros", async () => {
  const api = preparar();
  const res = resposta();
  await api.rota("get", "/api/procedimentos/:codigo").handlers.at(-1)({
    params: { codigo: "E010" }, query: { fabricante: "SHIMANO", modeloId: "12" },
  }, res);
  const consulta = api.consultas.at(-1);
  assert.deepEqual(Array.from(consulta.valores), ["E010", "SHIMANO", "12"]);
  assert.match(consulta.sql, /UPPER\(m.name\) = UPPER\(\$2\)/);
  assert.match(consulta.sql, /vmfc.fault_code_id = fc.id AND vm.id = \$3/);
  assert.match(consulta.sql, /vm.manufacturer_id = m.id/);
});

test("procedimentos preservam consultas antigas sem filtros e rejeitam filtros inválidos", async () => {
  const api = preparar();
  const handler = api.rota("get", "/api/procedimentos/:codigo").handlers.at(-1);
  await handler({ params: { codigo: "E010" }, query: {} }, resposta());
  assert.deepEqual(Array.from(api.consultas[0].valores), ["E010", null, null]);
  for (const query of [{ modeloId: "12 OR 1=1" }, { fabricante: ["A", "B"] }, { modeloId: "0" }]) {
    const res = resposta();
    await handler({ params: { codigo: "E010" }, query }, res);
    assert.equal(res.statusCode, 400);
  }
  assert.equal(api.consultas.length, 1);
});

for (const [metodo, url] of [
  ["get", "/api/atendimentos"],
  ["post", "/api/atendimentos"],
  ["patch", "/api/atendimentos/:id/status"],
]) {
  test(`${metodo} ${url} exige autenticação`, async () => {
    const api = preparar();
    const res = resposta();
    const rota = api.rota(metodo, url);
    assert.equal(rota.handlers.length, 3);
    await rota.handlers[0]({ headers: {} }, res, () =>
      assert.fail("Acesso liberado"),
    );
    assert.equal(res.statusCode, 401);
    assert.equal(api.consultas.length, 0);
  });
}
test("Rotas administrativas e comuns compartilham os handlers de clientes", () => {
  const api = preparar();
  for (const [metodo, sufixo] of [
    ["get", ""],
    ["post", ""],
    ["put", "/:id"],
    ["delete", "/:id"],
  ]) {
    const comum = api.rota(metodo, `/api/clientes${sufixo}`);
    const admin = api.rota(metodo, `/api/admin/clientes${sufixo}`);
    assert.equal(comum.handlers.at(-1), admin.handlers.at(-1));
    const res = resposta();
    api.rota("use", "/api/admin").handlers[0](
      { path: `/api/admin/clientes${sufixo}`, usuario: { perfil: "mecanico" } },
      res,
      () => assert.fail("Acesso administrativo liberado"),
    );
    assert.equal(res.statusCode, 403);
  }
});
test("Catálogo rejeita tipos inválidos sem consultar o banco", async () => {
  const api = preparar();
  for (const metodo of ["post", "put"]) {
    const rota = api.rota(
      metodo,
      "/api/catalogo-oficina" + (metodo === "put" ? "/:id" : ""),
    );
    for (const body of [
      undefined,
      { nome: 123, tipo: "servico", preco: 10 },
      { nome: "Teste", tipo: "servico", categoria: 123 },
      { nome: "Teste", tipo: "servico", preco: 10, maoDeObra: -1 },
      { nome: "Teste", tipo: "servico", preco: 10, maoDeObra: 20 },
    ]) {
      const res = resposta();
      await rota.handlers.at(-1)({ body, params: { id: "1" } }, res);
      assert.equal(res.statusCode, 400);
    }
  }
  assert.equal(api.consultas.length, 0);
});
test("Catálogo preserva valores separados de mão de obra e materiais", async () => {
  const api = preparar();
  const res = resposta();
  await api.rota("post", "/api/catalogo-oficina").handlers.at(-1)(
    {
      usuario: { oficina_id: "7" },
      body: {
        nome: "Troca",
        tipo: "servico",
        preco: 150,
        maoDeObra: 100,
        materiais: 50,
      },
    },
    res,
  );
  assert.equal(res.statusCode, 201);
  assert.deepEqual(Array.from(api.consultas[0].valores), [
    "Troca",
    "servico",
    null,
    150,
    100,
    50,
    "7",
  ]);
});
test("Redefinição de senha trata banco indisponível com resposta JSON", async () => {
  const api = preparar();
  const res = resposta();
  await api
    .rota("post", "/api/auth/redefinir-senha")
    .handlers[0](
      { body: { token: "a".repeat(64), senha: "uma-senha-longa-123" } },
      res,
    );
  assert.equal(res.statusCode, 500);
  assert.equal(typeof res.body.erro, "string");
});
test("Cálculos compartilhados mantêm o custo da hora e tratam jornada vazia", async () => {
  const codigo = fs.readFileSync(
    path.join(__dirname, "../../frontend/src/calculosPrecificacao.js"),
    "utf8",
  );
  const { calcularHoras, calcularCustoHora } = await import(
    "data:text/javascript;base64," + Buffer.from(codigo).toString("base64")
  );
  assert.equal(calcularHoras("08:00", "18:00", 60), 9);
  assert.equal(calcularHoras("18:00", "08:00", 0), 0);
  const config = {
    inicioSemana: "08:00",
    fimSemana: "18:00",
    almocoSemana: 60,
    inicioSabado: "08:00",
    fimSabado: "12:00",
    almocoSabado: 0,
    produtividade: 70,
    despesas: { aluguel: 1000 },
  };
  assert.ok(
    Math.abs(calcularCustoHora(config) - 1000 / (((49 * 52) / 12) * 0.7)) <
      1e-10,
  );
  assert.equal(calcularCustoHora({ ...config, produtividade: 0 }), 0);
});

test('cadastro de mecânico grava primeiro nome normalizado como usuário', async () => {
  const api = preparar();
  const res = resposta();
  await api.rota('post', '/api/admin/mecanicos').handlers.at(-1)({ usuario: { oficina_id: "12" }, body: {
    nome: '  jOsÉ   da Silva  ', email: ' JOSE@EXEMPLO.COM ', senha: 'senha-forte-teste',
  } }, res);
  assert.equal(res.statusCode, 201);
  const consulta = api.consultas.at(-1);
  assert.match(consulta.sql, /perfil, usuario/);
  assert.equal(consulta.valores[3], 'JOSE');
});

test('edição de mecânico preserva usuário com ou sem alteração de senha', async () => {
  for (const senha of ['', 'nova-senha-teste']) {
    const api = preparar();
    const res = resposta();
    await api.rota('put', '/api/admin/mecanicos/:id').handlers.at(-1)({ usuario: { oficina_id: "12" }, params: { id: '7' }, body: {
      nome: '  pEtRuCcI  Lucena ', email: 'p@exemplo.com', ativo: true, senha,
    } }, res);
    assert.equal(res.statusCode, 200);
    const consulta = api.consultas.at(-1);
    assert.match(consulta.sql, /oficina_id=\$5/);
    assert.doesNotMatch(consulta.sql, /usuario =/);
    assert.equal(consulta.valores[4], '12');
    assert.equal(consulta.valores[3], '7');
    assert.equal(consulta.valores.length, senha ? 6 : 5);
    if (senha) assert.match(consulta.sql, /senha_hash = \$6/);
    assert.match(consulta.sql, /RETURNING id, nome, email, usuario/);
  }
});

test('lista de mecânicos inclui usuário para edição', async () => {
  const api = preparar();
  await api.rota('get', '/api/admin/mecanicos').handlers.at(-1)({ usuario: { oficina_id: "12" },}, resposta());
  assert.match(api.consultas[0].sql, /SELECT id, nome, email, usuario/);
});

test('exclusão de mecânico exige administrador e limita a remoção ao perfil mecânico', async () => {
  const api = preparar();
  const rota = api.rota('delete', '/api/admin/mecanicos/:id');
  const anonimo = resposta();
  await rota.handlers[0]({ headers: {} }, anonimo, () => assert.fail('Acesso anônimo'));
  assert.equal(anonimo.statusCode, 401);
  const mecanico = resposta();
  rota.handlers[1]({ usuario: { perfil: 'mecanico' } }, mecanico, () => assert.fail('Acesso de mecânico'));
  assert.equal(mecanico.statusCode, 403);
  const res = resposta();
  await rota.handlers.at(-1)({ usuario: { oficina_id: "12" }, params: { id: '7' } }, res);
  assert.equal(res.statusCode, 204);
  assert.match(api.consultas.at(-1).sql, /perfil = 'mecanico'/);
  assert.deepEqual(Array.from(api.consultas.at(-1).valores), ['7','12']);
});

test("falha de conexão ociosa não interrompe a próxima consulta", async () => {
  const api = preparar();
  api.db.emit("error", Object.assign(new Error("desconectado"), { code: "ECONNRESET" }));
  const res = resposta();
  await api.rota("get", "/api/status").handlers.at(-1)({}, res);
  assert.equal(res.body.status, "conectado");
});
