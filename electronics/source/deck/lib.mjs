import { player } from '../kit/lib.mjs'; export * from '../kit/lib.mjs';
export const HW = { brain: 1, keys: { k1: 6, k2: 7, k3: 8, k4: 9, k5: 10, k6: 11, k7: 12, k8: 13 }, enc: { on: 1, clk: 16, dt: 17, sw: 18 }, sliders: [26, 27, 28].map((pin) => ({ pin, v0: 0, v1: 3.3 })), screen: { sda: 4, scl: 5, addr: 0x3c, on: 1 } }; export const { play, MAIN } = await player('deck', HW);
