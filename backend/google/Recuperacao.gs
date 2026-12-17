// Projeto privado do Apps Script. Configure EMAIL_SIGNING_KEY nas propriedades.
function doPost(e) {
  const resposta = ok => ContentService.createTextOutput(JSON.stringify({ok}))
    .setMimeType(ContentService.MimeType.JSON);
  try {
    const chave = PropertiesService.getScriptProperties().getProperty("EMAIL_SIGNING_KEY");
    if (!chave || chave.length < 32 || e.postData.contents.length > 2048) return resposta(false);
    const {dados, assinatura} = JSON.parse(e.postData.contents);
    if (typeof dados !== "string" || typeof assinatura !== "string") return resposta(false);
    const esperado = Utilities.base64Encode(Utilities.computeHmacSha256Signature(dados, chave, Utilities.Charset.UTF_8));
    if (assinatura.length !== esperado.length) return resposta(false);
    let diff = 0;
    for (let i = 0; i < esperado.length; i++) diff |= assinatura.charCodeAt(i) ^ esperado.charCodeAt(i);
    if (diff) return resposta(false);
    const {email, token, instante} = JSON.parse(dados);
    if (!Number.isSafeInteger(instante) || Math.abs(Date.now()-instante)>120000 ||
        typeof email !== "string" || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email) ||
        !/^[a-f0-9]{64}$/.test(token)) return resposta(false);
    const trava = LockService.getScriptLock();
    if (!trava.tryLock(3000)) return resposta(false);
    try {
      const cache = CacheService.getScriptCache();
      if (cache.get(esperado)) return resposta(false);
      cache.put(esperado, "1", 300);
    } finally { trava.releaseLock(); }
    MailApp.sendEmail({
      to: email, name: "E-Diagnóstico", subject: "Redefinir sua senha do E-Diagnóstico",
      body: "Recebemos um pedido para redefinir sua senha. Abra o link em até 30 minutos. Ele só pode ser usado uma vez.\n\nhttps://ediagnostico-api.onrender.com/redefinir-senha#token="+token+"\n\nSe não fez esse pedido, ignore a mensagem. Não compartilhe este link."
    });
    return resposta(true);
  } catch (_) {return resposta(false);}
}
