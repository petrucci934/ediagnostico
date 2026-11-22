import { Buffer } from "node:buffer";
import assert from 'node:assert/strict';
import { expiracaoToken, respostaEncerraSessao } from '../src/sessao.js';

const token = payload => `cabecalho.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.assinatura`;
assert.equal(expiracaoToken(token({exp: 1234})), 1234000);
for (const valor of ['', 'invalido', 'a.###.b', token({}), token({exp:'123'})]) {
  assert.equal(expiracaoToken(valor), null);
}
assert.equal(respostaEncerraSessao(401, 'Bearer atual', 'atual'), true);
assert.equal(respostaEncerraSessao(401, 'Bearer antigo', 'atual'), false);
assert.equal(respostaEncerraSessao(401, null, 'atual'), false);
assert.equal(respostaEncerraSessao(401, 'Bearer ', ''), false);
for (const status of [200, 400, 403, 500]) {
  assert.equal(respostaEncerraSessao(status, 'Bearer atual', 'atual'), false);
}
