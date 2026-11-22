export const EVENTO_SESSAO_ENCERRADA = "ediagnostico:sessao-encerrada";

// A leitura local serve apenas para antecipar a expiração; a API valida a assinatura.
export function expiracaoToken(token) {
  try {
    const partes = token.split(".");
    if (partes.length !== 3) return null;
    const payload = JSON.parse(atob(partes[1].replace(/-/g, "+").replace(/_/g, "/")));
    return typeof payload.exp === "number" && Number.isFinite(payload.exp)
      ? payload.exp * 1000
      : null;
  } catch {
    return null;
  }
}

export function respostaEncerraSessao(status, autorizacao, tokenAtual) {
  return status === 401 && Boolean(tokenAtual) && autorizacao === `Bearer ${tokenAtual}`;
}
