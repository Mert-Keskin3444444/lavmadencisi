// The Magma Özü tree: a living tree of lava that grows ring by ring out of the magma, up into the stars, and never ends.
// The nodes are buttons, everything behind them is one canvas. Only the rings in view exist, so ring 400 costs as much as ring 1.
// Texts stay in both languages side by side, so this file is copied to en/ as it is.
import { EN } from '../atlas.js';
import { ringIds, nodeOf, ringName, ringNeed, SIDE } from '../magma.js';
import { el, txt, cls, esc } from './dom.js';
import { icon } from './icons.js';
import { fmt, essence } from './format.js';
import { level } from './cards.js';

const t = (tr, en) => (EN ? en : tr), TAU = Math.PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = k => 1 - (1 - k) ** 3;
export const TREE_NAME = t('Magma Özü Ağacı', 'Árvore de Essência de Magma');
const HUES = [20, 336, 282, 208, 158, 46];
const hueOf = r => (r < HUES.length ? HUES[r] : (46 + (r - 5) * 137.508) % 360);
const tone = (r, s, l, a = 1) => `hsla(${hueOf(r).toFixed(1)},${s}%,${l}%,${a})`;
const hash = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// small pictures drawn once per colour
const sprites = new Map();
function sprite(kind, r) {
  const key = kind + Math.round(hueOf(r)); let c = sprites.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.translate(32, 32);
  if (kind === 'glow') { const q = g.createRadialGradient(0, 0, 0, 0, 0, 32); q.addColorStop(0, tone(r, 100, 74, 1)); q.addColorStop(0.3, tone(r, 100, 58, 0.5)); q.addColorStop(1, tone(r, 100, 50, 0)); g.fillStyle = q; g.fillRect(-32, -32, 64, 64); }
  else { // a leaf like a flame, with the dark outline of the whole interface
    const leaf = k => { g.beginPath(); g.moveTo(0, 26 * k); g.bezierCurveTo(-19 * k, 12 * k, -13 * k, -8 * k, 2 * k, -28 * k); g.bezierCurveTo(7 * k, -13 * k, 19 * k, 6 * k, 0, 26 * k); g.closePath(); };
    leaf(1); g.fillStyle = '#14060f'; g.fill(); leaf(0.83); g.fillStyle = tone(r, 92, 54); g.fill(); leaf(0.5); g.translate(0, 5); g.fillStyle = tone(r, 100, 76); g.fill();
  }
  if (sprites.size > 60) sprites.clear(); sprites.set(key, c); return c;
}

