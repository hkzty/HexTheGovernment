import { runner, serve } from '../kit/worker.mjs'; import { Quad } from './core.mjs'; export const go = runner(Quad, { think: 0.004 }); serve(go);
