const { test } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const vm = require("node:vm");
const fs = require("node:fs");
const { configurado, enviarGoogle } = require("../src/emailGoogle");
test("O envio pelo Google aceita só pedidos válidos e não repete a mensagem", async () => {
  const env = {
    GOOGLE_MAIL_URL: "https://script.google.com/macros/s/simulado/exec",
    EMAIL_SIGNING_KEY: crypto.randomBytes(32).toString("hex"),
  };
  const enviados = [],
    cache = new Map();
  const contexto = {
    PropertiesService: {
      getScriptProperties: () => ({ getProperty: () => env.EMAIL_SIGNING_KEY }),
    },
    MailApp: { sendEmail: (msg) => enviados.push(msg) },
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
      base64Encode: (x) => x.toString("base64"),
      computeHmacSha256Signature: (s, key) =>
        crypto.createHmac("sha256", key).update(s).digest(),
    },
  };
  vm.runInNewContext(
    fs.readFileSync(require.resolve("../google/Recuperacao.gs"), "utf8"),
    contexto,
  );
  const chamar = (contents) => contexto.doPost({ postData: { contents } });
  let corpo;
  const token = crypto.randomBytes(32).toString("hex");
  await enviarGoogle("teste@example.org", token, env, async (_, opcoes) => {
    corpo = opcoes.body;
    return { ok: true, json: async () => chamar(corpo) };
  });
  assert.equal(enviados.length, 1);
  assert.ok(enviados[0].body.includes("#token=" + token));
  assert.equal(chamar(corpo).ok, false);
  assert.equal(chamar(corpo.replace("teste@", "outro@")).ok, false);
  assert.equal(enviados.length, 1);
  assert.equal(configurado({ ...env, EMAIL_SIGNING_KEY: "" }), false);
  assert.equal(
    configurado({ ...env, GOOGLE_MAIL_URL: "https://example.org" }),
    false,
  );
});

test("as notificações são assinadas e o Google deve confirmar o envio", async () => {
  const env = {
    GOOGLE_MAIL_URL: "https://script.google.com/macros/s/simulado/exec",
    EMAIL_SIGNING_KEY: crypto.randomBytes(32).toString("hex"),
  };
  const { enviarMensagem } = require("../src/emailGoogle");
  await enviarMensagem("ana@example.org","Avaliação","Mensagem de teste",env,async (_,opcoes)=>{
    const {dados,assinatura} = JSON.parse(opcoes.body);
    assert.equal(assinatura,crypto.createHmac("sha256",env.EMAIL_SIGNING_KEY).update(dados).digest("base64"));
    assert.equal(JSON.parse(dados).texto,"Mensagem de teste");
    return {ok:true,json:async()=>({ok:true})};
  });
  await assert.rejects(enviarMensagem("ana@example.org","Teste","Falha",env,async()=>({ok:false})));
});
