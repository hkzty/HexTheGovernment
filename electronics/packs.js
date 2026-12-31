// The newer builds. Each one brings its own tab, wires, words and 3D shapes.
import { RUN } from './checks.js?v=d6638892';
import knob from './knob.js?v=d6638892';
import quad from './quad.js?v=d6638892';
import arm from './arm.js?v=d6638892';
import glove from './glove.js?v=d6638892';
export const PACKS = { knob, quad, arm, glove };
for (const p of Object.values(PACKS)) if (p.run) RUN[p.type] = p.run;
