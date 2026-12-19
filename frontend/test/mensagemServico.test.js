import test from "node:test";
import assert from "node:assert/strict";
import { contatosDaTabela, mensagemServico, mensagemPedido, chaveServico } from "../src/mensagemServico.js";

test("a mensagem usa o veículo atual, prazo e valor da revisão escolhida", () => {
  const texto = mensagemServico(
    { nome: "Ana", veiculo: "Moto X" },
    { nome: "Revisão 2", prazo: "5º mês", preco: "236.75" },
  );
  assert.match(texto, /Revisão 2 \(5º mês\) para Moto X/);
  assert.match(texto, /R\$\s236,75/);
});

test("um serviço sem prazo e sem veículo usa apenas os dados informados", () => {
  const texto = mensagemServico({ nome: "Ana" }, { nome: "Freios", preco: 0 });
  assert.match(texto, /interesse em Freios\./);
  assert.match(texto, /R\$\s0,00/);
  assert.doesNotMatch(texto, /undefined|null/);
});

test("mostra só o último serviço de cada mecânico autorizado, mesmo com nomes iguais", () => {
  const historico = [2,1,2,3].map((mecanico_id,id)=>({
    id, mecanico_id, mecanico:"João", direto:mecanico_id!==3,
  }));
  assert.deepEqual(contatosDaTabela(historico).map(s=>s.id),[0,1]);
  assert.deepEqual(contatosDaTabela([]),[]);
});

test("reúne serviços e revisões com o total estimado em uma mensagem", () => {
  const item = { id: 1, nome: "Freios", preco: "50.10" };
  assert.notEqual(chaveServico(item), chaveServico({ ...item, id: 2 }));
  const texto = mensagemPedido({ nome: "Ana" }, [
    item,
    { nome: "Revisão 1", prazo: "3º mês", preco: 100.25 },
  ]);
  assert.match(texto, /Freios — R\$\s50,10/);
  assert.match(texto, /Revisão 1 \(3º mês\)/);
  assert.match(texto, /Total estimado: R\$\s150,35/);
});
