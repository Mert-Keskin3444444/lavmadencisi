// Three goals a day, the same for everyone who has the same skills on that day. They count what the game already counts in its lifetime statistics.
// Goals and rewards grow with the number of days a player has finished, and there is always another set for whoever wants to go on.
// Texts stay in both languages side by side, so this file is copied to en/ as it is.
import { EN } from './atlas.js';
import { lg, lgAdd } from './numbers.js';

const t = (tr, en) => (EN ? en : tr);
// SLOW: the volcano, the chests or a cooldown set the pace, so these goals grow half as fast. NEW: only for players who have already used it
const SLOW = 1, NEW = 2;
const POOL = [
  ['perfects', [10, 15, 20], n => t(`${n} kusursuz kepçe al`, `パーフェクトを${n}回出す`)],
  ['deliveries', [20, 30, 40], n => t(`${n} yük teslim et`, `積み荷を${n}回届ける`)],
  ['veins', [4, 6, 8], n => t(`${n} parlayan damar kaz`, `光る鉱脈を${n}本掘る`)],
  ['cleanEruptions', [1, 2, 2], n => t(`${n} patlamayı hiç vurulmadan atlat`, `噴火を${n}回、無傷で乗り切る`), SLOW],
  ['chests', [2, 3, 4], n => t(`${n} hazine sandığı aç`, `宝箱を${n}個開ける`), SLOW],
  ['purchases', [8, 12, 16], n => t(`${n} yükseltme al`, `強化を${n}回買う`)],
  ['frosts', [2, 3, 3], n => t(`Buz Dalgasını ${n} kez kullan`, `氷の波を${n}回使う`), SLOW],
  ['ults', [2, 3, 3], n => t(`Lav Hortumunu ${n} kez kullan`, `溶岩トルネードを${n}回使う`), SLOW | NEW],
  ['magnets', [2, 3, 4], n => t(`Mıknatısı ${n} kez kullan`, `磁石を${n}回使う`), SLOW | NEW],
  ['dynamites', [2, 3, 3], n => t(`${n} dinamit patlat`, `爆薬を${n}回使う`), SLOW | NEW],
  ['robotFixes', [2, 3, 4], n => t(`${n} robot tamir et`, `ロボットを${n}台直す`), SLOW | NEW],
];
export const DAILY_IDS = POOL.map(p => p[0]);
const two = n => String(n).padStart(2, '0'), key = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const dayKey = ms => key(new Date(ms)); // the player's own calendar day
export const dayBefore = k => { const [y, m, d] = k.split('-').map(Number); return key(new Date(y, m - 1, d - 1, 12)); };

// How much more a task asks for and pays: x1 on the first day, x2 after 9 finished days, x3 after 45, x4 after 189. It never stops, but no task turns into hours of work.
export const dailyScale = (days, set = 0) => (1 + 0.5 * Math.log2(1 + days / 3)) * (1 + 0.5 * Math.log2(1 + set));
export const setPay = (days, set = 0) => dailyScale(days) * (1 + 0.25 * set);
// days: finished so far; set: 0 for the three of the day, then 1, 2, ... for the extra ones; used: does the player know this skill already
export function dailyTasks(k, { days = 0, set = 0, used = () => false } = {}) {
  let a = 2166136261; for (const c of set ? `${k}#${set}` : k) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
  const rnd = () => { a = (a + 0x6D2B79F5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  const pool = POOL.filter(p => !(p[3] & NEW) || used(p[0])), out = [], f = dailyScale(days, set);
  while (out.length < 3) { const [id, goals, , kind] = pool.splice(Math.floor(rnd() * pool.length), 1)[0], g = goals[Math.floor(rnd() * goals.length)] * (kind & SLOW ? Math.sqrt(f) : f); out.push({ id, goal: g >= 20 ? Math.round(g / 5) * 5 : Math.round(g) }); }
  return out;
}
export const dailyText = (id, n) => (POOL.find(p => p[0] === id) || POOL[0])[2](n);

// Magma Essence for all three: 1 a day, 2 from the third day in a row, 3 from the seventh, then 1 more every three days.
// On top comes a share of all the essence ever collected (1% on day 1, 5.5% on day 30, 10% on day 100), so it stays worth something in the late game.
// Both the lifetime total and the result are log10, because neither has an end.
const steps = row => (row >= 7 ? 3 + Math.floor((row - 7) / 3) : row >= 3 ? 2 : 1);
export function dailyEssence(row, lgTotal = -Infinity) { const l = lgAdd(lg(steps(row)), lgTotal - 2 + 0.5 * lg(Math.max(1, row))); return l < 12 ? lg(Math.floor(10 ** l + 1e-6)) : l; }

export const DAY = {
  done: (set, text, pay) => (set ? t('Ek görev tamam: ', '追加ミッション達成：') : t('Günün görevi tamam: ', 'デイリーミッション達成：')) + `${text}. +${pay}`,
  all: t('Günün görevleri bitti!', 'デイリーミッション完了！'),
  allSub: (e, row) => (row > 1 ? t(`+${e} Magma Özü. ${row} gündür aksatmadın`, `マグマエッセンス+${e}。${row}日連続`) : t(`+${e} Magma Özü. Yarın da gel, ödül büyüsün`, `マグマエッセンス+${e}。明日また来てね`)),
  extra: t('Ek görevler bitti!', '追加ミッション完了！'),
  extraSub: e => t(`+${e} Magma Özü. Sıradaki üç görev hazır`, `マグマエッセンス+${e}。次の3つが出ています`),
};
