// Three small goals a day, the same for everyone on that day. They count what the game already counts in its lifetime statistics.
const POOL = [
  ['perfects', [10, 15, 20], n => `Get ${n} perfect scoops`],
  ['deliveries', [20, 30, 40], n => `Deliver ${n} loads`],
  ['veins', [4, 6, 8], n => `Dig ${n} glowing veins`],
  ['cleanEruptions', [1, 2, 2], n => `Survive ${n} eruption${n > 1 ? 's' : ''} without a hit`],
  ['chests', [2, 3, 4], n => `Open ${n} treasure chests`],
  ['purchases', [8, 12, 16], n => `Buy ${n} upgrades`],
  ['frosts', [2, 3, 3], n => `Use Frost Wave ${n} times`],
];
export const DAILY_IDS = POOL.map(p => p[0]);
const two = n => String(n).padStart(2, '0'), key = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const dayKey = ms => key(new Date(ms)); // the player's own calendar day
export const dayBefore = k => { const [y, m, d] = k.split('-').map(Number); return key(new Date(y, m - 1, d - 1, 12)); };
export function dailyTasks(k) {
  let a = 2166136261; for (const c of k) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
  const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pool = [...POOL], out = []; while (out.length < 3) { const [id, goals] = pool.splice(Math.floor(rnd() * pool.length), 1)[0]; out.push({ id, goal: goals[Math.floor(rnd() * goals.length)] }); }
  return out;
}
export const dailyText = (id, n) => (POOL.find(p => p[0] === id) || POOL[0])[2](n);
