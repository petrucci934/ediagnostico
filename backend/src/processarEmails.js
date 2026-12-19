// Execução avulsa para um agendador externo quando a API não fica sempre ligada.
require("dotenv").config();
const { Pool } = require("pg");
const { configuracaoBanco } = require("./configHospedagem");
const emails = require("./emailsOficina");

async function executar() {
  if (!emails.ativo()) throw Error("Envios automáticos desativados");
  emails.verificarConfiguracao(process.env);
  const db = new Pool(configuracaoBanco(process.env));
  try {
    await emails.processar(db);
  } finally {
    await db.end();
  }
}

executar().catch((erro) => {
  console.error(
    "Fila de e-mails indisponível",
    erro.code || "Confira a configuração do servidor.",
  );
  process.exitCode = 1;
});
