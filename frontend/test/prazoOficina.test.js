import assert from "node:assert/strict";
import { prazoOficina } from "../src/prazoOficina.js";
for (const [segundos, tempo, avisar] of [
  [86400, "24h 00min restantes", false],
  [10801, "3h 01min restantes", false],
  [10800, "3h 00min restantes", true],
  [1, "0h 01min restantes", true],
]) {
  assert.deepEqual(prazoOficina("avaliacao", segundos), { tempo, avisar });
}
assert.equal(prazoOficina("mensal", 259200).avisar, true);
assert.equal(prazoOficina("mensal", 259201).avisar, false);
