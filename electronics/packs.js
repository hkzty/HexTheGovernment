// The newer builds. Each one brings its own tab, wires, words and 3D shapes.
import { RUN } from './checks.js?v=eed0cec7';
import knob from './knob.js?v=eed0cec7';
import quad from './quad.js?v=eed0cec7';
import arm from './arm.js?v=eed0cec7';
import glove from './glove.js?v=eed0cec7';
import speaker from './speaker.js?v=eed0cec7';
import deck from './deck.js?v=eed0cec7';
import flap from './flap.js?v=eed0cec7';
import drone from './drone.js?v=eed0cec7';
export const PACKS = { knob, quad, arm, glove, speaker, deck, flap, drone };
for (const p of Object.values(PACKS)) if (p.run) RUN[p.type] = p.run;
