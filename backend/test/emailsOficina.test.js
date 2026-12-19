const { test } = require("node:test");
const assert = require("node:assert/strict");
const { mensagem, validarCodigo } = require("../src/emailsOficina");

test("datas das mensagens de avaliação e renovação usam horário de Brasília", () => {
  const oficina = {
    oficina_id: 33,
    nome: "Oficina Teste",
    criada_em: "2026-12-18T12:00:00Z",
    vencimento: "2026-12-19T12:00:00Z",
  };
  for (const tipo of ["boas_vindas", "aviso", "pagamento"]) {
    const [, corpo] = mensagem({ ...oficina, tipo });
    assert.match(corpo, /#33/);
    assert.match(corpo, /19\/12\/2026,? 09:00/);
    if (tipo === "boas_vindas") assert.match(corpo, /18\/12\/2026,? 09:00/);
    if (tipo !== "pagamento")
      assert.doesNotMatch(corpo, /confirmação do pagamento/);
  }
});

test("o servidor recusa códigos ausentes, incompletos ou e-mails com mais de um destinatário", async () => {
  const db = { query: assert.fail };
  for (const codigo of [undefined, 123456, "12345", "12a456", "1234567"]) {
    assert.equal(
      await validarCodigo(db, "cliente@example.org", "a", codigo),
      null,
    );
  }
  assert.equal(await validarCodigo(db, "a,b@example.org", "a", "123456"), null);
});

test("fluxo comercial exige configuração Google e não recorre ao SMTP por engano", () => {
  const { verificarConfiguracao } = require("../src/emailsOficina");
  const env = {
    EMAIL_OFICINAS: "true",
    JWT_SECRET: "segredo-de-teste",
    SMTP_HOST: "smtp.example.org",
    SMTP_PORT: "465",
    SMTP_USER: "outro@example.org",
    SMTP_PASS: "teste",
    FRONTEND_URL: "https://example.org",
  };
  assert.throws(() => verificarConfiguracao(env), /GOOGLE_MAIL_URL/);
  assert.doesNotThrow(() =>
    verificarConfiguracao({ ...env, EMAIL_TRANSPORTE: "smtp" }),
  );
  const google = {
    ...env,
    GOOGLE_MAIL_URL: "https://script.google.com/macros/s/simulado/exec",
    EMAIL_SIGNING_KEY: "x".repeat(32),
  };
  assert.doesNotThrow(() => verificarConfiguracao(google));
  assert.throws(
    () => verificarConfiguracao({ ...google, EMAIL_SIGNING_KEY: "" }),
    /EMAIL_SIGNING_KEY/,
  );
});

test("manifesto comercial permite somente envio pelo Apps Script", () => {
  const manifesto = require("../google/appsscript.json");
  assert.deepEqual(manifesto.oauthScopes, [
    "https://www.googleapis.com/auth/script.send_mail",
  ]);
});
