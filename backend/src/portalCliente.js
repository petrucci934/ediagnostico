const bcrypt = require("bcryptjs");
const { randomInt } = require("node:crypto");
const { senhaValida } = require("./segurancaContas");

function normalizarWhatsApp(valor) {
  if (typeof valor !== "string" || /[^+\d ().-]/.test(valor)) return null;
  if (!valor.trim()) return "";
  let numero = valor.replace(/\D/g, "");
  if (numero.length === 10 || numero.length === 11) numero = "55" + numero;
  return /^55[1-9]\d(?:9\d{8}|[2-5]\d{7})$/.test(numero) ? numero : null;
}

function registrarPortal(app, db, editor, admin) {
  app.get("/api/contato-mecanico", editor, async (req, res) => {
    const u = req.usuario;
    const { rows } = await db.query(
      `SELECT id,nome,ativo,whatsapp_profissional AS numero,contato_autorizado AS autorizado
       FROM usuarios WHERE oficina_id=$1 AND perfil='mecanico' AND ($2 OR id=$3) ORDER BY nome,id`,
      [u.oficina_id, u.perfil === "admin", u.id],
    );
    res
      .set("Cache-Control", "no-store")
      .json({ mecanicos: rows, proprio: u.perfil === "mecanico" });
  });

  app.put("/api/contato-mecanico/:id", editor, async (req, res) => {
    const u = req.usuario;
    const proprio = u.perfil === "mecanico" && String(u.id) === req.params.id;
    if (!proprio && u.perfil !== "admin") return res.sendStatus(403);
    const numero = normalizarWhatsApp(req.body?.numero);
    if (
      !/^\d{1,18}$/.test(req.params.id) ||
      numero === null ||
      (req.body?.autorizado !== undefined &&
        typeof req.body.autorizado !== "boolean") ||
      (!numero && req.body?.autorizado === true)
    )
      return res.status(400).json({ erro: "Confira o WhatsApp com DDD." });
    const {
      rows: [dados],
    } = await db.query(
      `UPDATE usuarios SET whatsapp_profissional=$1::varchar,
       contato_autorizado=CASE WHEN $2 THEN $3 WHEN whatsapp_profissional IS DISTINCT FROM $1 THEN false ELSE contato_autorizado END
       WHERE id=$4 AND oficina_id=$5 AND perfil='mecanico'
       RETURNING whatsapp_profissional AS numero,contato_autorizado AS autorizado`,
      [
        numero || null,
        typeof req.body?.autorizado === "boolean",
        req.body?.autorizado === true,
        req.params.id,
        u.oficina_id,
      ],
    );
    if (!dados) return res.sendStatus(404);
    res.json(dados);
  });

  // Revalida a autorização no toque, inclusive se a tela ficou aberta.
  app.get("/api/portal/servicos/:id/contato", async (req, res) => {
    const u = req.usuario;
    if (u.perfil !== "cliente" || !/^\d{1,18}$/.test(req.params.id))
      return res.sendStatus(403);
    const {
      rows: [contato],
    } = await db.query(
      `SELECT m.nome, m.whatsapp_profissional AS direto,o.whatsapp_cliente AS oficina
       FROM servicos_cliente s JOIN usuarios c ON c.cliente_id=s.cliente_id AND c.oficina_id=s.oficina_id
       JOIN oficinas o ON o.id=s.oficina_id
       LEFT JOIN usuarios m ON m.id=s.mecanico_id AND m.oficina_id=s.oficina_id
         AND m.ativo AND m.perfil='mecanico' AND m.contato_autorizado
       WHERE s.id=$1 AND c.id=$2 AND s.oficina_id=$3 AND c.ativo AND c.versao_sessao=$4`,
      [req.params.id, u.id, u.oficina_id, u.versao_sessao],
    );
    if (!contato) return res.sendStatus(404);
    res.set("Cache-Control", "no-store").json(contato);
  });

  app.get("/api/admin/clientes/:id/historico", admin, async (req, res) => {
    if (!/^\d{1,18}$/.test(req.params.id))
      return res.status(400).json({ erro: "Cliente inválido." });
    const { rows } = await db.query(
      `SELECT s.id, s.descricao, s.veiculo, s.criado_em,
              m.nome AS mecanico, r.nome AS registrado_por
       FROM clientes c
       LEFT JOIN servicos_cliente s ON s.cliente_id=c.id AND s.oficina_id=c.oficina_id
       LEFT JOIN usuarios m ON m.id=s.mecanico_id AND m.oficina_id=c.oficina_id AND m.perfil='mecanico'
       LEFT JOIN usuarios r ON r.id=s.profissional_id AND r.oficina_id=c.oficina_id
       WHERE c.id=$1 AND c.oficina_id=$2
       ORDER BY s.criado_em DESC, s.id DESC`,
      [req.params.id, req.usuario.oficina_id],
    );
    if (!rows.length)
      return res.status(404).json({ erro: "Cliente não encontrado." });
    res.set("Cache-Control", "no-store").json({ historico: rows[0].id ? rows : [] });
  });

  app.get("/api/portal", async (req, res) => {
    const u = req.usuario;
    if (u.perfil !== "cliente") return res.sendStatus(403);
    const {
      rows: [cliente],
    } = await db.query(
      `SELECT c.nome,c.veiculo,o.endereco,o.whatsapp_cliente AS whatsapp FROM clientes c
       JOIN oficinas o ON o.id=c.oficina_id JOIN usuarios u ON u.cliente_id=c.id
       WHERE u.id=$1 AND c.oficina_id=$2 AND u.ativo AND u.versao_sessao=$3`,
      [u.id, u.oficina_id, u.versao_sessao],
    );
    if (!cliente) return res.sendStatus(401);
    const { rows: historico } = await db.query(
      `SELECT s.id,s.descricao,s.veiculo,s.criado_em,m.nome AS mecanico,
       CASE WHEN m.ativo AND m.contato_autorizado THEN m.id END AS mecanico_id,
       COALESCE(m.ativo AND m.contato_autorizado,false) AS direto
       FROM servicos_cliente s LEFT JOIN usuarios m ON m.id=s.mecanico_id
       AND m.oficina_id=s.oficina_id AND m.perfil='mecanico'
       WHERE s.cliente_id=(SELECT cliente_id FROM usuarios WHERE id=$1) AND s.oficina_id=$2 ORDER BY s.id DESC`,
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
    const {
      rows: [atual],
    } = await db.query(
      "SELECT senha_hash FROM usuarios WHERE id=$1 AND versao_sessao=$2",
      [u.id, u.versao_sessao],
    );
    if (!atual) return res.sendStatus(401);
    if (await bcrypt.compare(senha, atual.senha_hash))
      return res
        .status(400)
        .json({ erro: "Escolha uma senha diferente da temporária." });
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
    const numero = normalizarWhatsApp(req.body?.numero);
    if (numero === null)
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
      let mecanico = null;
      if (registrar) {
        mecanico =
          req.body.mecanicoId ??
          (req.usuario.perfil === "mecanico" ? req.usuario.id : null);
        if (mecanico !== null) {
          if (
            !/^\d{1,18}$/.test(String(mecanico)) ||
            (req.usuario.perfil === "mecanico" &&
              String(mecanico) !== String(req.usuario.id))
          )
            return res.sendStatus(403);
          const valido = await con.query(
            "SELECT id FROM usuarios WHERE id=$1 AND oficina_id=$2 AND ativo AND perfil='mecanico' FOR SHARE",
            [mecanico, req.usuario.oficina_id],
          );
          if (!valido.rowCount)
            return res
              .status(400)
              .json({ erro: "Selecione um mecânico ativo da oficina." });
        }
      }
      let acesso;
      if (acao === "liberar" || acao === "redefinir") {
        let usuario = conta?.usuario;
        const senha = String(randomInt(10000000, 100000000));
        const hash = await bcrypt.hash(senha, 10);
        if (conta) {
          await con.query(
            "UPDATE usuarios SET senha_hash=$3,ativo=true,deve_trocar_credenciais=true WHERE cliente_id=$1 AND oficina_id=$2",
            [...chaves, hash],
          );
        } else {
          const prefixo = cliente.nome
            .normalize("NFD")
            .toUpperCase()
            .replace(/[^A-Z]/g, "")
            .slice(0, 3)
            .padEnd(3, "X");
          // Reserva a primeira combinação livre, inclusive sob cadastros simultâneos.
          for (let tentativa = 0; tentativa < 5 && !usuario; tentativa++) {
            const { rows } = await con.query(
              `WITH opcoes AS (
                 SELECT $4::text || lpad(((i+$6::int)%1000)::text,3,'0') AS login, i
                 FROM generate_series(0,999) AS i
               )
               INSERT INTO usuarios(cliente_id,oficina_id,nome,usuario,senha_hash,perfil,deve_trocar_credenciais)
               SELECT $1,$2,$3,login,$5,'cliente',true FROM opcoes
               WHERE NOT EXISTS (SELECT 1 FROM usuarios u WHERE u.usuario IS NOT NULL AND lower(u.usuario)=lower(login))
               ORDER BY i LIMIT 1
               ON CONFLICT DO NOTHING RETURNING usuario`,
              [...chaves, cliente.nome, prefixo, hash, randomInt(1000)],
            );
            usuario = rows[0]?.usuario;
          }
          if (!usuario)
            return res.status(409).json({
              erro: "Não há usuário disponível para essas iniciais. Fale com o suporte.",
            });
        }
        acesso = { usuario, senha };
      } else if (acao === "suspender") {
        await con.query(
          "UPDATE usuarios SET ativo=false WHERE cliente_id=$1 AND oficina_id=$2",
          chaves,
        );
      }
      if (registrar)
        await con.query(
          `INSERT INTO servicos_cliente(cliente_id,oficina_id,profissional_id,descricao,veiculo,mecanico_id)
        VALUES($1,$2,$3,$4,$5,$6)`,
          [
            ...chaves,
            req.usuario.id,
            descricao.trim(),
            cliente.veiculo,
            mecanico,
          ],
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
module.exports = { registrarPortal, normalizarWhatsApp };
