export function linkModelo(suporte, marca, modelo, observacao = "") {
  if (!/^https:\/\/wa\.me\/\d{12,13}$/.test(suporte) || !modelo.trim())
    return "";
  const mensagem = [
    "Olá! Gostaria de solicitar a inclusão de um modelo no catálogo do E-Diagnóstico.",
    marca && "Marca: " + marca.trim(),
    "Modelo: " + modelo.trim(),
    observacao.trim(),
    "Fotos para análise: etiqueta da controladora, motor com as inscrições e, se possível, veículo inteiro.",
  ]
    .filter(Boolean)
    .join("\n");
  return suporte + "?text=" + encodeURIComponent(mensagem);
}
