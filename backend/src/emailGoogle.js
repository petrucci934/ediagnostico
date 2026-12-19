const { createHmac } = require("node:crypto");

function configurado(env) {
  return (
    /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(
      env.GOOGLE_MAIL_URL || "",
    ) && (env.EMAIL_SIGNING_KEY || "").length >= 32
  );
}

// Com o fluxo comercial habilitado, SMTP só é aceito se escolhido explicitamente.
// Uma chave do Google incompleta nunca deve mudar o remetente silenciosamente.
function usarGoogle(env) {
  return (
    Boolean(env.GOOGLE_MAIL_URL) ||
    (env.EMAIL_OFICINAS === "true" && env.EMAIL_TRANSPORTE !== "smtp")
  );
}

async function enviarGoogle(
  email,
  token,
  env = process.env,
  requisicao = fetch,
) {
  return enviar({ email, token }, env, requisicao);
}

async function enviarMensagem(
  email,
  assunto,
  texto,
  env = process.env,
  requisicao = fetch,
) {
  return enviar({ email, assunto, texto }, env, requisicao);
}

async function enviarNotificacao(email, assunto, texto, evento) {
  return enviar({ email, assunto, texto, evento }, process.env, fetch);
}

async function enviar(conteudo, env, requisicao) {
  if (!configurado(env)) throw new Error("Envio pelo Google não configurado.");
  const dados = JSON.stringify({ ...conteudo, instante: Date.now() });
  const assinatura = createHmac("sha256", env.EMAIL_SIGNING_KEY)
    .update(dados)
    .digest("base64");
  const resposta = await requisicao(env.GOOGLE_MAIL_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ dados, assinatura }),
    signal: AbortSignal.timeout(25000),
  });
  if (!resposta.ok || (await resposta.json()).ok !== true) {
    throw new Error("O Google não confirmou o envio.");
  }
}
module.exports = {
  configurado,
  usarGoogle,
  enviarGoogle,
  enviarMensagem,
  enviarNotificacao,
};
