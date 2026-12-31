import { player } from '../kit/lib.mjs'; export * from '../kit/lib.mjs';
export const HW = { brain: 1, wifi: 1, motors: [0, 4, 8, 12].map((p) => ({ on: 1, pins: [p, p + 1, p + 2, p + 3] })), sensors: [16, 17, 18, 19].map((pin) => ({ pin, on: 1 })), keys: { a: 20, b: 21 } }; export const { play, MAIN } = await player('flap', HW);
