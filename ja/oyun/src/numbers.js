// Numbers without a ceiling. A double ends at 1.8e308, so the four kinds of amounts that grow for ever are held in a floating unit:
//   money       v means v * 10^U        load of the scoop   v means v * 10^H
//   essence     v means v * 10^E        load of the crew    v means v * 10^M
// All four units are 0 until an amount passes about 1e200. Only fit() in game.js changes them, and it rescales every amount in play at that moment.
// Anything that has to leave the unit (prices, saves, the ranking) goes through its power of ten: lg(v) + U.
export const unit = { U: 0, H: 0, M: 0, E: 0 };
export const lg = x => (x > 0 ? Math.log10(x) : -Infinity);
export const lgAdd = (a, b) => { const hi = Math.max(a, b), lo = Math.min(a, b); return hi - lo < 17 ? hi + Math.log10(1 + 10 ** (lo - hi)) : hi; };
export const pow = l => (l >= 300 ? 1e300 : 10 ** l); // never infinite
export const coinU = l => pow(l - unit.U), treeU = l => pow(l - unit.E), handU = l => pow(l - unit.H), crewU = l => pow(l - unit.M);

// ---------- short: 1284000 -> "1,28M" ----------
const POINT = '.', GROUP = ',';
const LOW = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No'], ONE = ['', 'U', 'D', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'O', 'N'], TEN = ['', 'Dc', 'Vg', 'Tg', 'Qg', 'Qq', 'Sg', 'Sq', 'Og', 'Ng'], HUN = ['', 'Ce', 'Dn', 'Tn', 'Qe', 'Qu', 'Sc', 'Se', 'Ot', 'Nc'];
// e counts thousands: 1 = thousand, 2 = million, 33 = 1e99. The letters last to 1e3002, see put().
export function suffix(e) { if (e < LOW.length) return LOW[e]; const n = e - 1; return ONE[n % 10] + TEN[Math.floor(n / 10) % 10] + HUN[Math.floor(n / 100) % 10]; }
const NAMES = 1001;
const cut = (q, fixed) => { const d = q >= 100 ? 0 : q >= 10 ? 1 : 2, p = 10 ** d; let s = (Math.floor(q * p + 1e-6) / p).toFixed(d); if (!fixed && d) s = s.replace(/\.?0+$/, ''); return s.replace('.', POINT); };
// q * 1000^e with q from 1 up to 1000. Past the letters: 1,28e4567, and once the exponent has seven digits: e1,28M
function put(q, e, fixed) {
  if (e <= NAMES - 1) return cut(q, fixed) + suffix(e);
  const z = e * 3 + (q >= 100 ? 2 : q >= 10 ? 1 : 0); return z < 1e6 ? cut(q >= 100 ? q / 100 : q >= 10 ? q / 10 : q, fixed) + 'e' + z : 'e' + fmt(z, fixed);
}
function write(v, up, fixed) {
  if (!(v > 0)) return '0'; let e = Math.floor(Math.log10(v) / 3), q = v / 10 ** (e * 3); if (q < 1) { q *= 1000; e--; } if (q >= 999.9999999) { q /= 1000; e++; } e += up;
  return e >= 1 ? put(q, e, fixed) : few(q * 1000 ** e);
}
const few = n => (n < 10 && !Number.isInteger(n) ? (Math.floor(n * 10 + 1e-9) / 10).toString().replace('.', POINT) : String(Math.floor(n + 1e-9)));
// A plain count or factor. fixed keeps trailing zeros so a rolling counter does not jitter in width.
export function fmt(n, fixed = false) {
  if (!Number.isFinite(n)) return n > 0 ? '∞' : '0'; if (n < 0) return '-' + fmt(-n, fixed);
  return n < 1000 ? few(n) : write(n, 0, fixed);
}
const inUnit = (v, u, fixed) => (!u ? fmt(v, fixed) : v < 0 ? '-' + write(-v, u / 3, fixed) : write(v, u / 3, fixed));
export const coin = (v, fixed) => inUnit(v, unit.U, fixed), essence = (v, fixed) => inUnit(v, unit.E, fixed);
// The same from a power of ten, for anything of any size: fmtLg(4567.1) -> "1,25e4567"
export function fmtLg(l, fixed = false) {
  if (!(l > -Infinity)) return '0'; if (l < 15) return fmt(10 ** l, fixed); if (l >= 1e15) return 'e' + fmt(l, fixed);
  let e = Math.floor(l / 3), q = 10 ** (l - e * 3); if (q >= 999.9999999) { q = 1; e++; } return put(q, e, fixed);
}

