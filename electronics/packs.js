// The newer builds. Each one brings its own tab, wires, words and 3D shapes.
import { RUN } from './checks.js?v=1bb53f1b';
import knob from './knob.js?v=1bb53f1b';
import quad from './quad.js?v=1bb53f1b';
import arm from './arm.js?v=1bb53f1b';
import glove from './glove.js?v=1bb53f1b';
import speaker from './speaker.js?v=1bb53f1b';
import deck from './deck.js?v=1bb53f1b';
import flap from './flap.js?v=1bb53f1b';
import drone from './drone.js?v=1bb53f1b';
export const PACKS = { knob, quad, arm, glove, speaker, deck, flap, drone };
for (const p of Object.values(PACKS)) if (p.run) RUN[p.type] = p.run;
