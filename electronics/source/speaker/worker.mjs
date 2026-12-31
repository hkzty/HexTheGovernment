import { runner, serve } from '../kit/worker.mjs'; import { Speaker } from './core.mjs'; import socket from './line.py';
export const go = runner(Speaker, { think: 0.001, files: () => ({ 'socket.py': socket }), sim: (r, mem) => ({ dial: (h, p) => r.dial(h, p), hang: () => r.hang(), put: (a, n) => r.feed(mem(a, n)), take: (a, n) => r.take(mem(a, n)) }) }); serve(go);
