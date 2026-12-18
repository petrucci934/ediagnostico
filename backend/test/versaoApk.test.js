const {test} = require("node:test");
const assert = require("node:assert/strict");
const {versao, linkSeguro} = require("../src/versaoApk");
test("APK antigo e versões malformadas são tratados como versão 1", () => {
  for (const ua of ["", "Android", "EDiagnostico/2.0", "EDiagnostico/0", "OutroEDiagnostico/2"])
    assert.equal(versao({headers:{"user-agent":ua}}),1);
  assert.equal(versao({headers:{"user-agent":"Android WebView EDiagnostico/2"}}),2);
});
test("link de atualização exige HTTPS sem credenciais", () => {
  for (const link of ["javascript:alert(1)", "http://example.org", "https://a:b@example.org", "inválido"])
    assert.equal(linkSeguro(link),null);
  assert.equal(linkSeguro("https://example.org/app.apk"),"https://example.org/app.apk");
});

test("somente o material assinado por versão compatível abre em navegador externo", () => {
  const jwt = require("jsonwebtoken");
  const { materialCompativel } = require("../src/versaoApk");
  const segredo = "chave-ficticia-do-teste";
  function validar(dados, req = {}, chave = segredo, expiresIn = 60) {
    const material = jwt.sign(dados, chave, { expiresIn });
    return materialCompativel({
      method: "GET", path: "/api/biblioteca/arquivos/conteudo",
      headers: {}, query: { material }, ...req,
    }, 2, segredo);
  }
  const atual = { uso: "material", apk: 2 };
  assert.equal(validar(atual), true);
  assert.equal(validar(atual, { method: "HEAD" }), true);
  assert.equal(validar(atual, { method: "POST" }), false);
  assert.equal(validar(atual, { path: "/api/clientes" }), false);
  assert.equal(validar(atual, { headers: { authorization: "Bearer outro" } }), false);
  assert.equal(validar({ uso: "material" }), false);
  assert.equal(validar({ uso: "material", apk: 1 }), false);
  assert.equal(validar({ apk: 2 }), false);
  assert.equal(validar(atual, {}, "outra-chave"), false);
  assert.equal(validar(atual, {}, segredo, -10), false);
});
