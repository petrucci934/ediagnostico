export function emCentavos(texto) {
  const partes = /^(\d{1,6})(?:[,.](\d{1,2}))?$/.exec(texto.trim());
  if (!partes) return null;
  return Number(partes[1]) * 100 + Number((partes[2] || "").padEnd(2, "0")) || null;
}

export function reais(centavos) {
  if (!Number.isInteger(centavos) || centavos < 1) return "";
  return (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function pedidoLicenca(id, centavos) {
  const valor = reais(centavos);
  return "Quero ativar ou renovar a assinatura mensal da oficina #" + id +
    (valor ? " por " + valor : "") + ". Pode enviar os dados para o Pix?";
}
