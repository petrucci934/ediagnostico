const bcrypt = require("bcryptjs");
const emails = require("./emailsOficina");
const { verificarLogin, senhaValida } = require("./segurancaContas");
const { normalizarWhatsApp } = require("./portalCliente");
const texto = (v) => (typeof v === "string" ? v.trim() : "");
const contexto = (u) => `alteracao:${u.oficina_id}:${u.id}:${u.versao_sessao}`;
const rota = "/api/admin/minha-oficina";

module.exports = function registrar(app, db) {
  const enviar = emails.emissorCodigo(db, contexto);
  app.get(rota, async (req, res) => {
    const u = req.usuario;
    const {
      rows: [oficina],
    } = await db.query(
      "SELECT nome AS oficina,cnpj,telefone,endereco,whatsapp_cliente AS whatsapp,logo FROM oficinas WHERE id=$1",
      [u.oficina_id],
    );
    res.json({
      ...oficina,
      nome: u.nome,
      usuario: u.usuario,
      email: u.email,
      confirmacao: emails.ativo(),
    });
  });

  async function confirmar(req, res, next) {
    const u = req.usuario;
    const senha = req.body?.atual;
    if (!senhaValida(senha))
      return res.status(400).json({ erro: "Informe a senha atual." });
    const {
      rows: [conta],
    } = await db.query(
      "SELECT id,senha_hash,versao_sessao FROM usuarios WHERE id=$1 AND oficina_id=$2 AND perfil='admin' AND ativo AND versao_sessao=$3",
      [u.id, u.oficina_id, u.versao_sessao],
    );
    const resultado = await verificarLogin(db, conta, senha);
    if (resultado === "aguardar")
      return res
        .status(429)
        .json({ erro: "Aguarde 5 minutos antes de tentar novamente." });
    if (resultado !== "ok")
      return res.status(403).json({ erro: "Senha atual incorreta." });
    next();
  }
  app.post(rota + "/codigo", confirmar, (req, res) => {
    if (!emails.ativo())
      return res
        .status(503)
        .json({ erro: "Envio de códigos desativado neste ambiente." });
    return enviar(req, res);
  });

  app.put(rota, confirmar, async (req, res) => {
    const u = req.usuario,
      b = req.body;
    const oficina = texto(b.oficina),
      nome = texto(b.nome),
      usuario = texto(b.usuario);
    const email = texto(b.email).toLowerCase(),
      logo = texto(b.logo);
    const cnpj = texto(b.cnpj).replace(/[.\s/-]/g, "");
    const telefone = texto(b.telefone),
      endereco = texto(b.endereco);
    const whatsapp = normalizarWhatsApp(b.whatsapp ?? "");
    if (
      !nome ||
      nome.length > 160 ||
      !oficina ||
      oficina.length > 160 ||
      !emails.valido(email) ||
      !/^[a-zA-Z0-9._-]{1,80}$/.test(usuario) ||
      telefone.length > 40 ||
      endereco.length > 250 ||
      (cnpj && !/^\d{14}$/.test(cnpj)) ||
      (logo &&
        (logo.length > 60000 ||
          !/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/]+=*$/.test(logo)))
    )
      return res
        .status(400)
        .json({ erro: "Confira nome, login, e-mail, CNPJ e logotipo." });
    if (whatsapp === null)
      return res.status(400).json({ erro: "Informe o WhatsApp com DDD." });
    if (b.senha && !senhaValida(b.senha))
      return res
        .status(400)
        .json({
          erro: "A nova senha deve ter pelo menos 8 caracteres e até 72 bytes.",
        });
    const mudouEmail = email !== u.email.toLowerCase();
    let codigo;
    if (mudouEmail) {
      if (!emails.ativo())
        return res
          .status(503)
          .json({ erro: "Envio de códigos desativado neste ambiente." });
      codigo = await emails.validarCodigo(db, email, contexto(u), b.codigo);
      if (!codigo)
        return res
          .status(400)
          .json({
            erro: "Código inválido ou expirado. Confira o novo e-mail.",
          });
    }
    const hash = b.senha ? await bcrypt.hash(b.senha, 12) : null;
    const client = await db.connect();
    try {
      await client.query("BEGIN");
      const {
        rows: [conta],
      } = await client.query(
        `UPDATE usuarios SET nome=$1,usuario=$2,email=$3,senha_hash=coalesce($4,senha_hash)
         WHERE id=$5 AND oficina_id=$6 AND perfil='admin' AND ativo AND versao_sessao=$7 RETURNING versao_sessao`,
        [nome, usuario, email, hash, u.id, u.oficina_id, u.versao_sessao],
      );
      if (
        !conta ||
        (codigo && !(await emails.consumirCodigo(client, codigo)))
      ) {
        await client.query("ROLLBACK");
        return res
          .status(409)
          .json({ erro: "Conta ou código alterado. Recarregue a página." });
      }
      await client.query(
        `UPDATE oficinas SET nome=$1,cnpj=$2,telefone=$3,endereco=$4,whatsapp_cliente=$5,logo=$6 WHERE id=$7`,
        [
          oficina,
          cnpj || null,
          telefone || null,
          endereco || null,
          whatsapp || null,
          logo || null,
          u.oficina_id,
        ],
      );
      await client.query("COMMIT");
      res.json({ entrar: conta.versao_sessao !== u.versao_sessao });
    } catch (e) {
      await client.query("ROLLBACK");
      if (e.code === "23505")
        return res
          .status(409)
          .json({ erro: "Login, e-mail ou CNPJ já cadastrado." });
      throw e;
    } finally {
      client.release();
    }
  });
};
