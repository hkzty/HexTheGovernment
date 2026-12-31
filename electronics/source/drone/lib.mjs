import { player } from '../kit/lib.mjs'; export * from '../kit/lib.mjs';
export const HW = { brain: 1, wifi: 1, motors: [6, 7, 8, 9].map((pin) => ({ pin, on: 1, spin: 1 })), imu: { sda: 4, scl: 5, on: 1 }, tof: { sda: 4, scl: 5, on: 1 }, sense: { pin: 26 } }; export const { play, MAIN } = await player('drone', HW);
