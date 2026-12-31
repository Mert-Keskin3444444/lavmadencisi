const UNITS = ['', 'K', 'M', 'B', 'T'];

function unit(e) {
  if (e < UNITS.length) return UNITS[e];
  const k = e - UNITS.length;
  return String.fromCharCode(97 + (Math.floor(k / 26) % 26)) + String.fromCharCode(97 + (k % 26));
}

// 1284000 -> "1,28M". fixed keeps trailing zeros so a rolling counter does not jitter in width.
export function fmt(n, fixed = false) {
  if (!Number.isFinite(n)) return n > 0 ? '∞' : '0';
  if (n < 0) return '-' + fmt(-n, fixed);
  if (n < 1000) {
    if (n > 0 && n < 10 && !Number.isInteger(n)) return (Math.floor(n * 10 + 1e-9) / 10).toString().replace('.', ',');
    return String(Math.floor(n + 1e-9));
  }
  let e = 0, v = n;
  while (v >= 999.9999999 && e < 700) { v /= 1000; e++; }
  const d = v >= 100 ? 0 : v >= 10 ? 1 : 2;
  const p = d === 0 ? 1 : d === 1 ? 10 : 100;
  let s = (Math.floor(v * p + 1e-6) / p).toFixed(d);
  if (!fixed && d) s = s.replace(/\.?0+$/, '');
  return s.replace('.', ',') + unit(e);
}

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
