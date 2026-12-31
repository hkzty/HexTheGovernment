import { player } from '../kit/lib.mjs'; export * from '../kit/lib.mjs';
export const HW = { brain: 1, power: 5.2, servos: [6, 7, 8, 9, 10], mux: { on: 1, sig: 26, s: [18, 19, 20, 21], ch: [0, 1, 2, 3, 4], dials: Array.from({ length: 5 }, () => ({ v0: 0, v1: 3.3 })) }, keys: { a: 14, b: 15 } }; export const { play, MAIN } = await player('glove', HW);
