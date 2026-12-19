const crypto = require("node:crypto");
const nodemailer = require("nodemailer");
const google = require("./emailGoogle");

const ativo = () => process.env.EMAIL_OFICINAS === "true";
const data = (valor) =>
  new Date(valor).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    dateStyle: "short",
    timeStyle: "short",
  }) + " (horário de Brasília)";
const valido = (email) =>
  typeof email === "string" &&
  email.length <= 254 &&
  /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email);

async function enviar(email, assunto, texto, evento) {
  if (!valido(email)) throw Error("Endereço inválido");
  const env = process.env;
  if (google.usarGoogle(env)) {
    if (evento) return google.enviarNotificacao(email, assunto, texto, evento);
    return google.enviarMensagem(email, assunto, texto);
  }
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS || !env.SMTP_PORT)
    throw Error("SMTP incompleto");
  const transporte = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: Number(env.SMTP_PORT),
    secure: env.SMTP_SECURE === "true",
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    connectionTimeout: 10000,
    socketTimeout: 20000,
  });
  await transporte.sendMail({
    from: env.SMTP_USER,
    to: email,
    subject: assunto,
    text: texto,
  });
}

function assinatura(email, aparelho, codigo) {
  return crypto
    .createHmac("sha256", process.env.JWT_SECRET)
    .update(JSON.stringify(["cadastro", email, aparelho, codigo]))
    .digest();
}

function emissorCodigo(db, contexto) {
  const limites = new Map();
  return async (req, res) => {
    const valor = req.body?.email;
    const aparelho = contexto ? contexto(req.usuario) : req.body?.aparelho;
    const email = typeof valor === "string" ? valor.trim().toLowerCase() : "";
    if (!valido(email) || (!contexto && !/^[a-f0-9]{64}$/.test(aparelho)))
      return res.status(400).json({ erro: "Confira o e-mail e o aparelho." });
    const agora = Date.now();
    for (const [k, v] of limites) if (v.ate <= agora) limites.delete(k);
    const chaves = ["ip:" + req.ip, "celular:" + aparelho];
    if (chaves.some((k) => limites.get(k)?.total >= 10))
      return res
        .status(429)
        .json({ erro: "Limite de solicitações atingido. Aguarde 15 minutos." });
    const codigo = crypto.randomInt(1000000).toString().padStart(6, "0");
    const hash = assinatura(email, aparelho, codigo);
    try {
      await db.query(
        "DELETE FROM codigos_oficina WHERE criado_em < now()-interval '10 minutes'",
      );
      const gravado = await db.query(
        `INSERT INTO codigos_oficina(email_hash,codigo_hash)
        VALUES(chave_email_avaliacao($1),$2)
        ON CONFLICT(email_hash) DO UPDATE SET codigo_hash=excluded.codigo_hash,criado_em=now(),tentativas=0
        WHERE codigos_oficina.criado_em <= now()-interval '60 seconds'`,
        [email, hash],
      );
      if (!gravado.rowCount)
        return res.status(429).json({
          erro: "Já enviamos um código. Aguarde um minuto antes de solicitar outro.",
        });
      for (const k of chaves) {
        const v = limites.get(k) || { total: 0, ate: agora + 900000 };
        v.total++;
        limites.set(k, v);
      }
      await enviar(
        email,
        "Confirme seu e-mail · E-Diagnóstico",
        "Seu código de confirmação é " +
          codigo +
          ".\n\nDigite-o no aplicativo em até 10 minutos. Não compartilhe o código. Se você não fez essa solicitação, ignore esta mensagem.",
      );
      return res.status(200).json({ enviado: true });
    } catch {
      await db
        .query("DELETE FROM codigos_oficina WHERE codigo_hash=$1", [hash])
        .catch(() => {});
      return res
        .status(503)
        .json({ erro: "Não foi possível enviar o código. Tente novamente." });
    }
  };
}

async function validarCodigo(db, email, aparelho, codigo) {
  if (!valido(email) || typeof codigo !== "string" || !/^\d{6}$/.test(codigo))
    return null;
  const hash = assinatura(email, aparelho, codigo);
  const r = await db.query(
    `UPDATE codigos_oficina SET tentativas=tentativas+1
    WHERE email_hash=chave_email_avaliacao($1) AND tentativas<5
    AND criado_em>now()-interval '10 minutes' RETURNING codigo_hash=$2 AS valido`,
    [email, hash],
  );
  return r.rows[0]?.valido ? hash : null;
}

async function consumirCodigo(client, hash) {
  const r = await client.query(
    "DELETE FROM codigos_oficina WHERE codigo_hash=$1 AND criado_em>now()-interval '10 minutes'",
    [hash],
  );
  return r.rowCount === 1;
}

