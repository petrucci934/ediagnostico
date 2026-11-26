const path = require('node:path');
const fs = require('node:fs');
const { spawnSync } = require('node:child_process');
const { Pool } = require('pg');
require('dotenv').config({ path: path.resolve(__dirname, '../.env'), quiet: true });

function validarDestino(valor) {
  const url = new URL(valor);
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname.endsWith('.neon.tech')) {
    throw new Error('Use a conexão direta do Neon, com host terminado em .neon.tech.');
  }
  if (url.hostname.includes('-pooler.')) {
    throw new Error('Desative Connection pooling no Neon e copie a conexão direta para a migração.');
  }
  if (!url.searchParams.get('sslmode') || url.searchParams.get('sslmode') === 'disable') {
    throw new Error('Mantenha o parâmetro sslmode fornecido pelo Neon.');
  }
  return url;
}

function ocultarSegredos(texto, env) {
  let seguro = String(texto || '').replace(/postgres(?:ql)?:\/\/[^\s"']+/gi, '[conexão ocultada]');
  const segredos = [env.DB_PASSWORD, env.PGPASSWORD, env.NEON_DATABASE_URL, env.DATABASE_URL];
  for (const conexao of [env.NEON_DATABASE_URL, env.DATABASE_URL, env.PGDATABASE]) {
    try { segredos.push(decodeURIComponent(new URL(conexao).password)); } catch {}
  }
  for (const segredo of segredos.filter(Boolean).sort((a, b) => b.length - a.length)) {
    seguro = seguro.split(segredo).join('[segredo ocultado]');
  }
  return seguro.trim();
}

function executar(comando, args, env) {
  const resultado = spawnSync(comando, args, { env, stdio: ['ignore', 'ignore', 'pipe'], encoding: 'utf8' });
  if (resultado.error || resultado.status !== 0) {
    const detalhe = ocultarSegredos(resultado.stderr || resultado.error?.message, env);
    throw new Error(`${comando} falhou. A cópia não foi concluída; o banco local permanece preservado.\n${detalhe}`);
  }
}

function destinoRestauracao(conexao) {
  const url = validarDestino(conexao);
  const senha = decodeURIComponent(url.password);
  url.password = '';
  return { conexaoSemSenha: url.toString(), senha };
}

async function main() {
  const destino = process.env.NEON_DATABASE_URL;
  validarDestino(destino);
  if (!process.env.DB_NAME || !process.env.DB_USER || !process.env.DB_HOST) {
    throw new Error('Configuração local DB_HOST, DB_NAME e DB_USER ausente em backend/.env.');
  }
  for (const comando of ['pg_dump', 'pg_restore']) {
    executar(comando, ['--version'], process.env);
  }
  const origem = new Pool({
    host: process.env.DB_HOST, port: Number(process.env.DB_PORT || 5432),
    database: process.env.DB_NAME, user: process.env.DB_USER,
    password: process.env.DB_PASSWORD, connectionTimeoutMillis: 10000,
  });
  const neon = new Pool({ connectionString: destino, connectionTimeoutMillis: 15000 });
  try {
    const sql = "SELECT count(*)::int AS total FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname NOT IN ('pg_catalog', 'information_schema') AND n.nspname NOT LIKE 'pg_toast%' AND c.relkind IN ('r','p','v','m','S','f')";
    const local = await origem.query(sql);
    if (!local.rows[0].total) throw new Error('O banco local está vazio. Cópia interrompida.');
    if ((await neon.query(sql)).rows[0].total !== 0) {
      throw new Error('O Neon já contém tabelas, views ou sequências. Nada será sobrescrito.');
    }
    console.log(`Conexões conferidas: ${local.rows[0].total} objetos no banco local; Neon vazio.`);
    if (!process.argv.includes('--executar')) {
      console.log('Somente conferência. Use --executar para criar o backup e copiar os dados.');
      return;
    }
    const pasta = path.resolve(__dirname, '../../backups');
    fs.mkdirSync(pasta, { recursive: true, mode: 0o700 });
    const arquivo = path.join(pasta, `neon-${new Date().toISOString().replace(/[:.]/g, '-')}.dump`);
    fs.writeFileSync(arquivo, '', { flag: 'wx', mode: 0o600 });
    const envLocal = { ...process.env, PGHOST: process.env.DB_HOST,
      PGPORT: process.env.DB_PORT || '5432', PGDATABASE: process.env.DB_NAME,
      PGUSER: process.env.DB_USER, PGPASSWORD: process.env.DB_PASSWORD || '' };
    // pg_dump lê o banco local; não executa alterações nele.
    executar('pg_dump', ['--format=custom', '--no-owner', '--no-acl', '--file', arquivo], envLocal);
    console.log(`Backup salvo: ${arquivo}`);
    // A transação única desfaz a importação inteira se algum comando falhar.
    const restauracao = destinoRestauracao(destino);
    executar('pg_restore', ['--dbname', restauracao.conexaoSemSenha, '--single-transaction', '--exit-on-error', '--no-owner', '--no-acl', arquivo], {
      ...process.env, PGPASSWORD: restauracao.senha,
    });
    const total = (await neon.query(sql)).rows[0].total;
    console.log(`Importação concluída: ${total} objetos no Neon. Banco local preservado.`);
  } finally {
    await Promise.all([origem.end(), neon.end()]);
  }
}

if (require.main === module) {
  main().catch((erro) => {
    const mensagem = erro.message || 'Falha na conexão.';
    // Redação final: não vaza a conexão nem sua senha em erros de URL.
    console.error(mensagem.includes('postgres') && mensagem.includes('://') ? 'Conexão inválida. Confira os dados no Neon.' : mensagem);
    process.exitCode = 1;
  });
}
module.exports = { validarDestino, ocultarSegredos, destinoRestauracao };
