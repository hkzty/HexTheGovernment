import { player } from '../kit/lib.mjs'; export * from '../kit/lib.mjs';
export const HW = { brain: 1, power: 5, arm: [10, 11, 12], dials: [26, 27, 28].map((pin) => ({ pin, v0: 0, v1: 3.3 })), screen: { sda: 4, scl: 5, addr: 0x3c, on: 1 }, keys: { a: 14, b: 15 } }; export const { play, MAIN } = await player('arm', HW);
