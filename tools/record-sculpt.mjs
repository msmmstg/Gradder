// Records src/sculpt.js + src/details.js behaviour into crates/ragdoll-core/tests/fixtures/sculpt.json.
import fs from 'node:fs';
import { clay, roughIn, sculpt } from '../src/sculpt.js';
import { detailBrushes } from '../src/details.js';

const SHAPE = {
  head: [[-0.15, 0.03, 0.03], [-0.12, 0.06, 0.07, 0.01], [-0.05, 0.1, 0.11], [0.02, 0.125, 0.13], [0.09, 0.128, 0.13], [0.14, 0.09, 0.095], [0.15, 0.04, 0.04]],
  torso: [[-0.25, 0.15, 0.09], [-0.17, 0.16, 0.095], [-0.07, 0.165, 0.1], [0.06, 0.2, 0.12], [0.17, 0.235, 0.11], [0.23, 0.2, 0.085], [0.28, 0.1, 0.07], [0.31, 0.055, 0.055], [0.4, 0.052, 0.052]],
  upperArm: [[-0.15, 0.036, 0.036], [-0.1, 0.042, 0.042], [0.02, 0.05, 0.05], [0.1, 0.055, 0.055], [0.15, 0.04, 0.04]],
  shin: [[-0.2, 0.03, 0.06, 0.05], [-0.185, 0.04, 0.052, 0.06], [-0.14, 0.04, 0.05, 0.05], [-0.1, 0.03, 0.03, 0], [-0.03, 0.04, 0.045, -0.006], [0.07, 0.054, 0.062, -0.008], [0.2, 0.052, 0.05]],
};
const DETAIL = { head: 12, torso: 12 };
const S = (center, radius, strength) => ({ type: 'smooth', center, radius, strength });
const base = (n) => (n === 'torso' ? [S([0, 0.05, 0], 0.4, 0.4)] : []);
const TYPE = { push: 0, pinch: 1, smooth: 2 };

const out = [];
for (const name of ['head', 'torso', 'upperArmL', 'shinR']) {
  const geo = roughIn(clay([1, 1, 1], DETAIL[name] ?? 8), SHAPE[name.replace(/[LR]$/, '')]);
  const brushes = [...base(name), ...(detailBrushes(name) || []), ...(name === 'head' ? [S([0, 0, 0], 0.3, 0.35)] : [])];
  const positionsIn = Array.from(geo.attributes.position.array);
  const indices = Array.from(geo.index.array);
  sculpt(geo, brushes);
  out.push({
    name, positions_in: positionsIn, indices,
    brushes: brushes.flatMap((b) => [TYPE[b.type], ...b.center, b.radius, b.strength]),
    expected: Array.from(geo.attributes.position.array),
  });
}
fs.writeFileSync(new URL('../crates/ragdoll-core/tests/fixtures/sculpt.json', import.meta.url), JSON.stringify(out));
console.log(out.map((o) => `${o.name}: ${o.positions_in.length / 3} verts, ${o.brushes.length / 6} brushes`).join('\n'));