export function openTree(ctx, modals, erupt) {
  const { getState, actions } = ctx;
  let api, view, sc, inner, cv, g, card, ess, gain, boom, up, down, raf = 0, last = 0, time = 0, W = 0, V = 0, em = 14, narrow = false, dpr = 1, total = 0, open = 1, tip = 0, grown = 0, sel = null, shown = 0, quake = 0, flash = 0, ro = null, hold = 0, holdN = 0, seenEss = null;
  const groups = new Map(), sparks = [], pulses = [], waves = [];

  // ---------- where everything stands; y is counted upwards from the magma ----------
  const root = () => em * 8, count = r => (r ? 6 : 8);
  const height = r => (narrow ? Math.ceil(count(r) / 2) * 8.8 + 5.4 : r ? 23.5 : 27) * em;
  const base = r => root() + (r ? height(0) + (r - 1) * height(1) : 0);
  const ringAt = y => { const q = y - root() - height(0); return q < 0 ? 0 : 1 + Math.floor(q / height(1)); };
  const trunkX = y => W / 2 + Math.sin(y / (em * 8.5) + 0.4) * em * (narrow ? 0.7 : 1.1);
  function spot(r, j) {
    const n = count(r), P = n / 2, p = j >> 1, side = j & 1 ? 1 : -1, b = base(r); // the first pair hangs lowest and furthest out
    if (narrow) { const y = b + (4.7 + (p + 0.5) * 8.8) * em + side * em * 0.9; return { x: W / 2 + side * W * (0.262 + (p % 2 ? 0.022 : -0.012)), y, from: y - em * 3.4 }; }
    const fx = P === 4 ? [0.43, 0.325, 0.215, 0.115][p] : [0.415, 0.272, 0.13][p], fy = P === 4 ? [6.4, 11.4, 16.6, 22][p] : [6.2, 12, 18.2][p];
    return { x: W / 2 + side * W * fx, y: b + (fy + side * 0.8) * em, from: b + (fy * 0.62 + 0.4) * em };
  }
  const topOf = () => base(open) + em * (narrow ? 13 : 12); // the tree ends in the bud of the next ring
  const st = id => getState().tree?.[id];

  // ---------- nodes ----------
  function build(r) {
    const G = { r, box: el('div', 'mt-ring'), nodes: [] }, shut = r >= open; G.shut = shut; G.box.style.setProperty('--h', hueOf(r).toFixed(1)); cls(G.box, 'shut', shut);
    const plate = el('div', 'mt-pl', `<b>${esc(ringName(r))}</b>${shut ? `<div class="track"><div class="fillb"></div></div><small></small>` : ''}`); G.plate = plate; G.box.append(plate);
    ringIds(r).forEach((id, j) => {
      const d = nodeOf(id); if (!d) return;
      const n = el('button', 'mn', `<span class="mn-o"><span class="mn-k"></span><span class="mn-ic">${icon(shut ? 'lock' : d.ic)}</span></span><b>${shut ? '???' : esc(d.name)}</b><span class="mn-l"></span><span class="mn-s"></span>`);
      n.style.setProperty('--d', (hash(r, j) * -4).toFixed(2) + 's'); n.disabled = shut;
      const o = { id, d, r, j, n, orb: n.querySelector('.mn-o'), k: n.querySelector('.mn-k'), l: n.querySelector('.mn-l'), s: n.querySelector('.mn-s'), lv: -1, star: -1, p: null };
      n.addEventListener('click', () => { if (sel === id && st(id)?.can) buy(1); else { ctx.click(); pick(id); } });
      G.nodes.push(o); G.box.append(n);
    });
    groups.set(r, G); inner.append(G.box); place(G); return G;
  }
  function place(G) {
    const put = (e, x, y) => { e.style.transform = `translate3d(${x.toFixed(1)}px,${(total - y).toFixed(1)}px,0) translate(-50%,-50%)`; };
    put(G.plate, W / 2, base(G.r) + em * 1.5);
    for (const o of G.nodes) { o.p = spot(G.r, o.j); put(o.n, o.p.x, o.p.y - em * 1.2); }
  }
  function visible() {
    const y1 = total - sc.scrollTop + em * 6, y0 = y1 - V - em * 12, a = Math.max(0, ringAt(y0)), b = Math.min(open, ringAt(y1));
    for (const [r, G] of groups) if (r < a - 1 || r > b + 1) { G.box.remove(); groups.delete(r); }
    for (let r = a; r <= b; r++) if (!groups.has(r)) { build(r); upd(getState()); }
    return [a, b];
  }
  const nodeEl = id => { const d = nodeOf(id), G = d && groups.get(d.ring); return G?.nodes.find(o => o.id === id); };

  function measure() {
    const w = view.clientWidth, v = view.clientHeight; if (!w || !v) return;
    const bottom = total ? total - sc.scrollTop - V : 0; W = w; V = v; em = parseFloat(getComputedStyle(view).fontSize) || 14; narrow = W < em * 47; dpr = Math.min(narrow ? 1.75 : 2, devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(V * dpr); cv.style.width = W + 'px'; cv.style.height = V + 'px';
    cls(view, 'slim', narrow); total = topOf() + em * 5; tip = tip || topOf(); inner.style.height = total + 'px'; for (const G of groups.values()) place(G); sc.scrollTop = total - V - bottom;
  }
  function grow(to) { // a new ring opens: the trunk shoots up, the buds burst one after the other
    const old = total, oldTop = sc.scrollTop; open = to; total = topOf() + em * 5; inner.style.height = total + 'px'; sc.scrollTop = oldTop + total - old;
    for (const [r, G] of groups) if (G.shut !== r >= open) { G.box.remove(); groups.delete(r); } else place(G);
    grown = ctx.reduced ? 0 : 1; if (ctx.reduced) tip = topOf(); quake = 1; flash = 1;
    const r = open - 1, target = clamp(total - base(r) - height(r) * 0.5 - V / 2, 0, total - V); glide(target, 1100); visible(); upd(getState());
    const G = groups.get(r) || build(r); if (!ctx.reduced) G.nodes.forEach((o, i) => { o.n.animate?.([{ opacity: 0, scale: 0 }, { opacity: 1, scale: 1.25, offset: 0.7 }, { opacity: 1, scale: 1 }], { duration: 460, delay: 620 + i * 130, easing: 'cubic-bezier(.2,1.2,.4,1)', fill: 'backwards' }); setTimeout(() => { if (raf) burst(o.p.x, o.p.y, r, 14, 1.2); }, 820 + i * 130); });
    waves.push({ x: trunkX(base(r)), y: base(r), t: 0, r, big: 1 }); actions.sound?.('evolveDone', 0.8);
  }
  let glideTo = null;
  function glide(y, ms = 500) { if (ctx.reduced) { sc.scrollTop = y; return; } glideTo = { a: sc.scrollTop, b: y, t: 0, ms }; }

  // ---------- the card of the chosen node ----------
  function pick(id, quiet) {
    const d = nodeOf(id); if (!d || !card) return; const was = sel; sel = id; if (was) cls(nodeEl(was)?.n || card, 'sel', false);
    card.style.setProperty('--h', hueOf(d.ring).toFixed(1));
    card.innerHTML = `<span class="mc-i">${icon(d.ic)}</span><div class="mc-t"><small>${esc(ringName(d.ring))}</small><b>${esc(d.name)}</b><p>${esc(d.desc)}</p></div><div class="mc-v"><span class="mc-n"></span><div class="track"><div class="fillb"></div></div><small class="mc-s"></small></div><div class="mc-f"><button class="btn go mc-1">${icon('essence')}<b></b></button><button class="btn ghost mc-m">${t('En çok al', 'Comprar tudo')}</button></div>`;
    const one = card.querySelector('.mc-1'), max = card.querySelector('.mc-m'), stop = () => { clearTimeout(hold); hold = 0; };
    // held down, it keeps buying, faster and faster
    one.addEventListener('pointerdown', e => { if (e.button) return; stop(); holdN = 0; const go = () => { if (!st(sel)?.can || !one.isConnected) return stop(); buy(holdN > 14 ? Math.min(25, holdN - 12) : 1); holdN++; hold = setTimeout(go, Math.max(60, 230 - holdN * 18)); }; hold = setTimeout(go, 380); });
    for (const e of ['pointerup', 'pointerleave', 'pointercancel']) one.addEventListener(e, stop);
    one.addEventListener('click', () => { if (holdN === 0) buy(1); holdN = 0; }); max.addEventListener('click', () => buy('max'));
    if (!quiet && !ctx.reduced) card.animate?.([{ transform: 'translateY(.5em)', opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 170, easing: 'ease-out' });
    upd(getState());
  }
  function buy(n) {
    const id = sel, a = st(id), lv = a?.level || 0, star = a?.star || 0; if (!a || !card) return; // the window may be closing
    actions.buyTree?.(id, n); const b = st(id), o = nodeEl(id), got = (b?.level || 0) - lv;
    if (got <= 0) { if (!ctx.reduced) for (const e of [o?.orb, card.querySelector('.mc-1')]) e?.animate?.([{ translate: 0 }, { translate: '-5px' }, { translate: '5px' }, { translate: 0 }], { duration: 180 }); return; }
    if (!ctx.reduced && pulses.length < 8) pulses.push({ id, r: nodeOf(id).ring, t: 0, star: (b.star || 0) > star, n: got }); else land({ id, star: (b.star || 0) > star, n: got });
    upd(getState());
  }
  // the light has climbed up the trunk and reaches its node
  function land(p) {
    const o = nodeEl(p.id); if (!o) return; const { x, y } = o.p, r = o.r;
    if (ctx.reduced) return;
    burst(x, y, r, p.star ? 46 : 12, p.star ? 2.1 : 1); waves.push({ x, y, t: 0, r, big: p.star ? 1 : 0 });
    o.orb.animate?.([{ scale: 1 }, { scale: p.star ? 1.55 : 1.22, offset: 0.25 }, { scale: 0.94, offset: 0.6 }, { scale: 1 }], { duration: p.star ? 620 : 300, easing: 'ease-out' });
    const f = el('span', 'mt-f' + (p.star ? ' big' : ''), p.star ? t('KATLANDI!', 'DOBROU!') : '+' + fmt(p.n)); f.style.left = x + 'px'; f.style.top = total - y + 'px'; inner.append(f);
    const an = f.animate?.([{ transform: 'translate(-50%,-30%) scale(.4)', opacity: 0 }, { transform: 'translate(-50%,-150%) scale(1.15)', opacity: 1, offset: 0.3 }, { transform: 'translate(-50%,-210%) scale(1)', opacity: 1, offset: 0.7 }, { transform: 'translate(-50%,-280%) scale(.9)', opacity: 0 }], { duration: p.star ? 1300 : 700, easing: 'ease-out' }); if (an) an.onfinish = () => f.remove(); else f.remove();
    if (p.star) { quake = 0.8; flash = 0.7; for (const G of groups.values()) if (!G.shut) for (const q of G.nodes) if (q !== o && (st(q.id)?.level || 0) > 0) burst(q.p.x, q.p.y, G.r, 5, 0.8); }
  }
  function burst(x, y, r, n, k) { for (let i = 0; i < n && sparks.length < 240; i++) { const a = Math.random() * TAU, v = em * (5 + Math.random() * 13) * k; sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + em * 4, t: 0, life: 0.5 + Math.random() * 0.6, r, s: em * (0.5 + Math.random() * 0.8) * Math.min(1.5, k), leaf: i % 3 === 0, a }); } }

  // ---------- numbers ----------
  function upd(s) {
    if (!card) return;
    const now = Math.max(1, s.treeOpen || 1); if (now > open) grow(now);
    if (seenEss !== s.essence) { if (seenEss !== null && s.essence > seenEss && !ctx.reduced) ess.animate?.([{ scale: 1 }, { scale: 1.2 }, { scale: 1 }], { duration: 260 }); seenEss = s.essence; txt(ess, essence(s.essence || 0)); }
    txt(gain, s.canPrestige ? t(`Şimdi patlatırsan +${essence(s.essenceGain || 0)}`, `Exploda agora: +${essence(s.essenceGain || 0)}`) : t('Patlatmak için Katman 3’e ulaş', 'Chegue à Camada 3 para explodir')); if (boom.disabled !== !s.canPrestige) boom.disabled = !s.canPrestige;
    for (const G of groups.values()) {
      if (G.shut) { const q = s.treeNext || { have: 0, need: ringNeed(open - 1) }, k = clamp(q.have / Math.max(1, q.need), 0, 1), f = G.plate.querySelector('.fillb'); if (f && f._k !== k) { f._k = k; f.style.transform = `translate3d(${(k - 1) * 100}%,0,0)`; } const m = G.plate.querySelector('small'); if (m) txt(m, t(`Açılması için ${level(Math.max(0, q.need - q.have))} seviye daha al`, `Compre mais ${level(Math.max(0, q.need - q.have))} ${q.need - q.have === 1 ? 'nível' : 'níveis'} para abrir`)); continue; }
      for (const o of G.nodes) {
        const a = s.tree?.[o.id], lv = a?.level || 0, max = a && a.level >= (a.max ?? Infinity), from = a?.from || 0, k = max ? 1 : a?.goal ? (lv - from) / Math.max(1, a.goal - from) : lv ? 1 : 0;
        txt(o.l, max ? t(`${lv}, en üst`, `${lv}, no máximo`) : lv ? t(`Sv. ${fmt(lv)}`, `Nv. ${fmt(lv)}`) : t('Yeni', 'Novo')); if (o.kv !== k) { o.kv = k; o.k.style.setProperty('--k', k.toFixed(3)); }
        if (o.star !== (a?.star || 0)) { o.star = a?.star || 0; txt(o.s, o.star ? '★' + (o.star > 1 ? ' ' + fmt(o.star) : '') : ''); }
        cls(o.n, 'can', a?.can); cls(o.n, 'own', lv > 0); cls(o.n, 'sel', o.id === sel); cls(o.n, 'fresh', !lv);
      }
    }
    if (!sel) return; const a = s.tree?.[sel], q = c => card.querySelector(c); if (!a) return;
    const lv = a.level, max = lv >= (a.max ?? Infinity), from = a.from || 0, side = SIDE[nodeOf(sel).kind];
    const line = a.value != null && a.value !== '' ? `<b>${esc(a.value)}</b>${max || !a.next || a.next === a.value ? '' : `<i>→</i><b class="up">${esc(a.next)}</b>`}${a.unit ? `<small>${esc(a.unit)}</small>` : ''}` : `<b>${t('Seviye', 'Nível')} ${fmt(lv)}</b>`, vn = q('.mc-n'); if (vn._h !== line) { vn._h = line; vn.innerHTML = line; }
    const k = max ? 1 : a.goal ? clamp((lv - from) / Math.max(1, a.goal - from), 0, 1) : 0; q('.fillb').style.transform = `translate3d(${(k - 1) * 100}%,0,0)`; cls(q('.mc-v .track'), 'none', !a.goal && !max);
    txt(q('.mc-s'), max ? t('Son seviyede', 'No último nível') : a.goal ? t(`Sv. ${level(lv)} · ${level(a.goal)}. seviyede ${side ? 'bütün kazancın' : 'gücü'} katlanır`, `Nv. ${level(lv)} · dobra ${side ? 'todos os ganhos' : 'a força'} no ${level(a.goal)}`) : t(`Sv. ${level(lv)}`, `Nv. ${level(lv)}`));
    txt(q('.mc-1 b'), max ? t('Tamam', 'Completo') : essence(a.cost)); cls(q('.mc-1'), 'off', !a.can); cls(q('.mc-m'), 'off', !a.can);
  }

  // ---------- the picture ----------
  function branch(x0, y0, x1, y1) { g.beginPath(); g.moveTo(x0, y0); const dx = x1 - x0, dy = y1 - y0; g.bezierCurveTo(x0 + dx * 0.22, y0 + dy * 0.2, x0 + dx * 0.42, y1 - dy * 0.05, x1, y1); }
  const along = (o, k, out) => { const x0 = trunkX(o.p.from), y0 = o.p.from, dx = o.p.x - x0, dy = o.p.y - y0, a = (1 - k) ** 3, b = 3 * k * (1 - k) ** 2, c = 3 * k * k * (1 - k), d = k ** 3; out.x = a * x0 + b * (x0 + dx * 0.22) + c * (x0 + dx * 0.42) + d * o.p.x; out.y = a * y0 + b * (y0 + dy * 0.2) + c * (o.p.y - dy * 0.05) + d * o.p.y; return out; };
  const P = { x: 0, y: 0 };
  function draw(dt) {
    const S = total - sc.scrollTop, Y = y => S - y, yTop = S, yBot = S - V, [ra, rb] = [Math.max(0, ringAt(yBot)), Math.min(open, ringAt(yTop))], calm = ctx.reduced;
    if (grown > 0) { grown = Math.max(0, grown - dt / 1.1); const k = ease(1 - grown); tip = topOf() - (1 - k) * height(open); } else tip = topOf();
    g.setTransform(dpr, 0, 0, dpr, 0, 0); const sx = quake > 0 ? Math.sin(time * 71) * quake * em * 0.35 : 0, sy = quake > 0 ? Math.sin(time * 57) * quake * em * 0.3 : 0; quake = Math.max(0, quake - dt * 2.2);
    // the sky: magma at the bottom, then every ring its own colour, darker and with more stars the higher it gets
    const mid = r => base(r) + height(r) * 0.5, bg = g.createLinearGradient(0, 0, 0, V), flow = g.createLinearGradient(0, 0, 0, V), rock = g.createLinearGradient(0, 0, 0, V);
    for (let r = rb + 1; r >= Math.max(0, ra - 1); r--) { const o = clamp(Y(mid(r)) / V, 0, 1), hi = Math.min(1, r / 7); bg.addColorStop(o, `hsl(${hueOf(r)},${58 - hi * 14}%,${15 - hi * 5}%)`); flow.addColorStop(o, tone(r, 100, 60)); rock.addColorStop(o, tone(r, 46, 20)); }
    g.fillStyle = bg; g.fillRect(0, 0, W, V); g.translate(sx, sy);
    // far clouds of light, drifting slower than the tree
    g.globalCompositeOperation = 'lighter';
    { const cell = em * 17, off = yTop * 0.6; for (let i = Math.floor((off - V) / cell) - 1; i <= Math.ceil(off / cell) + 1; i++) { const h = hash(i, 77), s = em * (26 + h * 22), rr = ringAt(yTop - (off - i * cell) / 1); g.globalAlpha = 0.1 + h * 0.09; g.drawImage(sprite('glow', Math.max(0, rr + (h > 0.5 ? 1 : 0))), W * (i & 1 ? 0.12 : 0.88) + (h - 0.5) * W * 0.3 - s / 2, off - i * cell - s / 2, s, s); } }
    g.globalCompositeOperation = 'source-over';
    // stars, two depths
    for (let d = 0; d < 2; d++) { const cell = em * (d ? 7 : 5), par = d ? 0.72 : 0.45, off = yTop * par, i0 = Math.floor((off - V) / cell), i1 = Math.ceil(off / cell), n = Math.ceil(W / cell); for (let i = i0; i <= i1; i++) for (let j = 0; j < n; j++) { const h = hash(i * 2 + d, j), hi = clamp((yTop - base(1)) / height(1) * 0.35, 0.12, 1); if (h > 0.55 * hi + 0.1) continue; const x = (j + hash(i, j * 7 + d)) * cell, y = off - (i + hash(i * 5, j)) * cell, tw = 0.5 + 0.5 * Math.sin(time * (0.8 + h * 3) + h * 40), s = (d ? 2.4 : 1.6) * (0.6 + h * 1.6); g.globalAlpha = (0.25 + 0.6 * tw) * hi; g.fillStyle = d && h < 0.12 ? tone(rb, 100, 80) : '#ffe9dc'; g.fillRect(x, y, s, s); } }
    g.globalAlpha = 1; g.lineCap = 'round'; g.lineJoin = 'round';
    const lit = [], dash = -time * em * 5;
    // branches
    for (let r = ra; r <= rb; r++) {
      const G = groups.get(r); if (!G) continue;
      for (const o of G.nodes) {
        const lv = G.shut ? 0 : st(o.id)?.level || 0, grow1 = r === open - 1 && grown > 0 ? clamp((1 - grown) * 1.6 - 0.3 - o.j * 0.05, 0, 1) : 1; if (o.p.from > tip || grow1 <= 0) continue;
        const x0 = trunkX(o.p.from), y0 = Y(o.p.from), x1 = x0 + (o.p.x - x0) * grow1, y1 = Y(o.p.from + (o.p.y - o.p.from) * grow1), w = em * (lv ? 0.62 + Math.min(0.5, lv * 0.012) : 0.5);
        branch(x0, y0, x1, y1); g.strokeStyle = '#14060f'; g.lineWidth = w + em * 0.5; g.globalAlpha = G.shut ? 0.55 : 1; g.stroke(); g.strokeStyle = tone(r, lv ? 52 : 26, lv ? 26 : 17); g.lineWidth = w; g.stroke(); g.globalAlpha = 1;
        if (lv) { lit.push(o); g.strokeStyle = tone(r, 100, 56, 0.95); g.lineWidth = w * 0.52; g.stroke(); g.setLineDash([em * 0.9, em * 1.7]); g.lineDashOffset = dash - o.j * 9; g.strokeStyle = tone(r, 100, 84); g.lineWidth = w * 0.26; g.stroke(); g.setLineDash([]); }
      }
    }
    // the trunk
    const lo = Math.max(em * 2.2, yBot - em * 2), hi = Math.min(tip, yTop + em * 2), step = em * 1.1, wide = y => em * (narrow ? 0.72 : 1) * (0.75 + 1.75 * Math.sqrt(clamp((tip - y) / (em * 60), 0, 1)) + (y < root() ? (1 - y / root()) ** 2 * 3 : 0)) * (y > tip - em * 5 ? Math.sqrt(clamp((tip - y) / (em * 5), 0.02, 1)) : 1);
    if (hi > lo) {
      const pts = []; for (let y = lo; y < hi; y += step) pts.push(y); pts.push(hi);
      const body = grow2 => { g.beginPath(); for (let i = 0; i < pts.length; i++) { const y = pts[i], w = wide(y) + grow2 + Math.sin(y / em * 1.9) * em * 0.12; g[i ? 'lineTo' : 'moveTo'](trunkX(y) - w, Y(y)); } for (let i = pts.length - 1; i >= 0; i--) { const y = pts[i], w = wide(y) + grow2 + Math.sin(y / em * 1.6 + 2) * em * 0.12; g.lineTo(trunkX(y) + w, Y(y)); } g.closePath(); };
      if (yBot < root()) { g.strokeStyle = '#14060f'; for (let p = 0; p < 2; p++) { for (let i = -2; i <= 2; i++) { if (!i) continue; g.beginPath(); g.moveTo(trunkX(root() * 0.7) + i * em * 0.8, Y(root() * 0.75)); g.quadraticCurveTo(W / 2 + i * em * 3.2, Y(root() * 0.6), W / 2 + i * em * (4.6 + Math.abs(i)), Y(em * 1.4)); g.lineWidth = em * (p ? 1 : 1.55); g.stroke(); } g.strokeStyle = tone(0, 46, 20); } }
      body(em * 0.28); g.fillStyle = '#14060f'; g.fill(); body(0); g.fillStyle = rock; g.fill();
      g.beginPath(); for (let i = 0; i < pts.length; i++) { const y = pts[i]; g[i ? 'lineTo' : 'moveTo'](trunkX(y) - wide(y) * 0.86 + Math.sin(y / em * 1.9) * em * 0.12, Y(y)); } g.strokeStyle = 'rgba(255,220,190,.2)'; g.lineWidth = em * 0.16; g.stroke();
      for (let q = 0; q < 3; q++) { // three streams of lava wind around each other
        g.beginPath(); for (let i = 0; i < pts.length; i++) { const y = pts[i], x = trunkX(y) + wide(y) * 0.56 * Math.sin(y / em * 0.42 + q * 2.1 + (calm ? 0 : time * 0.35)); g[i ? 'lineTo' : 'moveTo'](x, Y(y)); }
        g.strokeStyle = flow; g.globalAlpha = 0.28; g.lineWidth = em * 1.15; g.stroke(); g.globalAlpha = 1; g.lineWidth = em * 0.44; g.stroke(); g.setLineDash([em * 1.2, em * 2.4]); g.lineDashOffset = -dash * 1.3 * -1 + q * 20; g.strokeStyle = '#fff3c8'; g.lineWidth = em * 0.17; g.globalAlpha = 0.9; g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
      }
    }
    // the bud at the very top breathes
    if (yTop > tip - em * 6) { const k = 1 + Math.sin(time * 2.4) * 0.12 + grown, s = em * 9 * k; g.globalCompositeOperation = 'lighter'; g.drawImage(sprite('glow', open), trunkX(tip) - s / 2, Y(tip) - s / 2, s, s); g.globalCompositeOperation = 'source-over'; }
    // light and leaves around everything that has been bought
    g.globalCompositeOperation = 'lighter';
    for (const o of lit) { const s = em * (7.5 + Math.sin(time * 1.7 + o.j) * 0.5 + Math.min(4, (o.star || 0) * 0.6)); g.globalAlpha = 0.55; g.drawImage(sprite('glow', o.r), o.p.x - s / 2, Y(o.p.y) - s / 2, s, s); }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    for (const o of lit) {
      const lv = st(o.id)?.level || 0, n = Math.min(narrow ? 6 : 9, 2 + Math.floor(Math.sqrt(lv) * 1.4)), img = sprite('leaf', o.r);
      for (let i = 0; i < n; i++) { const h = hash(o.r * 8 + o.j, i), k = 0.3 + 0.62 * (i + h) / n, side = i % 2 ? 1 : -1, s = em * (1.15 + h * 0.8), sway = calm ? 0 : Math.sin(time * 1.8 + h * 20) * 0.16; along(o, k, P); g.save(); g.translate(P.x, Y(P.y)); g.rotate(side * (0.75 + h * 0.5) + sway); g.drawImage(img, -s / 2, -s * 1.05, s, s * 1.15); g.restore(); }
    }
    // stars earned: small lights circling the node
    for (const o of lit) { const n = Math.min(6, o.star || 0); for (let i = 0; i < n; i++) { const a = time * (0.9 + (o.star > 6 ? 0.8 : 0)) + i / n * TAU, s = em * 1.05; g.drawImage(sprite('glow', o.r + 5), o.p.x + Math.cos(a) * em * 3.15 - s / 2, Y(o.p.y) + Math.sin(a) * em * 3.15 - s / 2, s, s); } }
    // magma
    if (yBot < root() * 0.6) { const y0 = root() * 0.32, q = g.createLinearGradient(0, Y(y0 + em), 0, Y(0)); q.addColorStop(0, '#ffe27a'); q.addColorStop(0.25, '#ff8a24'); q.addColorStop(1, '#a01a12'); for (let p = 0; p < 2; p++) { g.beginPath(); g.moveTo(-20, V + 30); for (let x = -20; x <= W + 30; x += em * 1.4) g.lineTo(x, Y(y0 + Math.sin(x / em * 0.5 + time * 1.1) * em * 0.32 + Math.sin(x / em * 0.21 - time * 0.7) * em * 0.42 + (p ? 0 : em * 0.3))); g.lineTo(W + 30, V + 30); g.closePath(); g.fillStyle = p ? q : '#14060f'; g.fill(); } if (!calm && Math.random() < dt * 9) sparks.push({ x: Math.random() * W, y: y0, vx: (Math.random() - 0.5) * em * 2, vy: em * (3 + Math.random() * 4), t: 0, life: 2.6, r: 0, s: em * (0.35 + Math.random() * 0.5), soft: true }); }
    if (!calm && lit.length && Math.random() < dt * 7) { const o = lit[Math.floor(Math.random() * lit.length)]; sparks.push({ x: o.p.x + (Math.random() - 0.5) * em * 4, y: o.p.y, vx: (Math.random() - 0.5) * em, vy: em * (1.5 + Math.random() * 2), t: 0, life: 1.8, r: o.r, s: em * (0.3 + Math.random() * 0.45), soft: true }); }
    // light that climbs from the magma to the node that was bought
    g.globalCompositeOperation = 'lighter';
    for (let i = pulses.length - 1; i >= 0; i--) {
      const p = pulses[i], o = nodeEl(p.id); p.t += dt / (p.star ? 0.62 : 0.4); if (!o || p.t >= 1) { pulses.splice(i, 1); land(p); continue; }
      const y0 = Math.max(em * 3, Math.min(yBot, o.p.from - em * 8)); for (let q = 0; q < 7; q++) { const k = p.t - q * 0.035; if (k <= 0) break; if (k < 0.6) { P.y = y0 + (o.p.from - y0) * (k / 0.6); P.x = trunkX(P.y); } else along(o, (k - 0.6) / 0.4, P); const s = em * (p.star ? 7 : 4.6) * (1 - q * 0.11); g.drawImage(sprite('glow', q > 2 ? p.r : p.r + 5), P.x - s / 2, Y(P.y) - s / 2, s, s); }
    }
    for (let i = waves.length - 1; i >= 0; i--) { const w = waves[i]; w.t += dt / (w.big ? 0.9 : 0.45); if (w.t >= 1) { waves.splice(i, 1); continue; } g.beginPath(); g.arc(w.x, Y(w.y), ease(w.t) * (w.big ? Math.max(W, V) * 0.8 : em * 6), 0, TAU); g.strokeStyle = tone(w.r, 100, 72, (1 - w.t) ** 1.5); g.lineWidth = em * (w.big ? 1.5 : 0.6) * (1 - w.t); g.stroke(); }
    g.globalCompositeOperation = 'source-over';
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i]; p.t += dt; if (p.t >= p.life) { sparks[i] = sparks[sparks.length - 1]; sparks.pop(); continue; }
      const k = p.t / p.life; p.x += p.vx * dt; p.y += p.vy * dt; if (!p.soft) { p.vx *= 1 - 2.2 * dt; p.vy -= em * 26 * dt; } else p.x += Math.sin(time * 2 + p.s) * em * dt;
      g.globalAlpha = p.soft ? Math.sin(k * Math.PI) : 1 - k * k; if (p.leaf) { g.save(); g.translate(p.x, Y(p.y)); g.rotate(p.a + time * 5); const s = p.s * 1.5; g.drawImage(sprite('leaf', p.r), -s / 2, -s / 2, s, s); g.restore(); } else { const s = p.s * 2.4; g.drawImage(sprite('glow', p.r), p.x - s / 2, Y(p.y) - s / 2, s, s); }
    }
    g.globalAlpha = 1; if (flash > 0) { flash = Math.max(0, flash - dt * 2.4); g.fillStyle = `rgba(255,240,200,${(flash * 0.4).toFixed(3)})`; g.fillRect(-40, -40, W + 80, V + 80); }
  }
  function frame(now) {
    raf = requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; if (!W || !view.isConnected) return; if (!ctx.reduced) time += dt;
    if (glideTo) { const q = glideTo; q.t += dt * 1000 / q.ms; sc.scrollTop = q.a + (q.b - q.a) * (q.t >= 1 ? 1 : q.t < 0.5 ? 2 * q.t * q.t : 1 - (2 - 2 * q.t) ** 2 / 2); if (q.t >= 1) glideTo = null; }
    if (++shown % 3 === 0 || glideTo) visible(); if (shown % 12 === 0) edges(); draw(dt);
  }
  // arrows for what can be bought outside the picture
  function edges() {
    const s = getState(), y1 = total - sc.scrollTop, y0 = y1 - V; let a = 0, b = 0;
    for (const id in s.tree) { if (!s.tree[id].can) continue; const d = nodeOf(id); if (!d || d.ring >= open) continue; const y = spot(d.ring, d.slot).y; if (y > y1) a++; else if (y < y0) b++; }
    cls(up, 'on', a > 0); cls(down, 'on', b > 0);
  }
  const jump = dir => { ctx.click(); const s = getState(), y1 = total - sc.scrollTop, y0 = y1 - V; let best = null; for (const id in s.tree) { if (!s.tree[id].can) continue; const d = nodeOf(id); if (!d || d.ring >= open) continue; const y = spot(d.ring, d.slot).y; if (dir > 0 ? y > y1 && (!best || y < best.y) : y < y0 && (!best || y > best.y)) best = { y, id }; } if (best) { glide(clamp(total - best.y - V / 2, 0, total - V)); pick(best.id); } };

  modals.open({ id: 'tree', title: TREE_NAME, ic: 'essence', cls: 'wide mt', build(b, m) {
    api = m; const s = getState(); open = Math.max(1, s.treeOpen || 1);
    const h = el('div', 'tr-h', `<div class="tr-e">${icon('essence')}<b></b><span>${t('Magma Özü', 'Essência de Magma')}</span></div>`); ess = h.querySelector('b');
    const p = el('div', 'tr-p'); gain = el('span', 'tr-g'); boom = el('button', 'btn go', `<span>${t('Volkanı patlat', 'Explodir o vulcão')}</span>`); boom.addEventListener('click', () => { if (!boom.disabled) { ctx.click(); erupt(); } }); p.append(gain, boom); h.append(p);
    view = el('div', 'mt-v'); cv = el('canvas'); g = cv.getContext('2d'); sc = el('div', 'mt-sc'); sc.tabIndex = -1; inner = el('div', 'mt-in'); sc.append(inner);
    up = el('button', 'mt-a up', icon('arrow')); down = el('button', 'mt-a dn', icon('arrow')); up.setAttribute('aria-label', t('Yukarıda alabileceğin güçler var', 'Há poderes à venda mais acima')); down.setAttribute('aria-label', t('Aşağıda alabileceğin güçler var', 'Há poderes à venda mais abaixo')); up.addEventListener('click', () => jump(1)); down.addEventListener('click', () => jump(-1));
    view.append(cv, sc, up, down); card = el('div', 'mt-c'); b.append(h, view, card);
    for (const e of ['pointerdown', 'wheel']) sc.addEventListener(e, () => { glideTo = null; }, { passive: true });
    measure(); ro = new ResizeObserver(measure); ro.observe(view);
    // start where something can be bought: the cheapest one, else the newest ring
    let best = null; for (const id in s.tree) { const a = s.tree[id], d = nodeOf(id); if (a.can && d && d.ring < open && (!best || a.cost < best.cost)) best = { id, cost: a.cost }; }
    const first = best?.id || ringIds(open - 1)[0]; pick(first, true); last = performance.now(); raf = requestAnimationFrame(frame);
    const focus = () => { const d = nodeOf(first); sc.scrollTop = clamp(total - (open === 1 ? 0 : base(d.ring) + height(d.ring) * 0.5) - (open === 1 ? V : V / 2), 0, total); visible(); upd(getState()); }; focus(); requestAnimationFrame(() => { measure(); focus(); });
  }, update: upd, onGone() { cancelAnimationFrame(raf); raf = 0; clearTimeout(hold); ro?.disconnect(); groups.clear(); card = null; } });
}
