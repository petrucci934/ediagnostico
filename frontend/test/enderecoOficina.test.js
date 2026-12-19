import {test} from "node:test";
import assert from "node:assert/strict";
import {lerEndereco, gravarEndereco, linhasEndereco} from "../src/enderecoOficina.js";
test("endereço antigo e vazio",()=>{
  assert.deepEqual(linhasEndereco("Ouro Preto"),["Ouro Preto"]);
  assert.deepEqual(linhasEndereco(null),[]);
});
test("o endereço preserva o complemento para o cliente e omite a sala no mapa",()=>{
  const d={rua:"Av. São João",numero:"34",complemento:"Sala 5",bairro:"Centro",cidade:"São Paulo",uf:"SP",cep:"01000-000"};
  const valor=gravarEndereco(d);
  assert.deepEqual(lerEndereco(valor),d);
  assert.equal(linhasEndereco(valor)[0],"Av. São João, 34, Sala 5");
  assert.deepEqual(linhasEndereco(valor,true),["Av. São João, 34","Centro – São Paulo – SP","CEP 01000-000"]);
});
