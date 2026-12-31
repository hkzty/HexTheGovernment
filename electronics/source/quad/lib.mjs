import { player } from '../kit/lib.mjs'; export * from '../kit/lib.mjs';
export const HW = { brain: 1, wifi: 1, power: 5.2, servos: [6, 7, 8, 9, 10, 11, 12, 13], screen: { sda: 4, scl: 5, addr: 0x3c, on: 1 }, keys: { a: 14, b: 15 } }; export const { play, MAIN } = await player('quad', HW);
