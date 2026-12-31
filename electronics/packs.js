// The newer builds. Each one brings its own tab, wires, words and 3D shapes.
import { RUN } from './checks.js?v=9eb6b9fc';
import knob from './knob.js?v=9eb6b9fc';
import quad from './quad.js?v=9eb6b9fc';
export const PACKS = { knob, quad };
for (const p of Object.values(PACKS)) if (p.run) RUN[p.type] = p.run;
