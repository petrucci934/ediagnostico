import test from "node:test";
import assert from "node:assert/strict";
import { referenciasOficina, ehReferencia } from "../src/referenciasOficina.js";

test("a avaliação recebe as mesmas referências da oficina original sem gravar no catálogo", () => {
  const itens = [];
  const valores = referenciasOficina({ oficina_id: 4 }, itens);
  assert.deepEqual(valores, referenciasOficina({ plano: "original" }, []));
  assert.equal(valores.hora, 200);
  assert.equal(valores.individuais.length, 12);
  assert.equal(valores.revisoes.length, 12);
  for (const item of valores.individuais) assert.equal(item.preco, item.minutos * 200 / 60);
  assert.deepEqual(itens, []);
});

test("preços salvos prevalecem sem substituir peças ou serviços comuns de mesmo nome", () => {
  const revisao = { id: 1, tipo: "servico", nome: "Revisão 1", categoria: "Plano de revisões", preco: "0.00" };
  const servico = { id: 2, tipo: "servico", nome: "Ajuste de freios", categoria: "Serviços de referência", preco: "95.50" };
  assert.equal(ehReferencia({ ...revisao, tipo: "peca" }), false);
  assert.equal(ehReferencia({ ...servico, categoria: "Scooter" }), false);
  const tabela = referenciasOficina({ oficina_id: 4 }, [revisao, servico]);
  assert.equal(tabela.revisoes[0].preco, 0);
  assert.equal(tabela.individuais[1].preco, 95.5);
  assert.equal(referenciasOficina({ oficina_id: 1 }, []).revisoes[0].preco, 350);
});
