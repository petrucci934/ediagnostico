import test from "node:test";
import assert from "node:assert/strict";
import { emCentavos, reais, pedidoLicenca } from "../src/mensalidade.js";
import { linkModelo } from "../src/pedidoModelo.js";

test("mensalidade em centavos e pedido de ativação", () => {
  for (const valor of ["49,90","49.90","49,9"]) assert.equal(emCentavos(valor),4990);
  for (const valor of ["0","1.234","-34","0,00","1e2",""]) assert.equal(emCentavos(valor),null);
  assert.equal(reais(4990).replace(/\s/g,""),"R$49,90");
  assert.match(pedidoLicenca(4,5990),/#4.*59,90/);
});
test("pedido de modelo preserva os termos e só abre o contato configurado", () => {
  const url = new URL(linkModelo("https://wa.me/5511999999999","Marca","  Ágil & X+1  "));
  assert.match(url.searchParams.get("text"),/Marca: Marca\nModelo: Ágil & X\+1\n/);
  assert.equal(linkModelo("https://example.org","","X"),"");
  assert.equal(linkModelo("https://wa.me/5511999999999",""," "),"");
});

test("o link do WhatsApp principal leva apenas o texto com a observação", () => {
  const url = new URL(linkModelo("https://wa.me/5511999999999", "Marca", "X+2", "  Freio & motor?  "));
  assert.equal(url.pathname, "/5511999999999");
  assert.deepEqual([...url.searchParams.keys()], ["text"]);
  assert.match(url.searchParams.get("text"), /Modelo: X\+2\nFreio & motor\?\n/);
});
