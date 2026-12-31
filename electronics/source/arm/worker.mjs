import { runner, serve } from '../kit/worker.mjs'; import { Arm } from './core.mjs'; export const go = runner(Arm, { think: 0.003 }); serve(go);
