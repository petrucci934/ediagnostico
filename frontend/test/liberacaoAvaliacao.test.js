import test from "node:test";
import assert from "node:assert/strict";
import { linkLiberacaoAvaliacao } from "../src/whatsappUtils.js";

test("solicitação preserva acentos, símbolos e e-mail do administrador", () => {
  const suporte = "https://wa.me/5511999999999";
  const link = new URL(linkLiberacaoAvaliacao(suporte, " Elétrica & Cia #2 ", " ana+loja@example.org "));
  assert.equal(link.origin + link.pathname, suporte);
  assert.deepEqual([...link.searchParams.keys()], ["text"]);
  assert.match(link.searchParams.get("text"), /Oficina: Elétrica & Cia #2\nE-mail do administrador: ana\+loja@example\.org$/);
});

test("não envia dados para destino inválido nem com cadastro incompleto", () => {
  for (const destino of [null, "https://wa.me/123", "https://example.org", "https://wa.me/5511999999999?text=outro"]) {
    assert.equal(linkLiberacaoAvaliacao(destino, "Oficina", "ana@example.org"), "");
  }
  assert.equal(linkLiberacaoAvaliacao("https://wa.me/5511999999999", "Oficina", ""), "");
});
