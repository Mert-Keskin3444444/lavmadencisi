// Computes every sample off the main thread and hands the arrays over.
import { DEFS, data } from './bank.js';
for (const k of Object.keys(DEFS)) { const d = data(k); postMessage([k, d], [...new Set(d.map(x => x.buffer))]); }
postMessage(null); close();
