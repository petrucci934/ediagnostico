"use strict";
const token = new URLSearchParams(
  location.hash.slice(1) || location.search,
).get("token");
history.replaceState(null, "", location.pathname);
window.addEventListener("hashchange", () => {
  if (location.hash.startsWith("#token=")) location.reload();
});
const form = document.querySelector("form");
const estado = document.querySelector("#estado");
const erro = document.querySelector("#erro");
const nova = document.querySelector("#nova");
const repetir = document.querySelector("#repetir");
const botao = document.querySelector("button");
const invalido =
  "Link inválido ou expirado. Solicite um novo link no aplicativo.";
if (/^[a-f0-9]{64}$/.test(token || "")) {
  form.hidden = false;
  estado.textContent =
    "O link vale por 30 minutos e só pode ser usado uma vez.";
} else {
  estado.textContent = invalido;
}
document.querySelector("#mostrar").addEventListener("change", (evento) => {
  nova.type = repetir.type = evento.target.checked ? "text" : "password";
});
form.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  if (botao.disabled) return;
  erro.textContent = "";
  if (nova.value !== repetir.value) {
    erro.textContent = "As senhas não coincidem.";
    repetir.focus();
    return;
  }
  if (
    Array.from(nova.value).length < 12 ||
    new TextEncoder().encode(nova.value).length > 72
  ) {
    erro.textContent =
      "Use pelo menos 12 caracteres e até 72 bytes. Alguns símbolos ocupam mais de um byte.";
    return;
  }
  botao.disabled = true;
  botao.textContent = "Salvando…";
  try {
    const resposta = await fetch("/api/auth/redefinir-senha", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, senha: nova.value }),
    });
    if (!resposta.ok && resposta.status !== 400) throw new Error();
    form.reset();
    form.hidden = true;
    document.querySelector("h1").textContent = resposta.ok
      ? "Senha atualizada"
      : "Verifique o link";
    estado.textContent = resposta.ok
      ? "Volte ao E-Diagnóstico e entre com a nova senha."
      : invalido;
  } catch {
    erro.textContent =
      "Não foi possível confirmar a alteração. Confira sua conexão e tente novamente.";
  } finally {
    botao.disabled = false;
    botao.textContent = "Salvar nova senha";
  }
});
