// The newer builds. Each one brings its own tab, wires, words and 3D shapes.
import { RUN } from './checks.js?v=76983cb7';
import knob from './knob.js?v=76983cb7';
import quad from './quad.js?v=76983cb7';
import arm from './arm.js?v=76983cb7';
import glove from './glove.js?v=76983cb7';
import speaker from './speaker.js?v=76983cb7';
export const PACKS = { knob, quad, arm, glove, speaker };
for (const p of Object.values(PACKS)) if (p.run) RUN[p.type] = p.run;
