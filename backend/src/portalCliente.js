const bcrypt = require("bcryptjs");
const { randomBytes } = require("node:crypto");
const { senhaValida } = require("./segurancaContas");

function registrarPortal(app, db, editor, admin) {
  app.get("/api/portal", async (req, res) => {
    const u = req.usuario;
    if (u.perfil !== "cliente") return res.sendStatus(403);
    const {
      rows: [cliente],
    } = await db.query(
      `SELECT c.nome,c.veiculo,o.whatsapp_cliente AS whatsapp FROM clientes c
       JOIN oficinas o ON o.id=c.oficina_id JOIN usuarios u ON u.cliente_id=c.id
       WHERE u.id=$1 AND c.oficina_id=$2 AND u.ativo AND u.versao_sessao=$3`,
      [u.id, u.oficina_id, u.versao_sessao],
    );
    if (!cliente) return res.sendStatus(401);
    const { rows: historico } = await db.query(
      `SELECT id,descricao,veiculo,criado_em FROM servicos_cliente
       WHERE cliente_id=(SELECT cliente_id FROM usuarios WHERE id=$1) AND oficina_id=$2 ORDER BY id DESC`,
      [u.id, u.oficina_id],
    );
    const { rows: itens } = await db.query(
      `SELECT id,nome,tipo,categoria,preco FROM catalogo_oficina
       WHERE oficina_id=$1 AND tipo='servico' ORDER BY id`,
      [u.oficina_id],
    );
    res.set("Cache-Control", "no-store").json({ cliente, historico, itens });
  });

  app.put("/api/portal/senha", async (req, res) => {
    const u = req.usuario;
    if (u.perfil !== "cliente" || !u.deve_trocar_credenciais)
      return res.sendStatus(403);
    const senha = req.body?.senha;
    if (!senhaValida(senha))
      return res
        .status(400)
        .json({ erro: "Use pelo menos 8 caracteres e até 72 bytes." });
    const resultado = await db.query(
      `UPDATE usuarios SET senha_hash=$1,deve_trocar_credenciais=false
       WHERE id=$2 AND ativo AND versao_sessao=$3 AND deve_trocar_credenciais`,
      [await bcrypt.hash(senha, 10), u.id, u.versao_sessao],
    );
    res.sendStatus(resultado.rowCount ? 204 : 401);
  });

  app.get("/api/admin/whatsapp-cliente", admin, async (req, res) => {
    const {
      rows: [dados],
    } = await db.query(
      "SELECT whatsapp_cliente AS numero FROM oficinas WHERE id=$1",
      [req.usuario.oficina_id],
    );
    res.json(dados);
  });
  app.put("/api/admin/whatsapp-cliente", admin, async (req, res) => {
    let numero = req.body?.numero;
    if (typeof numero !== "string" || /[^+\d ().-]/.test(numero))
      return res.status(400).json({ erro: "Confira o WhatsApp." });
    numero = numero.replace(/\D/g, "");
    if (numero.length === 10 || numero.length === 11) numero = "55" + numero;
    if (numero && !/^55[1-9]\d(?:9\d{8}|[2-5]\d{7})$/.test(numero))
      return res.status(400).json({ erro: "Informe o WhatsApp com DDD." });
    await db.query("UPDATE oficinas SET whatsapp_cliente=$1 WHERE id=$2", [
      numero || null,
      req.usuario.oficina_id,
    ]);
    res.json({ numero });
  });

  app.post("/api/clientes/:id/portal", editor, async (req, res) => {
    const { acao, descricao } = req.body || {};
    if (
      !/^\d{1,18}$/.test(req.params.id) ||
      !["liberar", "registrar", "suspender", "redefinir"].includes(acao)
    )
      return res.sendStatus(400);
    const registrar = acao === "liberar" || acao === "registrar";
    if (
      registrar &&
      (typeof descricao !== "string" ||
        !descricao.trim() ||
        descricao.length > 300 ||
        req.body.concluido !== true)
    )
      return res
        .status(400)
        .json({ erro: "Descreva e confirme o serviço concluído." });
    const chaves = [req.params.id, req.usuario.oficina_id];
    const con = await db.connect();
    let concluida = false;
    try {
      await con.query("BEGIN");
      const {
        rows: [cliente],
      } = await con.query(
        "SELECT nome,veiculo FROM clientes WHERE id=$1 AND oficina_id=$2 FOR UPDATE",
        chaves,
      );
      if (!cliente) return res.sendStatus(404);
      const {
        rows: [conta],
      } = await con.query(
        "SELECT usuario,ativo FROM usuarios WHERE cliente_id=$1 AND oficina_id=$2 FOR UPDATE",
        chaves,
      );
      if (acao === "liberar" ? conta?.ativo : !conta?.ativo)
        return res
          .status(409)
          .json({ erro: "O acesso mudou. Atualize a lista de clientes." });
      let acesso;
      if (acao === "liberar" || acao === "redefinir") {
        const usuario =
          conta?.usuario || "C" + randomBytes(5).toString("hex").toUpperCase();
        const senha = randomBytes(12).toString("base64url");
        const hash = await bcrypt.hash(senha, 10);
        if (conta)
          await con.query(
            "UPDATE usuarios SET senha_hash=$3,ativo=true,deve_trocar_credenciais=true WHERE cliente_id=$1 AND oficina_id=$2",
            [...chaves, hash],
          );
        else
          await con.query(
            `INSERT INTO usuarios(cliente_id,oficina_id,nome,usuario,senha_hash,perfil,deve_trocar_credenciais)
          VALUES($1,$2,$3,$4,$5,'cliente',true)`,
            [...chaves, cliente.nome, usuario, hash],
          );
        acesso = { usuario, senha };
      } else if (acao === "suspender") {
        await con.query(
          "UPDATE usuarios SET ativo=false WHERE cliente_id=$1 AND oficina_id=$2",
          chaves,
        );
      }
      if (registrar)
        await con.query(
          `INSERT INTO servicos_cliente(cliente_id,oficina_id,profissional_id,descricao,veiculo)
        VALUES($1,$2,$3,$4,$5)`,
          [...chaves, req.usuario.id, descricao.trim(), cliente.veiculo],
        );
      await con.query("COMMIT");
      concluida = true;
      res
        .set("Cache-Control", "no-store")
        .json({ acesso, ativo: acao !== "suspender" });
    } finally {
      if (!concluida) await con.query("ROLLBACK").catch(() => {});
      con.release();
    }
  });
}
module.exports = { registrarPortal };
