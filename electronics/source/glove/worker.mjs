import { runner, serve } from '../kit/worker.mjs'; import { Glove } from './core.mjs'; export const go = runner(Glove, { think: 0.004 }); serve(go);
