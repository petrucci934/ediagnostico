const emails = require("./emailsOficina");
const {senhaValida} = require("./segurancaContas");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const texto = (s) => (typeof s === "string" ? s.trim() : "");
const suporte = () =>
  /^\d{12,13}$/.test(process.env.WHATSAPP_LICENCAS || "")
    ? "https://wa.me/" + process.env.WHATSAPP_LICENCAS
    : null;

function validarConta(conta) {
  const { nome, email, usuario, senha } = conta || {};
  return (
    texto(nome) &&
    nome.length <= 160 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(texto(email)) &&
    email.length <= 254 &&
    /^[a-zA-Z0-9._-]{3,80}$/.test(texto(usuario)) &&
    senhaValida(senha)
  );
}

async function acesso(db, id) {
  const {
    rows: [u],
  } = await db.query(
    `SELECT u.versao_sessao,u.id,u.nome,u.usuario,u.email,u.perfil,u.ativo,u.deve_trocar_credenciais,
      o.id oficina_id,o.nome oficina,o.cnpj,o.telefone,o.endereco,o.plano,o.vence_em,o.bloqueada,
      (SELECT centavos FROM assinatura_oficina WHERE id) AS mensalidade,
      EXTRACT(epoch FROM o.vence_em-now())::float8 restante
     FROM usuarios u JOIN oficinas o ON o.id=u.oficina_id WHERE u.id=$1`,
    [id],
  );
  if (!u?.ativo) return null;
  u.superAdmin =
    u.plano === "original" &&
    u.perfil === "admin" &&
    String(u.id) === process.env.SUPER_ADMIN_ID;
  return u;
}

function negarAcesso(u, res) {
  if (!u) {
    res.status(401).json({ erro: "Usuário inexistente ou inativo." });
    return true;
  }
  if (u.bloqueada || (u.restante !== null && u.restante <= 0)) {
    if (u.perfil === "cliente") {
      res.status(402).json({cliente:true,erro:"Acesso indisponível. Entre em contato com sua oficina."});
      return true;
    }
    res
      .status(402)
      .json({
        erro: u.bloqueada
          ? "Acesso suspenso"
          : u.plano === "avaliacao"
            ? "Seu período gratuito terminou"
            : "Sua licença venceu",
        suporte: suporte(),
        oficina: u.oficina_id,
        mensalidade: u.mensalidade,
      });
    return true;
  }
  return false;
}

