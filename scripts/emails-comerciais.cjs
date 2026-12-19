// Teste integrado da API e do Apps Script em PostgreSQL descartável.
// Não carrega .env e bloqueia qualquer saída para serviços externos.
const assert = require("node:assert/strict");
const { randomBytes } = require("node:crypto");
const http = require("node:http");
const { once } = require("node:events");
const fs = require("node:fs");
const vm = require("node:vm");
const env = process.env;
if (
  !/^\/tmp\/edi-comercial\.[a-zA-Z0-9]{8}$/.test(process.cwd()) ||
  env.DB_HOST !== process.cwd() ||
  env.DB_NAME !== "emails" ||
  env.PORT !== "0" ||
  env.DATABASE_URL
) {
  throw Error("Use scripts/testar-comercializacao.sh com o banco de teste.");
}
const { Pool } = require("../backend/node_modules/pg");
const db = new Pool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  database: env.DB_NAME,
  user: env.DB_USER,
});
const enviados = [];
const cache = new Map();
const chave = randomBytes(32).toString("hex");
Object.assign(env, {
  EMAIL_OFICINAS: "true",
  EMAIL_TRANSPORTE: "google",
  GOOGLE_MAIL_URL: "https://script.google.com/macros/s/simulado/exec",
  EMAIL_SIGNING_KEY: chave,
});
const contexto = {
  PropertiesService: {
    getScriptProperties: () => ({ getProperty: () => chave }),
  },
  MailApp: { sendEmail: (m) => enviados.push(m) },
  LockService: {
    getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }),
  },
  CacheService: {
    getScriptCache: () => ({
      get: (k) => cache.get(k),
      put: (k, v) => cache.set(k, v),
    }),
  },
  ContentService: {
    MimeType: { JSON: "json" },
    createTextOutput: (s) => ({ setMimeType: () => JSON.parse(s) }),
  },
  Utilities: {
    Charset: { UTF_8: "utf8" },
    base64Encode: (b) => b.toString("base64"),
    computeHmacSha256Signature: (s, k) =>
      require("node:crypto").createHmac("sha256", k).update(s).digest(),
  },
};
vm.runInNewContext(
  fs.readFileSync(require.resolve("../backend/google/Recuperacao.gs"), "utf8"),
  contexto,
);
const localFetch = global.fetch;
let perderResposta = true;
global.fetch = async (url, op) => {
  assert.equal(url, env.GOOGLE_MAIL_URL);
  const resultado = contexto.doPost({ postData: { contents: op.body } });
  const dados = JSON.parse(JSON.parse(op.body).dados);
  if (perderResposta && dados.assunto?.includes("Boas-vindas")) {
    perderResposta = false;
    throw Error("Resposta perdida depois do envio simulado");
  }
  return { ok: true, json: async () => resultado };
};
let servidor;
const original = http.Server.prototype.listen;
http.Server.prototype.listen = function (_porta, callback) {
  servidor = this;
  return original.call(this, 0, "127.0.0.1", callback);
};
require("../backend/src/server");
http.Server.prototype.listen = original;
const emails = require("../backend/src/emailsOficina");
async function aguardar(verificar) {
  for (let i = 0; i < 120; i++) {
    if (await verificar()) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  assert.fail("O evento esperado não apareceu na fila.");
}
async function testar() {
  await once(servidor, "listening");
  const base = "http://127.0.0.1:" + servidor.address().port + "/api/";
  async function api(rota, body, status = 200, token, metodo) {
    const r = await localFetch(base + rota, {
      method: metodo ?? (token ? "PATCH" : body ? "POST" : "GET"),
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: "Bearer " + token } : {}),
      },
      body: JSON.stringify(body),
    });
    assert.equal(r.status, status, rota);
    return r.json();
  }
  const senha = randomBytes(12).toString("hex");
  const hash = await require("../backend/node_modules/bcryptjs").hash(
    senha,
    10,
  );
  await db.query(
    "INSERT INTO usuarios(oficina_id,nome,email,usuario,perfil,senha_hash) VALUES(1,'Dono','gestor@example.org','gestor','admin',$1)",
    [hash],
  );
  const pessoa = (usuario) => ({
    nome: usuario,
    email: usuario + "@example.org",
    usuario,
    senha,
  });
  const cadastro = {
    oficina: { nome: "Oficina comercial" },
    admin: pessoa("administrador"),
    mecanico: pessoa("mecanico"),
    aparelho: randomBytes(32).toString("hex"),
  };
  const email = cadastro.admin.email;
  const pedido = { email, aparelho: cadastro.aparelho };
  assert.equal((await api("assinatura")).confirmarEmail, true);
  await api("oficinas", cadastro, 422);
  await api("oficinas/codigo", pedido);
  await api("oficinas/codigo", pedido, 429);
  assert.equal(enviados.length, 1);
  assert.match(enviados[0].subject, /Confirme/);
  cadastro.codigo = enviados[0].body.match(/\b\d{6}\b/)[0];
  await api("oficinas", { ...cadastro, aparelho: "0".repeat(64) }, 422);
  const { id } = await api("oficinas", cadastro, 201);
  await api("oficinas", cadastro, 422);
  await aguardar(() => !perderResposta);
  assert.match(enviados[1].subject, /Boas-vindas/);
  await db.query(
    "UPDATE emails_oficina SET proxima=now() WHERE oficina_id=$1",
    [id],
  );
  await emails.processar(db);
  assert.equal(enviados.length, 2);
  assert.equal(
    (
      await db.query(
        "SELECT id FROM emails_oficina WHERE enviado_em IS NOT NULL AND tentativas=2",
      )
    ).rowCount,
    1,
  );
  await db.query(
    "UPDATE oficinas SET vence_em=now()+interval '90 minutes' WHERE id=$1",
    [id],
  );
  await Promise.all([emails.processar(db), emails.processar(db)]);
  assert.equal(enviados.length, 3);
  assert.match(enviados[2].subject, /termina em breve/);
  const { token } = await api("auth/login", { login: "gestor", senha });
  for (const acao of ["bloquear", "desbloquear", "prorrogar"]) {
    await api("licencas/" + id, { acao }, 200, token);
  }
  await emails.processar(db);
  assert.equal(enviados.length, 3);
  await api("licencas/" + id, { acao: "renovar" }, 200, token);
  await aguardar(() => enviados.length === 4);
  assert.match(enviados[3].subject, /Pagamento confirmado/);
  await api("auth/admin/recuperacao-senha", { email });
  assert.equal(enviados.length, 5);
  const link = enviados[4].body.match(
    /https:\/\/ediagnostico-api\.onrender\.com\/redefinir-senha#token=([a-f0-9]{64})/,
  );
  assert.ok(link);
  const troca = { token: link[1], senha: randomBytes(16).toString("hex") };
  await api("auth/redefinir-senha", troca);
  await api("auth/redefinir-senha", troca, 400);
  for (const m of enviados) {
    assert.equal(m.to, email);
    assert.ok(!m.body.includes(senha));
  }
  const rota = "admin/minha-oficina";
  const autenticar = async (login, senha) =>
    (await api("auth/login", { login, senha })).token;
  const adm = await autenticar(email, troca.senha);
  const mec = await autenticar("mecanico", senha);
  await api(rota, undefined, 403, mec, "GET");
  const atual = await api(rota, undefined, 200, adm, "GET");
  const edicao = {
    ...atual,
    oficina: "Nova oficina",
    whatsapp: "11988887777",
    oficina_id: 1,
    plano: "original",
    atual: troca.senha,
  };
  await api(rota, { ...edicao, atual: "errada123" }, 403, adm, "PUT");
  await api(rota, edicao, 200, adm, "PUT");
  assert.equal(
    (await api(rota, undefined, 200, adm, "GET")).whatsapp,
    "5511988887777",
  );
  assert.notEqual(
    (await api(rota, undefined, 200, token, "GET")).oficina,
    edicao.oficina,
  );
  const mecanico = (await api("admin/mecanicos", undefined, 200, adm, "GET"))
    .mecanicos[0];
  const caminho = "admin/mecanicos/" + mecanico.id;
  await api(caminho, { ...mecanico, usuario: "gestor" }, 409, adm, "PUT");
  await api(caminho, { ...mecanico, usuario: "NovoMec" }, 200, adm, "PUT");
  await api("auth/acesso", undefined, 401, mec, "GET");
  assert.ok(await autenticar("novomec", senha));
  const alteracao = {
    ...edicao,
    email: "novo@example.org",
    usuario: "novoAdmin",
    senha: randomBytes(12).toString("hex"),
  };
  await api(rota + "/codigo", alteracao, 200, adm, "POST");
  const mensagem = enviados.at(-1);
  assert.equal(mensagem.to, alteracao.email);
  const codigo = mensagem.body.match(/\b\d{6}\b/)[0];
  await api(
    rota,
    { ...alteracao, codigo: codigo === "000000" ? "111111" : "000000" },
    400,
    adm,
    "PUT",
  );
  assert.equal((await api(rota, undefined, 200, adm, "GET")).email, email);
  assert.equal(
    (await api(rota, { ...alteracao, codigo }, 200, adm, "PUT")).entrar,
    true,
  );
  await api(rota, undefined, 401, adm, "GET");
  assert.ok(await autenticar(alteracao.usuario, alteracao.senha));
  console.log(
    "OK Minha oficina, isolamento, código, login de mecânico e revogação",
  );
  console.log(
    "OK cinco mensagens automáticas, assinaturas, nova tentativa sem duplicação, concorrência e recuperação de uso único",
  );
}
testar()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    servidor.close();
    await db.end();
  });
