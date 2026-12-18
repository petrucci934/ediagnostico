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
