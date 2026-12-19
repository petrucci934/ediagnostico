// Alias exclusivo do Vite de demonstração. O banco temporário representa um
// único celular, inclusive entre recargas, abas e perfis do navegador.
export function registerPlugin(nome) {
  if (nome !== "Aparelho") throw Error("Plugin indisponível na demonstração");
  return {
    async identificar() {
      const dados = new TextEncoder().encode("edi-demo:celular-local");
      const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", dados));
      return {
        chave: Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(""),
      };
    },
  };
}
