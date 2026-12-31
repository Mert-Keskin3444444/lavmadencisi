// Numbers are written by numbers.js: fmt for counts and factors, coin for money, essence for Magma Özü, fmtLg for a power of ten.
export { fmt, coin, essence, fmtLg } from '../numbers.js';

export const pct = (f) => '%' + Math.max(0, Math.min(100, Math.floor(f * 100 + 1e-6)));

export function dec(n, d = 1) {
  return n.toFixed(d).replace(/\.?0+$/, '').replace('.', ',');
}

export function clock(sec) {
  sec = Math.max(0, Math.floor(sec || 0));
  const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec % 60;
  if (h) return m ? `${h} sa ${m} dk` : `${h} sa`;
  if (m) return s ? `${m} dk ${s} sn` : `${m} dk`;
  return `${s} sn`;
}
