const { createHmac } = require("node:crypto");

function configurado(env) {
  return (
    /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(
      env.GOOGLE_MAIL_URL || "",
    ) && (env.EMAIL_SIGNING_KEY || "").length >= 32
  );
}

async function enviarGoogle(
  email,
  token,
  env = process.env,
  requisicao = fetch,
) {
  if (!configurado(env)) throw new Error("Envio pelo Google não configurado.");
  const dados = JSON.stringify({ email, token, instante: Date.now() });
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
module.exports = { configurado, enviarGoogle };
