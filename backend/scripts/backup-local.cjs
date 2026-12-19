// Somente leitura na origem. A cópia e o manifesto veem o mesmo snapshot.
const fs = require("node:fs");
const path = require("node:path");
const { promisify } = require("node:util");
const executar = promisify(require("node:child_process").execFile);
const { Client } = require("pg");
const { parse } = require("dotenv");
process.umask(0o077);

async function manifesto(db) {
  const { rows } = await db.query(`SELECT quote_ident(schemaname)||'.'||quote_ident(tablename) AS tabela
    FROM pg_tables WHERE schemaname NOT IN ('pg_catalog','information_schema')
    AND schemaname NOT LIKE 'pg_toast%' ORDER BY 1`);
  if (!rows.length) throw Error("Banco sem tabelas");
  const resultado = [];
  for (const { tabela } of rows) {
    const dados = await db.query(`SELECT count(*) AS quantidade,
      encode(sha256(convert_to(coalesce(string_agg(h,'' ORDER BY h COLLATE "C"),''),'UTF8')),'hex') AS resumo
      FROM (SELECT encode(sha256(convert_to(to_jsonb(t)::text,'UTF8')),'hex') AS h FROM ONLY ${tabela} t) d`);
    resultado.push({ tabela, ...dados.rows[0] });
  }
  return JSON.stringify(resultado, null, 2);
}

async function main() {
  const verificar = process.argv[2] === "verificar";
  const pasta = process.argv[3];
  if (!pasta || (!verificar && process.argv[2] !== "copiar")) throw Error("Use o script backup-local.sh");
  const env = verificar ? {} : parse(fs.readFileSync(path.join(__dirname, "../.env")));
  if (!verificar && (env.DATABASE_URL || !["localhost","127.0.0.1"].includes(env.DB_HOST) ||
      env.DB_NAME !== "ediagnostico" || !env.DB_USER || !/^\d+$/.test(env.DB_PORT)))
    throw Error("Configuração fora do banco local permitido");
  const db = new Client(verificar ? {database:"recuperada"} : {
    host:"127.0.0.1", port:Number(env.DB_PORT), database:env.DB_NAME,
    user:env.DB_USER, password:env.DB_PASSWORD, ssl:false, connectionTimeoutMillis:5000
  });
  await db.connect();
  try {
    await db.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    await db.query("SET LOCAL TIME ZONE 'UTC'");
    const arquivo = path.join(pasta,"tabelas.json");
    if (verificar) {
      const atual = await manifesto(db);
      if (atual !== fs.readFileSync(arquivo,"utf8")) throw Error("Dados restaurados divergentes");
      console.log("Tabelas conferidas por quantidade e conteúdo:", JSON.parse(atual).length);
    } else {
      const {rows:[{id}]} = await db.query("SELECT pg_export_snapshot() AS id");
      await executar("pg_dump", ["-w","-Fc","--no-owner","--no-acl","--snapshot="+id,
        "-h","127.0.0.1","-p",env.DB_PORT,"-U",env.DB_USER,"-d",env.DB_NAME,
        "-f",path.join(pasta,"banco.dump")], {env:{PATH:process.env.PATH,PGPASSWORD:env.DB_PASSWORD}});
      fs.writeFileSync(arquivo,await manifesto(db),{flag:"wx"});
    }
  } finally { await db.end(); }
}
main().catch(e=>{console.error("Falha no backup ou conferência:",e.code || e.message.split("\n")[0]);process.exitCode=1;});
