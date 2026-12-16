const bcrypt = require("bcryptjs");

function senhaValida(senha) {
  return (
    typeof senha === "string" &&
    Array.from(senha).length >= 12 &&
    Buffer.byteLength(senha, "utf8") <= 72
  );
}

// Reserva antes de verificar a senha para que requisições simultâneas também contem.
// O ID vem da consulta de login, nunca do corpo da requisição.
async function verificarLogin(db, usuario, senha) {
  if (!usuario) return "invalido";
  const parametros = [usuario.id, usuario.versao_sessao];
  const reserva = await db.query(
    `UPDATE usuarios
     SET tentativas_login = CASE WHEN janela_login > now() THEN tentativas_login + 1 ELSE 1 END,
         janela_login = CASE WHEN janela_login > now() THEN janela_login ELSE now() + interval '5 minutes' END
     WHERE id = $1 AND versao_sessao = $2 AND ativo
       AND (janela_login IS NULL OR janela_login <= now() OR tentativas_login < 5)
     RETURNING id`,
    parametros,
  );
  if (!reserva.rowCount) return "aguardar";
  if (!(await bcrypt.compare(senha, usuario.senha_hash))) return "invalido";
  const sucesso = await db.query(
    `UPDATE usuarios SET tentativas_login=0, janela_login=NULL
     WHERE id=$1 AND versao_sessao=$2 AND ativo RETURNING id`,
    parametros,
  );
  return sucesso.rowCount ? "ok" : "invalido";
}

module.exports = { senhaValida, verificarLogin };
