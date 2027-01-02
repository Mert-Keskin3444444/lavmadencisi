// Small flying things on top of the interface: ore that flies into the money box, shards, rings, stars behind big numbers, confetti.
// Everything comes from pools made at start and moves with transform and opacity only.
import { el } from './dom.js';
import { icon } from './icons.js';

const PAL = { gold: ['#ffe27a', '#ffb52e', '#ff7a1c', '#fff6d0'], fire: ['#fff3b0', '#ffb52e', '#ff5a1c', '#d92b16'], mint: ['#d8ffe8', '#6df0ad', '#2bbf74', '#fff6d0'], party: ['#ffcf3a', '#ff4f86', '#46d8ff', '#6df0ad', '#b98aff', '#fff6d0'] };
const STAR = `<svg viewBox="-50 -50 100 100">${[['#14060f', 50], ['var(--c)', 43], ['#fff', 26]].map(([f, r]) => `<path fill="${f}" ${f === '#fff' ? 'opacity=".5"' : ''} d="M${[...Array(28).keys()].map((i) => { const a = i / 28 * 6.2832, d = i % 2 ? r * 0.7 : i % 4 ? r * 0.88 : r; return (Math.cos(a) * d).toFixed(1) + ' ' + (Math.sin(a) * d).toFixed(1); }).join('L')}Z"/>`).join('')}</svg>`;

export function createJuice(ctx, layer, under = layer) {
  const pool = (n, c, html, to = layer) => { const a = Array.from({ length: n }, () => { const e = el('div', c, html); to.append(e); return { e, a: null }; }); let i = 0; return () => { const o = a[i]; i = (i + 1) % n; o.a?.cancel(); return o; }; };
  const star = pool(5, 'jc-star', STAR, under), ring = pool(5, 'jc-ring'), shard = pool(56, 'jc-shard'), ore = pool(16, 'jc-ore', icon('gem'));
  const run = (o, frames, time, delay = 0, easing = 'linear') => { if (!o.e.animate) return null; return (o.a = o.e.animate(frames, { duration: time, delay, easing, fill: 'backwards' })); };
  const at = (x, y, s = '') => `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) ${s}`;
  const api = {
    target: () => ({ x: 40, y: 40 }), arrived: null,
    burst(x, y, count = 10, power = 1, pal = 'gold') {
      if (ctx.reduced) return; const c = PAL[pal] || PAL.gold, em = ctx.em, a0 = Math.random() * 6.28;
      for (let i = 0; i < count; i++) {
        const o = shard(), a = a0 + i / count * 6.2832 + Math.random() * 0.5, d = em * (2.4 + Math.random() * 2.8) * power, s = (0.5 + Math.random() * 0.75) * Math.min(1.5, power), dx = Math.cos(a) * d, dy = Math.sin(a) * d, r = Math.random() * 360;
        o.e.style.background = c[i % c.length];
        run(o, [{ transform: at(x, y, `rotate(${r}deg) scale(${s * 0.4})`), opacity: 1, easing: 'cubic-bezier(.1,.8,.3,1)' }, { transform: at(x + dx, y + dy, `rotate(${r + 160}deg) scale(${s})`), opacity: 1, offset: 0.55, easing: 'ease-in' }, { transform: at(x + dx * 1.12, y + dy + em * 2.2, `rotate(${r + 300}deg) scale(0)`), opacity: 1 }], 420 + Math.random() * 260);
      }
    },
    ring(x, y, size, color = '#fff3b0', time = 460) {
      if (ctx.reduced) return; const o = ring(); o.e.style.borderColor = color; const k = size / 100;
      run(o, [{ transform: at(x, y, 'scale(.08)'), opacity: 1 }, { transform: at(x, y, `scale(${k})`), opacity: 0 }], time, 0, 'cubic-bezier(.1,.7,.3,1)');
    },
    star(x, y, size, color, time = 620) {
      if (ctx.reduced) return; const o = star(), k = size / 100, r = Math.random() * 30 - 15; o.e.style.setProperty('--c', color);
      run(o, [{ transform: at(x, y, `rotate(${r - 25}deg) scale(0)`), opacity: 1, easing: 'cubic-bezier(.2,1.5,.4,1)' }, { transform: at(x, y, `rotate(${r}deg) scale(${k})`), opacity: 1, offset: 0.24 }, { transform: at(x, y, `rotate(${r + 9}deg) scale(${k * 0.93})`), opacity: 0.95, offset: 0.62, easing: 'ease-in' }, { transform: at(x, y, `rotate(${r + 24}deg) scale(${k * 0.3})`), opacity: 0 }], time);
    },
    // ore flies from a point on the screen into the money box
    fly(x, y, count) {
      if (ctx.reduced) { api.arrived?.(); return; } const t = api.target(), em = ctx.em; if (!t) return;
      for (let i = 0; i < count; i++) {
        const o = ore(), a = Math.random() * 6.28, d = em * (1.5 + Math.random() * 3.5), mx = x + Math.cos(a) * d, my = y + Math.sin(a) * d * 0.8 - em * 1.5, s = 0.75 + Math.random() * 0.45, qx = (mx + t.x) / 2 + (Math.random() - 0.5) * em * 6, qy = Math.min(my, t.y + (my - t.y) * 0.35) - em * Math.random() * 3;
        const an = run(o, [{ transform: at(x, y, 'scale(.2)'), opacity: 0, easing: 'cubic-bezier(.1,.8,.3,1)' }, { transform: at(mx, my, `scale(${s}) rotate(${a * 20}deg)`), opacity: 1, offset: 0.3, easing: 'cubic-bezier(.5,0,.8,.6)' }, { transform: at(qx, qy, `scale(${s * 0.95}) rotate(${a * 40}deg)`), opacity: 1, offset: 0.7, easing: 'cubic-bezier(.2,.4,.6,1)' }, { transform: at(t.x, t.y, 'scale(.55)'), opacity: 1 }], 620 + i * 42);
        if (an && (i === 0 || i === count - 1)) an.onfinish = () => api.arrived?.(i > 0);
      }
    },
    confetti() {
      if (ctx.reduced) return; const { w, h, em } = ctx, c = PAL.party;
      for (let i = 0; i < 48; i++) {
        const o = shard(), left = i % 2, x0 = left ? -10 : w + 10, y0 = h * (0.55 + Math.random() * 0.2), px = x0 + (left ? 1 : -1) * w * (0.1 + Math.random() * 0.42), py = h * (0.06 + Math.random() * 0.3), r = Math.random() * 360, s = 0.8 + Math.random() * 0.7;
        o.e.style.background = c[i % c.length];
        run(o, [{ transform: at(x0, y0, `rotate(${r}deg) scale(${s})`), opacity: 1, easing: 'cubic-bezier(.1,.7,.4,1)' }, { transform: at(px, py, `rotate(${r + 260}deg) scale(${s},${s * 0.5})`), opacity: 1, offset: 0.32, easing: 'cubic-bezier(.5,0,.8,.8)' }, { transform: at(px + (Math.random() - 0.5) * em * 14, h * 0.75 + Math.random() * h * 0.3, `rotate(${r + 760}deg) scale(${s * 0.7},${s})`), opacity: 0 }], 1700 + Math.random() * 1100, Math.random() * 180);
      }
    },
  };
  return api;
}
