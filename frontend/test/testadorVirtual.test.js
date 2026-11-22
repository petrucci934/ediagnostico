import assert from "node:assert/strict";
import { leituraAcelerador } from "../src/testadorVirtual.js";
assert.equal(leituraAcelerador(false, 100, "normal").ativo, false);
assert.equal(leituraAcelerador(false, 100, "normal").brilho, 0);
assert.equal(leituraAcelerador(true, 0, "normal").brilho, 0.12);
assert.equal(leituraAcelerador(true, 100, "normal").brilho, 1);
assert.equal(
  leituraAcelerador(true, 0, "travado").brilho,
  leituraAcelerador(true, 100, "travado").brilho,
);
assert.equal(leituraAcelerador(true, 200, "normal").brilho, 1);
assert.equal(leituraAcelerador(true, -1, "normal").brilho, 0.12);
assert.equal(leituraAcelerador(false, 50, "travado").brilho, 0);

const { ledsTestador, exerciciosTestador } = await import('../src/testadorVirtual.js');
for (const teste of Object.keys(exerciciosTestador)) {
  assert.deepEqual(ledsTestador({teste,ligado:false,valor:100,movimento:true,externa:true}), Array(15).fill(0));
  assert.equal(ledsTestador({teste,ligado:true})[12],1);
}
const hallVistos = new Set();
for (let valor=0; valor<360; valor+=60) {
  const leds=ledsTestador({teste:'hallMotor',ligado:true,valor});
  leds.slice(6,9).forEach((on,i)=>{if(on)hallVistos.add(i);});
  assert.equal(ledsTestador({teste:'hallMotor',ligado:true,valor,cenario:'falha'})[7],0);
}
assert.equal(hallVistos.size,3);
assert.deepEqual(ledsTestador({teste:'fasesMotor',ligado:true,movimento:false}).slice(9,12),[0,0,0]);
assert.ok(ledsTestador({teste:'fasesMotor',ligado:true,movimento:true}).slice(9,12).some(Boolean));
for(let valor=0;valor<360;valor+=60) assert.equal(ledsTestador({teste:'fasesMotor',ligado:true,movimento:true,valor,cenario:'falha'})[10],0);
const controladoraVistos=new Set();
for(let passo=0;passo<6;passo++) {
  const leds=ledsTestador({teste:'fasesControladora',ligado:true,externa:true,movimento:true,valor:80,passo});
  leds.slice(0,6).forEach((on,i)=>{if(on)controladoraVistos.add(i);});
  const falha=ledsTestador({teste:'fasesControladora',ligado:true,externa:true,movimento:true,valor:80,passo,cenario:'falha'});
  assert.equal(falha[1],0);assert.equal(falha[4],0);
}
assert.equal(controladoraVistos.size,6);
assert.deepEqual(ledsTestador({teste:'fasesControladora',ligado:true,movimento:true,valor:80}).slice(0,6),[0,0,0,0,0,0]);
assert.equal(ledsTestador({teste:'hallControladora',ligado:true,externa:true})[14],1);
assert.equal(ledsTestador({teste:'hallControladora',ligado:true,externa:false})[14],0);
assert.equal(ledsTestador({teste:'hallControladora',ligado:true,externa:true,cenario:'falha'})[14],0);
assert.deepEqual(ledsTestador({teste:'hallControladora',ligado:true,externa:true}).slice(6,9),[0,0,0]);
assert.equal(ledsTestador({teste:'freio',ligado:true,valor:0})[13],0);
assert.equal(ledsTestador({teste:'freio',ligado:true,valor:100})[13],1);
assert.equal(ledsTestador({teste:'freio',ligado:true,valor:100,cenario:'falha'})[13],0);
const ace0=ledsTestador({teste:'acelerador',ligado:true,valor:0});
const ace100=ledsTestador({teste:'acelerador',ligado:true,valor:100});
assert.ok(ace0[13]<ace100[13]);assert.equal(ace0[12],ace100[12]);
