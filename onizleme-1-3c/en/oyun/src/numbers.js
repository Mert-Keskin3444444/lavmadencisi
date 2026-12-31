// Names for very large numbers, up to 1 followed by 100 zeros and beyond. e counts thousands: 1 = thousand, 2 = million, 33 = 1e99.
const LOW = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No'], ONE = ['', 'U', 'D', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'O', 'N'], TEN = ['Dc', 'Vg', 'Tg', 'Qg', 'Qq', 'Sg', 'Sq', 'Og', 'Ng', 'Ce'];
export function suffix(e) { if (e < LOW.length) return LOW[e]; const k = e - LOW.length; return ONE[k % 10] + TEN[Math.min(TEN.length - 1, Math.floor(k / 10))]; }

const SMALL = ['', 'thousand', 'million', 'billion', 'trillion', 'quadrillion', 'quintillion', 'sextillion', 'septillion', 'octillion', 'nonillion'];
const FRONT = ['', 'un', 'duo', 'tre', 'quattuor', 'quin', 'sex', 'septen', 'octo', 'novem'];
const BACK = ['decillion', 'vigintillion', 'trigintillion', 'quadragintillion', 'quinquagintillion', 'sexagintillion', 'septuagintillion', 'octogintillion', 'nonagintillion'];
export function thousandName(e) { if (e < SMALL.length) return SMALL[e]; const k = e - SMALL.length, t = Math.floor(k / 10); return t < BACK.length ? FRONT[k % 10] + BACK[t] : ''; }
export const zeros = v => (v >= 1 ? Math.floor(Math.log10(v) + 1e-9) : 0);
// 1e20 -> "100 kentilyon", 1e100 -> "1 googol"
export function zeroName(z) { if (z === 100) return '1 googol'; const e = Math.floor(z / 3); return `${10 ** (z % 3)} ${thousandName(e)}`.trim(); }
// "4,20 katrilyon" for the number itself
export function longName(v) {
  if (v < 1000) return String(Math.floor(v)); if (v >= 9.9995e99 && v < 9.99e102) return `${cut(v / 1e100)} googol`;
  const e = Math.floor(zeros(v) / 3), n = thousandName(e); return n ? `${cut(v / 10 ** (e * 3))} ${n}` : `10^${zeros(v)}`;
}
const cut = q => { const d = q >= 100 ? 0 : q >= 10 ? 1 : 2; return (Math.floor(q * 10 ** d + 1e-6) / 10 ** d).toFixed(d); };
// every digit written out in groups of three; only the first three are known, the rest are shown as zeros
export function digits(v) {
  if (v < 1) return '0'; const z = zeros(v), s = z < 3 ? String(Math.floor(v)) : String(Math.floor(v / 10 ** (z - 2) + 1e-6)).slice(0, 3).padEnd(z + 1, '0');
  return s.replace(/\B(?=(\d{3})+$)/g, ',');
}

// The road to 100 zeros: at 10 zeros, then after every 5 more, all income doubles for good. It follows lifetime earnings, so nothing extra is saved.
export const ROAD = Array.from({ length: 19 }, (_, i) => 10 + i * 5);
export const roadStep = earned => { const z = zeros(earned); return z < 10 ? 0 : Math.min(ROAD.length, Math.floor((z - 10) / 5) + 1); };
