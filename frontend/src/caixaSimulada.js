export function caixaSimulada() {
  return import.meta.env.DEV && typeof window.abrirEmailsDemo === "function";
}
