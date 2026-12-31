// The Magma Özü tree has no end: ring 0 are the eight old nodes, ring 1 six new ones, and every ring below comes from its number.
// Texts stay in both languages side by side, so this file is copied to en/ as it is.
// Every node works for ever: its effect grows with each level and doubles at every STAR-th one. What would break the feel of the game (rope speed, cooling, cooldowns, combo time)
// keeps its old steps, then creeps towards a limit, and from there each level raises income instead.
import { EN } from './atlas.js';
import { TREE, STAR, starOf } from './config.js';

const t = (tr, en) => (EN ? en : tr), lg = Math.log10, L2 = lg(2);
export const RING_SIZE = 6;
const KINDS = ['might', 'scoop', 'robots', 'tornado', 'eye', 'phoenix', 'luck', 'focus', 'dream'];
const NAMES = { might: t('Kor Yürek', 'Ember Heart'), scoop: t('Dev Avuç', 'Giant Palm'), robots: t('Çelik Sürü', 'Steel Swarm'), tornado: t('Alev Girdabı', 'Flame Vortex'), eye: t('Damar Avcısı', 'Vein Hunter'), phoenix: t('Anka Tüyü', 'Phoenix Feather'), luck: t('Hazine Kokusu', 'Treasure Scent'), focus: t('Usta Eli', 'Master Hand'), dream: t('Derin Uyku', 'Deep Sleep') };
const DESC = { might: t('Bütün kazancın artar', 'All your income grows'), scoop: t('Elle taşıdığın yük daha çok para eder', 'Loads by hand pay more'), robots: t('Robotlar daha çok taşır', 'Robots carry more'), tornado: t('Lav Hortumu daha çok kazandırır', 'The Lava Tornado earns more'), eye: t('Parlayan damarlar daha değerli', 'Glowing veins are worth more'), phoenix: t('Anka daha büyük hazine bırakır', 'The phoenix drops more treasure'), luck: t('Sandıklardan daha çok para çıkar', 'Chests hold more money'), focus: t('Kusursuz yükün ödülü büyür', 'Perfect loads pay a bigger bonus'), dream: t('Sen yokken kazancın artar', 'You earn more while away') };
// ring 0: the old steps up to `top`, then towards `lim`; add: income (or the kind's own pay) per level past it
const OLD = {
  might: { kind: 'might', add: 0.4 }, eye: { kind: 'eye', add: 0.5 }, dream: { kind: 'dream', add: 0.25 },
  swift: { kind: 'might', top: 8, step: 0.08, lim: 0.56, add: 0.03 }, cool: { kind: 'might', top: 6, step: 0, lim: 0.25, add: 0.03 }, arcane: { kind: 'might', top: 6, step: 0.08, lim: 0.17, add: 0.03 },
  crew: { kind: 'robots', top: 5, step: 1, lim: 0, add: 0.1 }, chain: { kind: 'scoop', top: 5, step: 1, lim: 4, add: 0.05 },
};
const OLD_DESC = {
  swift: t('Vinç hızı artar, son hızdan sonra bütün kazancın', 'The crane gets faster, and past top speed all income grows'), cool: t('Kepçe geç ısınır, sonra bütün kazancın artar', 'The scoop heats up later, then all income grows'),
  crew: t('Yeni volkana robotla başla, sonra robotlar daha çok taşır', 'Start new volcanoes with robots, then robots carry more'), chain: t('Kombo uzar ve büyür, sonra elle taşıdığın yük artar', 'Combos last and grow, then loads by hand pay more'),
  arcane: t('Yetenekler çabuk dolar, sonra bütün kazancın artar', 'Skills recharge faster, then all income grows'),
};
const made = new Map(TREE.map((u, slot) => [u.id, { id: u.id, ring: 0, slot, kind: OLD[u.id].kind, ic: u.id, name: u.name, desc: OLD_DESC[u.id] || DESC[OLD[u.id].kind], cost: u.cost, growth: u.growth, from: u.from, late: u.late, ...OLD[u.id] }]));

export const ringIds = r => (r <= 0 ? TREE.map(u => u.id) : Array.from({ length: RING_SIZE }, (_, j) => `r${r}.${j}`));
// essence for the first level of ring r, as log10: 30, 180, 2.500, 100 thousand ... each ring lies half as far again as the one before
const base = r => 2.5 * 1.7 ** (r - 1);
// six of the nine kinds in every ring, two of them income in the wide sense, turning with the ring so that no two neighbours offer the same choice
const kindOf = (r, j) => (r === 1 ? ['tornado', 'phoenix', 'robots', 'luck', 'scoop', 'eye'][j] : j === 0 ? 'might' : KINDS[1 + (j - 1 + (r - 2) * 5) % 8]);
// { id, ring, slot, kind, ic (name of the icon), name, desc } or null when there is no such node
export function nodeOf(id) {
  const have = made.get(id); if (have) return have;
  const m = /^r([1-9]\d{0,2})\.([0-5])$/.exec(id); if (!m || +m[1] > 700) return null; // ring 700 would cost more essence than any log10 can count
  const ring = +m[1], slot = +m[2], kind = kindOf(ring, slot);
  const n = { id, ring, slot, kind, ic: kind, name: `${NAMES[kind]} ${ring + 1}`, desc: DESC[kind], add: 0.15, lg: { c: base(ring) + 0.12 * slot, g: 0.7 + 0.45 * ring, l: 0, f: Infinity } };
  made.set(id, n); return n;
}
export const ringName = r => t(`${r + 1}. Halka`, `Ring ${r + 1}`);
// levels bought in ring r that open ring r + 1
export const ringNeed = r => 10 + 4 * r;

// ---------- effects ----------
const past = (n, l) => (n.top ? Math.max(0, l - n.top) : l);
// Kinds that raise one side income only. Their milestones double all income instead, and what they add to their own kind grows slowly: a tornado or a chest never outruns digging by more than a few digits.
const SIDE = { tornado: 1, eye: 1, phoenix: 1, luck: 1, focus: 1, dream: 1 }, SLOW = 0.2;
const lgSelf = (n, l) => lg(1 + n.add * past(n, l)) * (SIDE[n.kind] ? SLOW : 1), lgStar = (n, l) => (n.top && !past(n, l) ? 0 : starOf(l) * L2);
// the endless part of a node as log10 of what its own kind of income gains
export const lgNode = (n, l) => lgSelf(n, l) + lgStar(n, l);
// the part that has a limit: full steps to `top`, then an ever shorter way to the limit
export const bounded = (n, l) => (n.step || 0) * Math.min(l, n.top) + (n.lim || 0) * (1 - 0.9 ** Math.max(0, l - n.top));
// everything the tree does. The multipliers are sums of log10, so they never run out of digits.
export function treeFx(tree) {
  const F = { might: 0, scoop: 0, robots: 0, tornado: 0, eye: 0, phoenix: 0, luck: 0, focus: 0, dream: 0 };
  for (const id in tree) { const l = tree[id], n = l > 0 && nodeOf(id); if (n) { F[n.kind] += lgSelf(n, l); F[SIDE[n.kind] ? 'might' : n.kind] += lgStar(n, l); } }
  const b = id => bounded(made.get(id), tree[id] || 0);
  F.speed = 1 + b('swift'); F.heat = 0.93 ** Math.min(6, tree.cool || 0) * (1 - b('cool')); F.crew = Math.min(5, tree.crew || 0); F.chain = b('chain'); F.cd = 1 - b('arcane');
  F.hours = 8 + 0.5 * (tree.dream || 0);
  return F;
}
