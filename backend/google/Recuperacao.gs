// Projeto privado do Apps Script. Configure EMAIL_SIGNING_KEY nas propriedades.
function doPost(e) {
  const resposta = ok => ContentService.createTextOutput(JSON.stringify({ok}))
    .setMimeType(ContentService.MimeType.JSON);
  try {
    const chave = PropertiesService.getScriptProperties().getProperty("EMAIL_SIGNING_KEY");
    if (!chave || chave.length < 32 || e.postData.contents.length > 4096) return resposta(false);
    const {dados, assinatura} = JSON.parse(e.postData.contents);
    if (typeof dados !== "string" || typeof assinatura !== "string") return resposta(false);
    const esperado = Utilities.base64Encode(Utilities.computeHmacSha256Signature(dados, chave, Utilities.Charset.UTF_8));
    if (assinatura.length !== esperado.length) return resposta(false);
    let diff = 0;
    for (let i = 0; i < esperado.length; i++) diff |= assinatura.charCodeAt(i) ^ esperado.charCodeAt(i);
    if (diff) return resposta(false);
    const {email, token, instante, assunto, texto, evento} = JSON.parse(dados);
    if (!Number.isSafeInteger(instante) || Math.abs(Date.now()-instante)>120000 ||
        typeof email !== "string" || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email) ||
        !(typeof token === "string" && /^[a-f0-9]{64}$/.test(token) ||
          token === undefined && typeof assunto === "string" && assunto.length <= 100 &&
          !/[\r\n]/.test(assunto) && typeof texto === "string" && texto.length <= 1200)) return resposta(false);
    if (evento !== undefined && (token !== undefined || !/^[a-f0-9]{64}$/.test(evento))) return resposta(false);
    const trava = LockService.getScriptLock();
    if (!trava.tryLock(3000)) return resposta(false);
    try {
      const cache = CacheService.getScriptCache();
      const id = evento && "notificacao:" + evento;
      // Uma nova tentativa assinada pode chegar depois de uma resposta perdida.
      if (id && cache.get(id)) return resposta(true);
      if (cache.get(esperado)) return resposta(false);
      cache.put(esperado, "1", 300);
      if (token) {
        MailApp.sendEmail({
          to: email, name: "E-Diagnóstico", subject: "Redefinir sua senha do E-Diagnóstico",
          body: "Recebemos um pedido para redefinir sua senha. Abra o link em até 30 minutos. Ele só pode ser usado uma vez.\n\nhttps://ediagnostico-api.onrender.com/redefinir-senha#token="+token+"\n\nSe não fez esse pedido, ignore a mensagem. Não compartilhe este link."
        });
      } else {
        MailApp.sendEmail({to: email, name: "E-Diagnóstico", subject: assunto, body: texto});
      }
      if (id) cache.put(id, "1", 21600);
      return resposta(true);
    } finally { trava.releaseLock(); }
  } catch (_) {return resposta(false);}
}
