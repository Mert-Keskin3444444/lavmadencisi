// The ultimate, Lav Hortumu: a glass orb in which lava rises with the charge. It crackles when ready and drains while the tornado is on.
// Texts stay in both languages side by side, so this file is copied to en/ as it is.
import { EN } from '../atlas.js';
import { el, txt, cls, attr } from './dom.js';
import { createFlame, FIRE } from './flame.js';

const t = (tr, en) => (EN ? en : tr), TAU = Math.PI * 2, OUT = '#14060f', NAME = t('Lav Hortumu', 'Tornado de Lava');
const HELP = t('Lav Hortumu daha dolmadı. Kusursuz kepçe al, parlayan damar kaz, kepçeyi tam doldur', 'O Tornado de Lava ainda não carregou. Faça cargas perfeitas, cave veios brilhantes, encha a caçamba até o topo');
const BOLTS = 3, PTS = 7;

export function createOrb(ctx, juice) {
  const b = el('button', 'orb', `<span class="orb-h"></span><canvas></canvas><kbd>R</kbd><span class="sk-nm"></span><span class="orb-n"><b></b><i>${t('YÜK', 'CARGAS')}</i></span>`);
  const cv = b.querySelector('canvas'), g = cv.getContext('2d'), nm = b.querySelector('.sk-nm'), cnt = b.querySelector('.orb-n'), num = cnt.firstChild;
  const back = document.createElement('canvas'), glass = document.createElement('canvas'), fire = createFlame(30), bolt = new Float32Array(BOLTS * PTS * 2);
  let R = 40, r = 30, S = 68, dpr = 1, lava = null, lava2 = null, time = 0, acc = 0, k = 0, boltT = 0, was = '', drawn = -1, n = 0, hold = 0, heat = 0, seen = false;

  function size() {
    const em = ctx.em; R = ctx.tall ? (ctx.w > 700 ? 52 : ctx.w < 350 ? 30 : ctx.w < 380 ? 35 : 39) : ctx.h <= 480 ? 33 : em * 3.55;
    r = R * 0.79; S = Math.ceil(R * 1.95); dpr = Math.min(2, window.devicePixelRatio || 1);
    b.style.width = b.style.height = Math.round(R * 2) + 'px';
    for (const c of [cv, back, glass]) c.width = c.height = Math.round(S * 2 * dpr);
    cv.style.width = cv.style.height = S * 2 + 'px'; cv.style.margin = -S + 'px';
    lava = g.createLinearGradient(0, 0, 0, r * 2); for (const [o, c] of [[0, '#fff4b4'], [0.04, '#ffd23a'], [0.11, '#ff9420'], [0.3, '#ff5418'], [0.62, '#e0261c'], [1, '#9a1030']]) lava.addColorStop(o, c);
    lava2 = g.createLinearGradient(0, 0, 0, r * 2); lava2.addColorStop(0, '#c8281a'); lava2.addColorStop(1, '#5c0c20');
    paintBack(); paintGlass(); drawn = -1;
  }
  const on2 = (c) => { const q = c.getContext('2d'); q.setTransform(dpr, 0, 0, dpr, S * dpr, S * dpr); q.clearRect(-S, -S, S * 2, S * 2); return q; };
  const disc = (q, rad, f, x = 0, y = 0) => { q.beginPath(); q.arc(x, y, rad, 0, TAU); q.fillStyle = f; q.fill(); };
  // the socket: dark iron ring with rivets and four claws that hold the glass
  function paintBack() {
    const q = on2(back), m = q.createLinearGradient(0, -R, 0, R); m.addColorStop(0, '#8d5a72'); m.addColorStop(0.45, '#5a2f4c'); m.addColorStop(1, '#2a1026');
    disc(q, R * 1.05, OUT, 0, R * 0.07); disc(q, R * 1.03, OUT); disc(q, R * 0.965, m);
    q.beginPath(); q.arc(0, 0, R * 0.93, Math.PI * 1.08, Math.PI * 1.92); q.lineWidth = R * 0.05; q.strokeStyle = 'rgba(255,214,190,.55)'; q.stroke();
    for (let i = 0; i < 4; i++) { q.save(); q.rotate(Math.PI / 4 + i * Math.PI / 2); q.beginPath(); q.moveTo(-R * 0.2, -R * 1.02); q.lineTo(0, -R * 1.2); q.lineTo(R * 0.2, -R * 1.02); q.lineTo(R * 0.12, -R * 0.8); q.lineTo(-R * 0.12, -R * 0.8); q.closePath(); q.lineJoin = 'round'; q.lineWidth = R * 0.11; q.strokeStyle = OUT; q.stroke(); q.fillStyle = '#ffb52e'; q.fill(); q.beginPath(); q.moveTo(-R * 0.2, -R * 1.02); q.lineTo(0, -R * 1.2); q.lineTo(-R * 0.02, -R * 0.8); q.lineTo(-R * 0.12, -R * 0.8); q.closePath(); q.fillStyle = '#ffe692'; q.fill(); q.restore(); }
    disc(q, r + R * 0.055, OUT); const d = q.createRadialGradient(0, -r * 0.3, r * 0.1, 0, 0, r); d.addColorStop(0, '#4a2147'); d.addColorStop(1, '#170716'); disc(q, r, d);
  }
  function paintGlass() {
    const q = on2(glass), s = q.createRadialGradient(0, -r * 0.15, r * 0.55, 0, 0, r); s.addColorStop(0, 'rgba(20,4,14,0)'); s.addColorStop(1, 'rgba(60,4,14,.42)'); disc(q, r, s);
    q.beginPath(); q.arc(0, 0, r * 0.86, Math.PI * 1.1, Math.PI * 1.62); q.lineWidth = r * 0.13; q.lineCap = 'round'; q.strokeStyle = 'rgba(255,255,255,.75)'; q.stroke(); disc(q, r * 0.065, 'rgba(255,255,255,.8)', r * 0.42, -r * 0.75);
    q.beginPath(); q.arc(0, 0, r * 0.88, Math.PI * 0.16, Math.PI * 0.42); q.lineWidth = r * 0.07; q.strokeStyle = 'rgba(255,206,150,.5)'; q.stroke();
  }
  // drawn around y = 0, so the gradient always starts at the surface
  const wave = (a, f, v) => { g.beginPath(); g.moveTo(-r, r * 2.2); for (let i = 0; i <= 12; i++) { const x = -r + i * r / 6; g.lineTo(x, a * Math.sin(x / r * f + time * v) + a * 0.5 * Math.sin(x / r * f * 2.3 - time * v * 1.4)); } g.lineTo(r, r * 2.2); g.closePath(); };
  const spark = q => { const a = Math.random() * TAU; q.x = Math.cos(a) * R * 0.9; q.y = Math.sin(a) * R * 0.85; q.u = Math.cos(a) * R * 0.5; q.v = -R * (0.75 + Math.random() * 0.65); q.r = R * (0.17 + Math.random() * 0.13); q.life = 0.4 + Math.random() * 0.35; };
  function crackle() {
    for (let i = 0; i < BOLTS; i++) { const a = Math.random() * TAU, w = 0.5 + Math.random() * 0.7; for (let j = 0; j < PTS; j++) { const u = a + w * j / (PTS - 1), d = R * (0.94 + (j % 2 ? 0.2 : -0.02) * (0.5 + Math.random())), o = (i * PTS + j) * 2; bolt[o] = Math.cos(u) * d; bolt[o + 1] = Math.sin(u) * d; } }
  }
  const bolts = (c, w) => { g.beginPath(); for (let i = 0; i < BOLTS * PTS; i++) i % PTS ? g.lineTo(bolt[i * 2], bolt[i * 2 + 1]) : g.moveTo(bolt[i * 2], bolt[i * 2 + 1]); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  // the funnel: five bands, each a little behind the one above
  function funnel(spin, c, a) {
    g.lineCap = 'round'; g.globalAlpha = a;
    for (let p = 0; p < 2; p++) for (let i = 0; i < 5; i++) {
      const w = r * (0.54 - i * 0.1), x = Math.sin(time * (spin ? 7 : 1.6) - i * 0.9) * r * (spin ? 0.075 : 0.035), y = r * (-0.44 + i * 0.215), s = spin ? time * 9 - i * 1.1 : -0.5 - i * 0.25;
      g.beginPath(); g.ellipse(x, y, w, w * 0.3, -0.1, s, s + 4.7); g.lineWidth = r * (p ? 0.115 : 0.25); g.strokeStyle = p ? c : OUT; g.stroke();
    }
    g.globalAlpha = 1;
  }
  function draw(u) {
    const live = u.ready || u.on, q = !ctx.reduced && live;
    g.setTransform(dpr, 0, 0, dpr, S * dpr, S * dpr); g.clearRect(-S, -S, S * 2, S * 2);
    if (q) fire.draw(g, u.on ? FIRE.gold : FIRE.ember, R * 0.055);
    g.drawImage(back, -S, -S, S * 2, S * 2);
    g.save(); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip();
    const y = r * (1.06 - 2.12 * k), a = k <= 0.01 ? 0 : k > 0.97 ? r * 0.03 : r * 0.07;
    g.translate(0, y - r * 0.08); g.fillStyle = lava2; wave(a * 1.2, 2.6, -1.7); g.fill();
    g.translate(0, r * 0.08); g.fillStyle = lava; wave(a, 3.1, 2.3); g.fill();
    if (k > 0.02 && k < 0.985) { g.lineWidth = r * 0.075; g.strokeStyle = '#fffbe0'; g.stroke(); }
    g.translate(0, -y);
    g.fillStyle = 'rgba(255,236,150,.6)'; g.beginPath(); // bubbles
    for (let i = 0; i < 6; i++) { const f = (time * (0.24 + i * 0.045) + i * 0.37) % 1, x = r * 0.72 * Math.sin(i * 2.4 + f * 2), yy = r - (r - y) * f, d = r * (0.035 + 0.035 * (i % 3)) * Math.min(1, (1 - f) * 5); if (d > 0.3 && k > 0.06) { g.moveTo(x + d, yy); g.arc(x, yy, d, 0, TAU); } }
    g.fill(); g.restore();
    funnel(q, live ? '#fffdf0' : '#ffe9cf', live ? 1 : 0.92);
    g.drawImage(glass, -S, -S, S * 2, S * 2);
    // around the rim: the charge, and the time left while the tornado is on
    const f = u.on ? u.left : u.ready ? 1 : k, low = u.on && f < 0.25, w = R * (u.on ? 0.17 : 0.09), rr = R * 0.9;
    if (u.on) { g.beginPath(); g.arc(0, 0, rr, 0, TAU); g.lineWidth = w + R * 0.07; g.strokeStyle = OUT; g.stroke(); }
    if (f > 0.005) { const e = -Math.PI / 2 + f * TAU; g.lineCap = 'butt'; g.beginPath(); g.arc(0, 0, rr, -Math.PI / 2, e); g.lineWidth = w; g.strokeStyle = low ? (time * 6 % 1 > 0.5 ? '#fff' : '#ff4a34') : live ? '#fff0a8' : '#ffa53a'; g.stroke(); if (u.on) { disc(g, R * 0.14, OUT, Math.cos(e) * rr, Math.sin(e) * rr); disc(g, R * 0.095, '#fff', Math.cos(e) * rr, Math.sin(e) * rr); } }
    if (q) { g.lineJoin = 'round'; bolts('rgba(255,150,40,.55)', R * 0.13); bolts('#fffbe0', R * 0.045); }
  }

  b.title = NAME; b.addEventListener('click', () => press());
  function press() {
    const u = ctx.getState().ult; if (!u || u.on) return;
    if (u.ready) { const c = ctx.boxOf(b); juice.burst(c.x, c.y, 18, 1.8, 'fire'); juice.ring(c.x, c.y, R * 5, '#ffe27a'); ctx.pop(b, 1.3); ctx.actions.ult?.(); }
    else { ctx.shake(b); ctx.click(); ctx.toast(HELP, 'info'); }
  }
  return {
    b, size, press, get r() { return R; },
    update(s, dt) {
      const u = s.ult; if (!seen && (s.runs > 0 || s.layer > 0)) seen = true; // who has been here before finds it in its place, empty or not
      cls(b, 'show', !!u && (u.k > 0 || u.on || u.ready || seen)); if (!u) return;
      if (!seen && (u.k > 0 || u.on || u.ready)) { seen = true; ctx.pop(b, 1.25); }
      if (hold > 0 && !u.on && (hold -= dt) <= 0) cls(cnt, 'ligado', false);
      const mode = u.on ? 'on' : u.ready ? 'ready' : '';
      if (mode !== was) {
        if (mode === 'ready' && s.phase === 'play') { const c = ctx.boxOf(b); juice.burst(c.x, c.y, 14, 1.3, 'fire'); juice.ring(c.x, c.y, R * 4, '#ffb52e'); ctx.pop(b, 1.35); }
        if (mode === 'on') { n = -1; heat = 0; cls(cnt, 'ligado', true); cls(cnt, 'end', false); hold = 0; } else if (was === 'on') { hold = 1.8; cls(cnt, 'end', true); }
        if (!mode) fire.clear();
        was = mode; cls(b, 'ready', mode === 'ready'); cls(b, 'active', mode === 'on'); acc = 1;
      }
      if (u.on && u.n !== n) {
        n = u.n; txt(num, 'x' + (n || 0)); const h = n >= 24 ? 3 : n >= 14 ? 2 : n >= 6 ? 1 : 0; if (h !== heat) { heat = h; cnt.dataset.h = h; }
        cnt.style.transform = `translateX(-50%) scale(${(1 + Math.min(0.75, n * 0.03)).toFixed(2)})`;
        if (n > 0 && !ctx.reduced) num.animate?.([{ transform: 'scale(1.55) rotate(-7deg)' }, { transform: 'scale(.92) rotate(2deg)', offset: 0.55 }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.9,.3,1)' });
      }
      txt(nm, u.ready && !u.on ? t('HAZIR!', 'PRONTO!') : NAME);
      attr(b, 'aria-label', `${NAME}: ${u.on ? t('açık', 'ligado') : u.ready ? t('hazır, tuş R', 'pronto, tecla R') : t(`yüzde ${Math.round((u.k || 0) * 20) * 5} dolu`, `${Math.round((u.k || 0) * 20) * 5} por cento carregado`)}`);
      if (s.phase !== 'play' || s.bars) return;
      // the lava follows the charge softly; while on it drains with the time left
      const goal = (u.on ? u.left : u.ready ? 0.92 : u.k) || 0; time += dt; acc += dt;
      if (Math.abs(goal - k) > 0.001) k += (goal - k) * Math.min(1, dt * (u.on ? 12 : 5)); else k = goal;
      if (ctx.reduced) { const key = Math.round(k * 200) + mode.length * 1000; if (key !== drawn) { drawn = key; draw(u); } return; }
      if (acc < (mode ? (ctx.touch ? 0.03 : 0.012) : 0.05)) return;
      if (mode) { fire.step(acc, u.on ? 46 : 30, spark); if ((boltT -= acc) <= 0) { boltT = 0.05 + Math.random() * 0.05; crackle(); } }
      acc = 0; draw(u);
    },
  };
}

