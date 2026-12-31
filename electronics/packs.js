// The newer builds. Each one brings its own tab, wires, words and 3D shapes.
import { RUN } from './checks.js?v=90867817';
import knob from './knob.js?v=90867817';
import quad from './quad.js?v=90867817';
import arm from './arm.js?v=90867817';
export const PACKS = { knob, quad, arm };
for (const p of Object.values(PACKS)) if (p.run) RUN[p.type] = p.run;
