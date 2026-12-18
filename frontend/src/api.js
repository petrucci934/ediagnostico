import { EVENTO_SESSAO_ENCERRADA, respostaEncerraSessao } from "./sessao.js";

const API_URL = import.meta.env?.VITE_API_URL || "";

let sessao;
export function usarSessao(dados) {
  sessao = dados;
}
const fetchOriginal = globalThis.fetch.bind(globalThis);

export function urlMaterial(caminho) {
  return `${API_URL.replace(/\/+$/, "")}/api/biblioteca/arquivos/conteudo?caminho=${encodeURIComponent(caminho)}&material=${encodeURIComponent(sessao?.material || "")}`;
}

export async function apiFetch(url, options = {}) {
  const destino =
    typeof url === "string" && url.startsWith("/api/")
      ? `${API_URL}${url}`
      : url;

  if (sessao && typeof url === "string" && url.startsWith("/api/")) {
    const headers = new Headers(options.headers);
    if (!headers.has("Authorization"))
      headers.set("Authorization", "Bearer " + sessao.token);
    options = { ...options, headers };
  }
  const resposta = await fetchOriginal(destino, options);
  const endereco = typeof url === "string" ? url : url?.url;
  // Só respostas da nossa API e do token ainda em uso encerram a sessão.
  const nossaApi =
    typeof endereco === "string" &&
    (endereco.startsWith("/api/") ||
      (API_URL && endereco.startsWith(`${API_URL.replace(/\/+$/, "")}/api/`)));
  if (nossaApi && resposta.status === 426) {
    const dados = await resposta.clone().json().catch(() => null);
    if (dados?.minima) window.dispatchEvent(new CustomEvent("atualizacao-apk", { detail: dados }));
  }
  if (nossaApi && !endereco.split("?")[0].endsWith("/auth/login")) {
    const autorizacao = new Headers(options.headers ?? url?.headers).get(
      "Authorization",
    );
    let tokenAtual;
    try {
      tokenAtual = localStorage.getItem("ediagnostico-token");
    } catch {
      /* Sem armazenamento, a sessão não é persistida. */
    }
    if (
      resposta.status === 402 &&
      tokenAtual &&
      autorizacao === "Bearer " + tokenAtual
    ) {
      window.dispatchEvent(
        new CustomEvent("oficina-bloqueada", {
          detail: await resposta.clone().json(),
        }),
      );
    }
    if (respostaEncerraSessao(resposta.status, autorizacao, tokenAtual)) {
      window.dispatchEvent(
        new CustomEvent(EVENTO_SESSAO_ENCERRADA, { detail: tokenAtual }),
      );
    }
  }
  return resposta;
}

export function configurarApi() {
  globalThis.fetch = (url, options) => apiFetch(url, options);
}
