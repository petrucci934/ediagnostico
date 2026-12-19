export function criarLinkWhatsApp(telefone, mensagem, userAgent = "") {
  const celular = /Android|iPhone|iPad|iPod|Mobile/i.test(userAgent);
  const numero = String(telefone).replace(/\D/g, "");
  const texto = encodeURIComponent(mensagem);
  return celular
    ? `https://wa.me/${numero}?text=${texto}`
    : `https://web.whatsapp.com/send?phone=${numero}&text=${texto}`;
}

export function linkLiberacaoAvaliacao(suporte, nomeOficina, emailAdmin) {
  if (!/^https:\/\/wa\.me\/\d{12,13}$/.test(suporte)) return "";
  const nome = nomeOficina?.trim();
  const email = emailAdmin?.trim();
  if (!nome || !email) return "";
  const mensagem = [
    "Olá! Este celular já foi usado em uma avaliação do E-Diagnóstico.",
    "Poderia liberar uma avaliação de 24 horas para esta oficina?",
    "Oficina: " + nome,
    "E-mail do administrador: " + email,
  ].join("\n");
  return suporte + "?text=" + encodeURIComponent(mensagem);
}
