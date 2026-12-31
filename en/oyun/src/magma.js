// The Magma Özü tree has no end: ring 0 are the eight old nodes, ring 1 six new ones, and every ring below comes from its number.
// Texts stay in both languages side by side, so this file is copied to en/ as it is.
// First version of the interface, with rough content. Numbers and effects: balance thread. Names: adlar.js when it is there.
import { EN } from './atlas.js';
import { TREE } from './config.js';

const t = (tr, en) => (EN ? en : tr);
export const RING_SIZE = 6;
const KINDS = ['might', 'scoop', 'robots', 'tornado', 'eye', 'phoenix'];
const NAMES = { might: t('Kor Yürek', 'Ember Heart'), scoop: t('Dev Avuç', 'Giant Palm'), robots: t('Çelik Sürü', 'Steel Swarm'), tornado: t('Alev Girdabı', 'Flame Vortex'), eye: t('Damar Avcısı', 'Vein Hunter'), phoenix: t('Anka Tüyü', 'Phoenix Feather') };
const DESC = { might: t('Bütün kazanç artar', 'All income grows'), scoop: t('Elle taşıdığın yük daha çok para eder', 'Loads by hand pay more'), robots: t('Robotlar daha çok taşır', 'Robots carry more'), tornado: t('Lav Hortumu daha çok maden söker', 'The Lava Tornado tears out more ore'), eye: t('Parlayan damarlar daha değerli', 'Glowing veins are worth more'), phoenix: t('Anka daha büyük hazine bırakır', 'The phoenix drops more treasure') };
const made = new Map(TREE.map((u, slot) => [u.id, { id: u.id, ring: 0, slot, kind: u.id, ic: u.id, name: u.name, desc: u.desc }]));

export const ringIds = r => (r <= 0 ? TREE.map(u => u.id) : Array.from({ length: RING_SIZE }, (_, j) => `r${r}.${j}`));
// { id, ring, slot, kind, ic (name of the icon), name, desc } or null when there is no such node
export function nodeOf(id) {
  const have = made.get(id); if (have) return have;
  const m = /^r([1-9]\d{0,8})\.([0-5])$/.exec(id); if (!m) return null;
  const ring = +m[1], slot = +m[2], kind = KINDS[(slot + ring) % KINDS.length], n = { id, ring, slot, kind, ic: kind, name: `${NAMES[kind]} ${ring + 1}`, desc: DESC[kind] };
  made.set(id, n); return n;
}
export const ringName = r => t(`${r + 1}. Halka`, `Ring ${r + 1}`);
// levels bought in ring r that open ring r + 1
export const ringNeed = r => 12 + 8 * r;