async function agendar(client, id, tipo) {
  await client.query(
    `INSERT INTO emails_oficina(oficina_id,tipo,vencimento) SELECT id,$2,vence_em FROM oficinas WHERE id=$1
    ON CONFLICT DO NOTHING`,
    [id, tipo],
  );
}

function mensagem(item) {
  const oficina = "Oficina #" + item.oficina_id + " · " + item.nome;
  const fim = data(item.vencimento);
  if (item.tipo === "boas_vindas")
    return [
      "Boas-vindas ao E-Diagnóstico",
      oficina +
        "\n\nSeu e-mail foi confirmado. Sua avaliação gratuita de 24 horas começou em " +
        data(item.criada_em) +
        " e termina em " +
        fim +
        ". Entre com o administrador cadastrado e abra o Guia de primeiro acesso. Não há cobrança automática.",
    ];
  if (item.tipo === "aviso")
    return [
      "Sua avaliação termina em breve · E-Diagnóstico",
      oficina +
        "\n\nSua avaliação termina em " +
        fim +
        ". Para continuar, abra o aplicativo e escolha Ativar pelo WhatsApp. Seus dados serão preservados após o vencimento.",
    ];
  return [
    "Pagamento confirmado · E-Diagnóstico",
    oficina +
      "\n\nRecebemos a confirmação do pagamento. A licença mensal foi renovada. Próximo vencimento em " +
      fim +
      ". Volte ao aplicativo e toque em Verificar liberação ou entre novamente.",
  ];
}

async function processar(db) {
  await db.query(`INSERT INTO emails_oficina(oficina_id,tipo,vencimento)
    SELECT id,'aviso',vence_em FROM oficinas WHERE plano='avaliacao' AND NOT bloqueada
    AND vence_em>now() AND vence_em<=now()+interval '2 hours' ON CONFLICT DO NOTHING`);
  for (let i = 0; i < 25; i++) {
    const {
      rows: [item],
    } = await db.query(`WITH pendente AS (
      SELECT e.id, o.nome,o.criada_em,u.email FROM emails_oficina e JOIN oficinas o ON o.id=e.oficina_id
      JOIN usuarios u ON u.oficina_id=o.id AND u.perfil='admin' AND u.ativo
      WHERE e.enviado_em IS NULL AND e.proxima<=now() AND e.tentativas<6 AND NOT o.bloqueada
      AND e.vencimento=o.vence_em AND o.vence_em>now()
      AND ((e.tipo='pagamento')=(o.plano='mensal'))
      ORDER BY e.id LIMIT 1 FOR UPDATE OF e SKIP LOCKED)
      UPDATE emails_oficina e SET proxima=now()+interval '2 minutes', tentativas=tentativas+1
      FROM pendente p WHERE e.id=p.id RETURNING e.*,p.nome,p.email,p.criada_em`);
    if (!item) break;
    try {
      // A assinatura da requisição muda a cada tentativa. O evento continua
      // igual se o Google enviar a mensagem e a resposta se perder no caminho.
      const evento = crypto
        .createHash("sha256")
        .update(
          JSON.stringify([
            item.id,
            item.oficina_id,
            item.tipo,
            item.vencimento,
            item.email,
          ]),
        )
        .digest("hex");
      await enviar(item.email, ...mensagem(item), evento);
      await db.query("UPDATE emails_oficina SET enviado_em=now() WHERE id=$1", [
        item.id,
      ]);
    } catch {
      console.error("Falha ao enviar notificação de oficina", item.id);
    }
  }
}

function verificarConfiguracao(env) {
  if (!env.JWT_SECRET)
    throw Error("Configure JWT_SECRET antes de ativar os e-mails.");
  if (google.usarGoogle(env)) {
    if (!google.configurado(env))
      throw Error(
        "Configure GOOGLE_MAIL_URL e EMAIL_SIGNING_KEY antes de ativar os e-mails.",
      );
  } else if (
    !["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS", "FRONTEND_URL"].every(
      (k) => env[k],
    )
  ) {
    throw Error("O transporte SMTP precisa das credenciais e de FRONTEND_URL.");
  }
}

function iniciar(app, db) {
  verificarConfiguracao(process.env);
  app.post("/api/oficinas/codigo", emissorCodigo(db));
  let andamento = false,
    repetir = false;
  const executar = async () => {
    if (andamento) {
      repetir = true;
      return;
    }
    andamento = true;
    try {
      do {
        repetir = false;
        await processar(db);
      } while (repetir);
    } catch (e) {
      console.error("Falha na fila de e-mails", e.code);
    } finally {
      andamento = false;
    }
  };
  setInterval(executar, 60000).unref();
  executar();
  return executar;
}
module.exports = {
  emissorCodigo, valido,
  ativo,
  verificarConfiguracao,
  iniciar,
  validarCodigo,
  consumirCodigo,
  agendar,
  processar,
  mensagem,
};
