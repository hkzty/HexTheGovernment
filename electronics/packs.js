// The newer builds. Each one brings its own tab, wires, words and 3D shapes.
import { RUN } from './checks.js?v=2fd82c4b';
import knob from './knob.js?v=2fd82c4b';
import quad from './quad.js?v=2fd82c4b';
import arm from './arm.js?v=2fd82c4b';
import glove from './glove.js?v=2fd82c4b';
import speaker from './speaker.js?v=2fd82c4b';
import deck from './deck.js?v=2fd82c4b';
export const PACKS = { knob, quad, arm, glove, speaker, deck };
for (const p of Object.values(PACKS)) if (p.run) RUN[p.type] = p.run;
