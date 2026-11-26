const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validarDestino, ocultarSegredos, destinoRestauracao } = require('../scripts/copiar-neon');

test('migração só aceita conexão direta e criptografada do Neon', () => {
  assert.throws(() => validarDestino('postgresql://localhost/db?sslmode=require'));
  assert.throws(() => validarDestino('postgresql://ep-teste-pooler.sa-east-1.aws.neon.tech/db?sslmode=require'));
  assert.throws(() => validarDestino('postgresql://ep-teste.sa-east-1.aws.neon.tech/db?sslmode=disable'));
  assert.equal(validarDestino('postgresql://ep-teste.sa-east-1.aws.neon.tech/db?sslmode=require').protocol, 'postgresql:');
});

test('diagnóstico mantém o erro técnico e oculta URLs e senhas', () => {
  const url = 'postgresql://usuario:senha%40teste@ep-teste.neon.tech/db?sslmode=require';
  const resultado = ocultarSegredos(`permission denied for table clientes ${url} senha@teste segredo-local`, {
    NEON_DATABASE_URL: url, DB_PASSWORD: 'segredo-local',
  });
  assert.match(resultado, /permission denied for table clientes/);
  assert.ok(!resultado.includes(url));
  assert.ok(!resultado.includes('senha@teste'));
  assert.ok(!resultado.includes('segredo-local'));
});

test('restauração indica o destino preservando TLS e retira a senha dos argumentos', () => {
  const config = destinoRestauracao('postgresql://usuario:senha%40teste@ep-teste.neon.tech/neondb?sslmode=verify-full&channel_binding=require');
  const url = new URL(config.conexaoSemSenha);
  assert.equal(url.password, '');
  assert.equal(url.pathname, '/neondb');
  assert.equal(url.searchParams.get('sslmode'), 'verify-full');
  assert.equal(url.searchParams.get('channel_binding'), 'require');
  assert.equal(config.senha, 'senha@teste');
});