// ---------- long: 4.2e15 -> "4,20 katrilyon" ----------
// The names follow the rule of Conway and Wechsler, which has a word for every power of a thousand.
const SMALL = ['', 'thousand', 'million', 'billion', 'trillion', 'quadrillion', 'quintillion', 'sextillion', 'septillion', 'octillion', 'nonillion'];
const ROOT = ['ni', 'mi', 'bi', 'tri', 'quadri', 'quinti', 'sexti', 'septi', 'octi', 'noni'];
const FRONT = ['', 'un', 'duo', 'tre', 'quattuor', 'quin', 'sex', 'septen', 'octo', 'novem'];
const TENS = ['', 'deci', 'viginti', 'triginta', 'quadraginta', 'quinquaginta', 'sexaginta', 'septuaginta', 'octoginta', 'nonaginta'];
const HUNDREDS = ['', 'centi', 'ducenti', 'trecenti', 'quadringenti', 'quingenti', 'sescenti', 'septingenti', 'octingenti', 'nongenti'];
const LINK = 'lli', END = 'llion';
const root = n => (n < 10 ? ROOT[n] : (n % 100 === 3 ? 'tres' : FRONT[n % 10]) + (n < 100 ? TENS[Math.floor(n / 10)].replace(/a$/, 'i') : TENS[Math.floor(n / 10) % 10] + HUNDREDS[Math.floor(n / 100)]));
export function thousandName(e) {
  if (e < SMALL.length) return SMALL[e]; const parts = []; for (let n = e - 1; n > 0; n = Math.floor(n / 1000)) parts.unshift(root(n % 1000));
  return parts.join(LINK) + END;
}
const dots = s => s.replace(/\B(?=(\d{3})+$)/g, GROUP), group = n => dots(String(Math.floor(n)));
export const zerosLg = l => (l >= 0 ? Math.floor(l + 1e-9) : 0), zeros = v => zerosLg(lg(v));
const WORDS = 3e6; // past a million thousands a name is longer than a line
// 1e20 -> "100 kentilyon", 1e100 -> "1 googol"
const JUU = ['', '万', '億', '兆', '京', '垓', 'じょ', '穣', '溝', '澗', '正', '載', '極', '恒河沙', '阿僧祇', '那由他', '不可思議', '無量大数']; // on bin basamakta bir ad
const manName = (l, z, q) => { const e = Math.floor(z / 4); return e < JUU.length ? `${q ?? 10 ** (z % 4)}${JUU[e]}` : `10の${group(z)}乗`; };
export function zeroName(z) { if (z === 100) return '1グーゴル'; const e = Math.floor(z / 3); return z < WORDS ? manName(z, z).trim() : `10^${group(z)}`; }
export function longNameLg(l) {
  if (l < 3) return String(Math.floor(10 ** Math.max(l, -1) + 1e-9)); if (l >= 99.99998 && l < 102.9995) return `${cut(10 ** Math.max(0, l - 100), true)}グーゴル`;
  const z = zerosLg(l), e = Math.floor(z / 3); return z < WORDS ? manName(l, z, cut(Math.max(1, 10 ** (l - Math.floor(z / 4) * 4)), true)) : `10^${group(z)}`;
}
// Every digit written out in groups of three; only the first three are known, the rest are shown as zeros. A very long number ends in "…" and `more` counts what is left out.
export const DIGITS = 300;
export function digitsLg(l) {
  if (!(l >= 0)) return { text: '0', more: 0 }; const z = zerosLg(l), more = Math.max(0, Math.ceil((z - DIGITS) / 3) * 3);
  const s = z < 3 ? String(Math.floor(10 ** l + 1e-9)) : String(Math.floor(10 ** (l - z + 2) + 1e-6)).slice(0, 3).padEnd(z + 1 - more, '0');
  return { text: dots(s), more };
}
export const count = group; // 1234567 -> "1,234,567"

// The road of zeros: at 10 zeros, then after every 5 more up to 100, all income doubles for good. Past 100 it goes on for ever in longer strides. It follows lifetime earnings, so nothing extra is saved.
export const ROAD = Array.from({ length: 19 }, (_, i) => 10 + i * 5), STRIDE = 10;
export const roadNeed = k => (k < ROAD.length ? ROAD[k] : 100 + (k - ROAD.length + 1) * STRIDE); // zeros needed for step k, counted from 0
export const roadStepLg = l => { const z = zerosLg(l); return z < 10 ? 0 : z < 100 ? Math.floor((z - 10) / 5) + 1 : ROAD.length + Math.floor((z - 100) / STRIDE); };
// the same for a plain number
export const longName = v => longNameLg(lg(v)), digits = v => digitsLg(lg(v)).text, roadStep = v => roadStepLg(lg(v));