function registrarOficinas(app, db, autenticar) {
  const enviarPendentes = emails.ativo() ? emails.iniciar(app,db) : null;
  app.post("/api/oficinas", async (req, res) => {
    const { oficina, admin, mecanico } = req.body || {};
    const nome = texto(oficina?.nome);
    const cnpj = texto(oficina?.cnpj).replace(/[.\s/-]/g, "");
    const logo = texto(oficina?.logo);
    if (
      !nome ||
      nome.length > 160 ||
      (cnpj && !/^\d{14}$/.test(cnpj)) ||
      texto(oficina?.telefone).length > 40 ||
      texto(oficina?.endereco).length > 250 ||
      (logo &&
        (logo.length > 60000 ||
          !/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/]+=*$/.test(logo)))
    ) {
      return res
        .status(400)
        .json({
          erro: "Confira os dados da oficina e os 14 dígitos do CNPJ, se informado.",
        });
    }
    if (![admin, mecanico].every(validarConta))
      return res.status(400).json({
        erro: "Confira as duas contas. Use senhas de pelo menos 8 caracteres e até 72 bytes.",
      });
    const aparelho = texto(req.body.aparelho);
    if (!/^[a-f0-9]{64}$/.test(aparelho))
      return res.status(400).json({ erro: "Use o aplicativo Android atualizado para cadastrar sua oficina." });
    const email = texto(admin.email).toLowerCase();
    const codigoInvalido = () => res.status(422).json({confirmarEmail:true,erro:"Código inválido ou expirado. Confira o e-mail ou solicite outro código."});
    const hash = enviarPendentes && await emails.validarCodigo(db,email,aparelho,req.body.codigo);
    if (enviarPendentes && !hash) return codigoInvalido();
    let client;
    try {
      const contas = [admin, mecanico];
      const hashes = await Promise.all(
        contas.map((c) => bcrypt.hash(c.senha, 12)),
      );
      client = await db.connect();
      await client.query("BEGIN");
      const {
        rows: [nova],
      } = await client.query(
        `INSERT INTO oficinas(nome,cnpj,telefone,endereco,logo) VALUES ($1,$2,$3,$4,$5)
         RETURNING id,vence_em`,
        [
          nome,
          cnpj || null,
          texto(oficina.telefone),
          texto(oficina.endereco),
          logo || null,
        ],
      );
      if (hash && !(await emails.consumirCodigo(client,hash))) {
        await client.query("ROLLBACK");
        return codigoInvalido();
      }
      await client.query(
        "INSERT INTO avaliacoes VALUES ($1,chave_email_avaliacao($2))",
        [nova.id, email],
      );
      const registro = await client.query(
        "INSERT INTO aparelhos_avaliacao VALUES (decode($1,'hex'),$2) ON CONFLICT DO NOTHING",
        [aparelho, nova.id],
      );
      const excecao = await client.query(
        "DELETE FROM excecoes_avaliacao WHERE email=chave_email_avaliacao($1) AND expira_em>now()",
        [email],
      );
      if (!registro.rowCount && !excecao.rowCount) {
        await client.query("ROLLBACK");
        return res.status(409).json({
          erro: "Este celular já iniciou uma avaliação. Entre na sua conta ou peça ao suporte a liberação para outra oficina.",
          suporte: suporte(),
        });
      }
      for (const [i, c] of contas.entries()) {
        await client.query(
          `INSERT INTO usuarios(oficina_id,perfil,nome,email,usuario,senha_hash)
           VALUES ($1,$2,$3,$4,$5,$6)`,
          [
            nova.id,
            i ? "mecanico" : "admin",
            texto(c.nome),
            texto(c.email).toLowerCase(),
            texto(c.usuario),
            hashes[i],
          ],
        );
      }
      if (enviarPendentes) await emails.agendar(client,nova.id,"boas_vindas");
      await client.query("COMMIT");
      if(enviarPendentes) void enviarPendentes();
      res.status(201).json(nova);
    } catch (e) {
      if (client) await client.query("ROLLBACK");
      if (e.code === "23505")
        return res
          .status(409)
          .json({
            erro: "CNPJ, usuário ou e-mail já cadastrado. Use dados diferentes nas duas contas ou entre com seu cadastro.",
          });
      res.status(500).json({ erro: "Não foi possível cadastrar a oficina." });
    } finally {
      client?.release();
    }
  });

  app.get("/api/auth/acesso", autenticar, async (req, res) => {
    const usuario = req.usuario;
    if (usuario.perfil === "cliente") {
      const {id,perfil,oficina,deve_trocar_credenciais,restante} = usuario;
      return res.set("Cache-Control","no-store").json({usuario:{id,perfil,oficina,deve_trocar_credenciais,restante}});
    }
    if (usuario.perfil === "mecanico" && !req.query.revalidar) {
      const {rows} = await db.query("SELECT logo FROM oficinas WHERE id=$1",[usuario.oficina_id]);
      usuario.logo = rows[0]?.logo;
    }
    // O player e os links PDF não permitem enviar o cabeçalho Authorization.
    const material = jwt.sign({ uso: "material", versao: usuario.versao_sessao, apk: req.versaoApk.instalada }, process.env.JWT_SECRET, {
      subject: String(usuario.id),
      expiresIn: Math.max(1, Math.min(req.expiracao - Math.floor(Date.now()/1000), Math.ceil(usuario.restante ?? 28800))),
    });
    res
      .set("Cache-Control", "no-store")
      .json({ usuario, material, suporte: suporte() });
  });
  function proprietario(req, res, next) {
    if (!req.usuario.superAdmin) return res.sendStatus(403);
    next();
  }
  app.get("/api/assinatura", async (_req, res) => {
    const { rows } = await db.query("SELECT centavos FROM assinatura_oficina WHERE id");
    res.set("Cache-Control", "no-store").json({...rows[0],confirmarEmail:Boolean(enviarPendentes)});
  });
  app.put("/api/assinatura", autenticar, proprietario, async (req, res) => {
    const { centavos, anterior } = req.body || {};
    const valido = n => Number.isInteger(n) && n > 0 && n <= 99999999;
    if (!valido(centavos) || !valido(anterior))
      return res.status(400).json({ erro: "Informe uma mensalidade válida." });
    const { rows } = await db.query(
      "UPDATE assinatura_oficina SET centavos=$1 WHERE id AND centavos=$2 RETURNING centavos",
      [centavos, anterior],
    );
    if (!rows.length)
      return res.status(409).json({ erro: "O preço mudou. Reabra o painel e confira o valor." });
    res.set("Cache-Control", "no-store").json(rows[0]);
  });
  app.post("/api/licencas/excecoes", autenticar, proprietario, async (req, res) => {
    const email = texto(req.body?.email);
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return res.status(400).json({ erro: "Confira o e-mail do administrador." });
    await db.query(
      `INSERT INTO excecoes_avaliacao VALUES (chave_email_avaliacao($1),$2,now()+interval '1 hour')
       ON CONFLICT (email) DO UPDATE SET expira_em=excluded.expira_em, autorizado_por=excluded.autorizado_por`,
      [email, req.usuario.id],
    );
    res.sendStatus(204);
  });
  app.get("/api/licencas", autenticar, proprietario, async (_req, res) => {
    const { rows } =
      await db.query(`SELECT o.id,o.nome,o.telefone,o.vence_em,o.plano,o.bloqueada,
      o.vence_em<=now() vencida,u.email FROM oficinas o JOIN usuarios u ON u.oficina_id=o.id
      WHERE o.plano <> 'original' AND u.perfil='admin' ORDER BY o.id DESC`);
    res.json(rows);
  });
  app.delete("/api/licencas/:id", autenticar, proprietario, async (req, res) => {
    const { id } = req.params;
    const nome = texto(req.body?.nome);
    if (!/^\d{1,18}$/.test(id) || !nome) return res.sendStatus(400);
    const client = await db.connect();
    try {
      await client.query("BEGIN");
      const { rows: [oficina] } = await client.query(
        `SELECT nome FROM oficinas o WHERE id=$1 AND plano <> 'original'
         AND EXISTS (SELECT 1 FROM usuarios WHERE oficina_id=o.id AND perfil='admin')
         FOR UPDATE`, [id],
      );
      if (!oficina || oficina.nome !== nome) {
        await client.query("ROLLBACK");
        return res.sendStatus(oficina ? 409 : 404);
      }
      if (enviarPendentes) await client.query("DELETE FROM emails_oficina WHERE oficina_id=$1",[id]);
      // As revisões de testes, serviços e tokens são removidos pelas FKs em cascata.
      for (const tabela of ["technical_tests", "clientes", "atendimentos", "catalogo_oficina", "whatsapp_contatos", "usuarios"]) {
        await client.query("DELETE FROM " + tabela + " WHERE oficina_id=$1", [id]);
      }
      // As chaves de avaliação do e-mail e do aparelho continuam vinculadas
      // a um registro sem dados de contato, sem usuários e sem acesso.
      await client.query(
        `UPDATE oficinas SET nome='Oficina excluída', cnpj=NULL, telefone=NULL,
         endereco=NULL, logo=NULL, whatsapp_cliente=NULL, bloqueada=true,
         vence_em=now() WHERE id=$1`, [id],
      );
      await client.query("COMMIT");
      return res.sendStatus(204);
    } catch {
      await client.query("ROLLBACK");
      return res.status(500).json({ erro: "Não foi possível excluir a oficina." });
    } finally {
      client.release();
    }
  });
  app.patch("/api/licencas/:id", autenticar, proprietario, async (req, res) => {
    const comandos = new Map([
      [
        "renovar",
        "plano='mensal',bloqueada=false,vence_em=greatest(vence_em,now()) + interval '1 month'",
      ],
      ["prorrogar", "vence_em=greatest(vence_em,now()) + interval '24 hours'"],
      ["bloquear", "bloqueada=true"],
      ["desbloquear", "bloqueada=false"],
    ]);
    const comando = comandos.get(req.body?.acao);
    if (!comando || !/^\d{1,18}$/.test(req.params.id))
      return res.sendStatus(400);
    const pagamento = enviarPendentes && req.body.acao === "renovar";
    const sql = `UPDATE oficinas SET ${comando} WHERE id=$1 AND plano <> 'original' AND EXISTS (SELECT 1 FROM usuarios WHERE oficina_id=$1 AND perfil='admin') RETURNING id,vence_em,bloqueada`;
    const result = await db.query(pagamento ? `WITH renovada AS (${sql}), aviso AS (
      INSERT INTO emails_oficina(oficina_id,tipo,vencimento)
      SELECT id,'pagamento',vence_em FROM renovada
    ) SELECT * FROM renovada` : sql,[req.params.id]);
    if (pagamento) void enviarPendentes();
    if (!result.rowCount) return res.sendStatus(404);
    res.json(result.rows[0]);
  });
}
module.exports = { registrarOficinas, acesso, negarAcesso };
