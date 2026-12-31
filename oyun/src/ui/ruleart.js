// The picture on a volcano rule: a little volcano that goes off in a way of its own. Reckoned from the rule and its rank, so no rank looks like the one before and there is no last one.
// Plain 2D canvas, about 30 pictures a second, and only while the card is on the screen. No text in here.
import { hsl } from '../evren.js';

const TAU = Math.PI * 2, { sin, cos, min, max, floor, abs } = Math, at = (a, i) => a[i % a.length], num = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
export function ruleLook(id, rank) {
  const s = num(id), i = max(1, rank) + s % 11, h = (s % 97) / 97 + rank * 0.381966, h2 = h + 0.3 + 0.18 * sin(rank * 2.3 + s);
  return { h, h2, sky: i % 7, bit: (i + rank * 2) % 6, jets: at([1, 3, 2, 5, 1, 4], i), ring: i % 3, n: min(90, 34 + rank * 5), a: hsl(h, 0.95, 0.6), b: hsl(h2, 1, 0.62), top: hsl(h2, 0.7, 0.2), low: hsl(h, 0.75, 0.32), c1: hsl(h, 0.72, 0.42), c2: hsl(h2, 0.6, 0.17), pale: hsl(h, 1, 0.86) };
}
const BIT = [
  (g, r) => { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); },
  (g, r) => { g.beginPath(); for (let k = 0; k < 10; k++) { const q = k & 1 ? r * 0.5 : r * 1.35, w = k / 10 * TAU; g.lineTo(sin(w) * q, -cos(w) * q); } g.fill(); },
  (g, r) => { g.beginPath(); g.moveTo(0, -r * 1.5); g.lineTo(r, 0); g.lineTo(0, r * 1.5); g.lineTo(-r, 0); g.fill(); },
  (g, r) => { g.beginPath(); g.moveTo(0, r * 1.2); g.bezierCurveTo(-r * 2.2, -r * 0.3, -r * 0.9, -r * 1.7, 0, -r * 0.55); g.bezierCurveTo(r * 0.9, -r * 1.7, r * 2.2, -r * 0.3, 0, r * 1.2); g.fill(); },
  (g, r) => { g.lineWidth = r * 0.55; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); },
  (g, r) => { g.fillRect(-r * 0.9, -r * 0.9, r * 1.8, r * 1.8); },
];
export function ruleArt(cv, id, rank, still) {
  const o = ruleLook(id, rank), g = cv.getContext('2d'); let d = num(id) * 7 + rank * 131, W = 0, H = 0, back = null; const R = () => { d = (d * 1664525 + 1013904223) >>> 0; return d / 4294967296; };
  const P = Array.from({ length: o.n }, (_, i) => ({ j: i % o.jets, f: R(), v: 0.55 + 0.45 * R(), w: (R() - 0.5), r: 0.5 + R() * 0.8, c: i % 3 })), S = Array.from({ length: 34 }, () => [R(), R() * 0.75, R()]), hills = Array.from({ length: 9 }, () => R());
  const fit = () => { const b = cv.getBoundingClientRect(), k = min(2, devicePixelRatio || 1), w = Math.round(cv.clientWidth * k), h = Math.round(cv.clientHeight * k); if (!w || !b.width || (w === W && h === H)) return !!W; W = cv.width = w; H = cv.height = h; paint(); return true; };
  // what does not move: sky and mountain
  function paint() {
    back = document.createElement('canvas'); back.width = W; back.height = H; const b = back.getContext('2d'), s = b.createLinearGradient(0, 0, 0, H); s.addColorStop(0, o.top); s.addColorStop(1, o.low); b.fillStyle = s; b.fillRect(0, 0, W, H);
    b.globalAlpha = 0.5; b.fillStyle = o.c2; b.beginPath(); b.moveTo(0, H); hills.forEach((v, i) => b.lineTo(W * i / 8, H * (0.62 + v * 0.22))); b.lineTo(W, H); b.fill(); b.globalAlpha = 1;
    const m = W / 2, t = H * 0.56, e = W * 0.06, f = b.createLinearGradient(m - W * 0.3, 0, m + W * 0.3, 0); f.addColorStop(0, '#1a0a1c'); f.addColorStop(0.5, '#4a2340'); f.addColorStop(1, '#160818'); b.fillStyle = f; b.beginPath(); b.moveTo(m - W * 0.36, H); b.quadraticCurveTo(m - W * 0.12, H * 0.86, m - e, t); b.lineTo(m + e, t); b.quadraticCurveTo(m + W * 0.12, H * 0.86, m + W * 0.36, H); b.fill();
    b.strokeStyle = o.b; b.lineCap = b.lineJoin = 'round'; b.lineWidth = max(1.5, H * 0.03); for (const q of [-0.5, 0.25, 0.8]) { b.globalAlpha = 0.9; b.beginPath(); b.moveTo(m + e * q, t); b.lineTo(m + e * q * 2.2 + W * 0.012, H * 0.72); b.lineTo(m + e * q * 3.1 - W * 0.012, H * (0.82 + abs(q) * 0.1)); b.stroke(); } b.globalAlpha = 1;
  }
  function sky(t) {
    const m = W / 2, y = H * 0.4; g.save(); g.lineCap = 'round';
    if (o.sky === 0 || o.sky === 4) for (const [x, v, q] of S) { g.globalAlpha = 0.35 + 0.65 * abs(sin(t * (1 + q * 2) + q * 20)); g.fillStyle = q > 0.6 ? o.pale : '#fff'; const r = H * (0.008 + q * 0.014); g.beginPath(); g.arc(x * W, v * H, r, 0, TAU); g.fill(); }
    if (o.sky === 1 || o.sky === 6) { g.globalAlpha = 0.3; g.fillStyle = o.a; for (let i = 0, n = 9; i < n; i++) { const w = i / n * TAU + t * 0.25; g.beginPath(); g.moveTo(m, y); g.lineTo(m + cos(w) * W, y + sin(w) * W); g.lineTo(m + cos(w + 0.3) * W, y + sin(w + 0.3) * W); g.fill(); } }
    if (o.sky === 2) for (let i = 0; i < 3; i++) { g.globalAlpha = 0.38; g.strokeStyle = i & 1 ? o.b : o.a; g.lineWidth = H * 0.13; g.beginPath(); for (let x = 0; x <= 12; x++) g.lineTo(W * x / 12, H * (0.16 + i * 0.13) + sin(x * 0.7 + t * 1.1 + i * 2) * H * 0.07); g.stroke(); }
    if (o.sky === 3 || o.sky === 4) { const x = W * 0.78, v = H * 0.27, r = H * 0.17; g.globalAlpha = 0.95; g.fillStyle = o.pale; g.beginPath(); g.arc(x, v, r, 0, TAU); g.fill(); g.globalAlpha = 0.45; g.fillStyle = o.b; g.beginPath(); g.arc(x + r * 0.34, v - r * 0.12, r * 0.84, 0, TAU); g.fill(); }
    if (o.sky === 5) { const z = t * 1.7, f = z % 1; if (f < 0.4) { let x = W * (0.12 + 0.76 * abs(sin(floor(z) * 12.9))), v = 0; g.globalAlpha = 1 - f * 2.2; g.strokeStyle = o.pale; g.lineWidth = H * 0.03; g.beginPath(); g.moveTo(x, v); for (let i = 1; i < 6; i++) { x += (abs(sin(i * 7.3 + floor(z))) - 0.5) * W * 0.12; v += H * 0.12; g.lineTo(x, v); } g.stroke(); g.globalAlpha *= 0.18; g.fillStyle = o.pale; g.fillRect(0, 0, W, H); } }
    g.restore();
  }
  function draw(t) {
    if (!fit()) return; g.drawImage(back, 0, 0); sky(t); const m = W / 2, t0 = H * 0.565;
    g.save(); g.globalCompositeOperation = 'lighter'; const hot = g.createRadialGradient(m, t0, 0, m, t0, H * 0.62); hot.addColorStop(0, o.b); hot.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = 0.5 + 0.12 * sin(t * 7); g.fillStyle = hot; g.fillRect(0, 0, W, H); g.restore();
    for (let i = 0; i < o.ring; i++) { const f = (t * 0.55 + i / o.ring) % 1; g.globalAlpha = (1 - f) * 0.8; g.strokeStyle = i & 1 ? o.pale : o.a; g.lineWidth = H * 0.03 * (1.3 - f); g.beginPath(); g.ellipse(m, t0, W * 0.5 * f, H * 0.17 * f, 0, 0, TAU); g.stroke(); }
    for (const p of P) {
      const f = (p.f + t * 0.62 * (0.8 + p.v * 0.3)) % 1, lean = o.jets > 1 ? (p.j / (o.jets - 1) * 2 - 1) * 0.8 : 0, x = m + (lean + p.w * 0.55) * f * W * 0.42, y = t0 - (p.v * 2.5 * f - 2.65 * f * f) * H * (o.jets > 1 ? 0.74 : 0.86) * (1 - abs(lean) * 0.22), r = H * 0.03 * p.r * (1.25 - f * 0.6);
      g.globalAlpha = min(1, f * 14) * min(1, (1 - f) * 4); g.fillStyle = g.strokeStyle = p.c === 0 ? o.a : p.c === 1 ? o.b : o.pale; g.save(); g.translate(x, y); g.rotate(t * 3 * p.w + p.f * 6); BIT[o.bit](g, r); g.restore();
    }
    g.globalAlpha = 1;
  }
  if (still) { requestAnimationFrame(() => draw(1.3)); return o; }
  let last = 0; const loop = (n) => { if (!cv.isConnected) return; requestAnimationFrame(loop); if (n - last < 32) return; last = n; draw(n / 1000); }; requestAnimationFrame(loop); return o;
}
