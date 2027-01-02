// The four abilities grow with use. How often each was used is counted for life anyway (the star families in ach.js), so star n of a family is mastery n of its ability and nothing is saved for it.
// Every star gives two things: more reach, which levels off (an ability never clears a mound alone), and x1.2 on what the ability pays, without an end.
// The goals grow 1-2-5-10, so a hundred times the use is six stars: the pay may grow for ever without outrunning the prices.
// Texts stay in both languages side by side, so this file is copied to en/ as it is.
import { EN } from './atlas.js';
import { fmtLg } from './numbers.js';

const t = (tr, en) => (EN ? en : tr);
// fam: the family in ach.js. reach: how much longer or stronger the ability can get at most, 0.4 = 40%
export const MASTERY = { frost: { fam: 'frosts', reach: 0.4 }, magnet: { fam: 'magnets', reach: 0.5 }, dynamite: { fam: 'dynamites', reach: 1 }, ult: { fam: 'ults', reach: 0.5 } };
export const ULT_NAME = t('Lav Hortumu', 'Tornado de Lava');
export const EASE = 0.8, PAY = 1.2, LG = Math.log10(PAY), level = n => 1 - EASE ** Math.max(0, n); // level: 0 at the start, then ever closer to 1
export const reachOf = (id, n) => 1 + MASTERY[id].reach * level(n); // a factor
export const payOf = n => LG * Math.max(0, n); // log10

export const dec = (v, d = 1) => { const s = String(+v.toFixed(d)); return s.replace('.', ','); }, pct = v => (EN ? dec(v) + '%' : '%' + dec(v)), round = v => (v >= 9.95 ? Math.round(v) : v);
export const times = l => 'x' + (l < 2 ? dec(10 ** l) : fmtLg(l));
const WORD = { frost: t('süre', 'duração'), magnet: t('süre', 'duração'), dynamite: t('patlama', 'explosão'), ult: t('güç', 'força') };
// what all stars together give now
export function gainText(id, n, sec) {
  const k = reachOf(id, n), big = pct(round((k - 1) * 100)), x = times(payOf(n));
  if (id === 'frost') return t(`${dec(sec * k)} sn sürer. Lav donmuşken boşalttığın yük ${x} para eder`, `Dura ${dec(sec * k)}s. Cargas entregues com a lava congelada pagam ${x}`);
  if (id === 'magnet') return t(`${dec(sec * k)} sn sürer. Çektiği maden ${x} para eder`, `Dura ${dec(sec * k)}s. O minério puxado paga ${x}`);
  if (id === 'dynamite') return t(`${big} daha çok maden söker. Söktüğü ${x} para eder`, `Solta ${big} mais minério. Esse minério paga ${x}`);
  return t(`${big} daha çok maden koparır. Kopardığı ${x} para eder`, `Arranca ${big} mais minério. Esse minério paga ${x}`);
}
// what star n adds to the ones before it. Once the reach has levelled off, only the pay is left to say
export function addText(id, n) {
  const g = (reachOf(id, n) / reachOf(id, n - 1) - 1) * 100, pay = t(`getirisi +${pct((PAY - 1) * 100)}`, `rendimento +${pct((PAY - 1) * 100)}`);
  return g < 0.5 ? pay : t(`${WORD[id]} +${pct(round(g))}, ${pay}`, `${WORD[id]} +${pct(round(g))}, ${pay}`);
}
