// The newer builds. Each one brings its own tab, wires, words and 3D shapes.
import { RUN } from './checks.js?v=69dcdebc';
import knob from './knob.js?v=69dcdebc';
import quad from './quad.js?v=69dcdebc';
import arm from './arm.js?v=69dcdebc';
import glove from './glove.js?v=69dcdebc';
import speaker from './speaker.js?v=69dcdebc';
import deck from './deck.js?v=69dcdebc';
import flap from './flap.js?v=69dcdebc';
export const PACKS = { knob, quad, arm, glove, speaker, deck, flap };
for (const p of Object.values(PACKS)) if (p.run) RUN[p.type] = p.run;
