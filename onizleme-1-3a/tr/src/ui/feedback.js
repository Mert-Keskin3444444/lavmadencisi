import { el, cls, txt, esc } from './dom.js';
import { icon } from './icons.js';

const LIFE = { money: 1000, crit: 1300, perfect: 1350, combo: 1200, bad: 1300, robot: 850 };

export function createFloats(ctx, parent) {
  const pool = [];
  for (let i = 0; i < 24; i++) { const e = el('div', 'float'); parent.append(e); pool.push({ e, a: null }); }
  let next = 0, side = 1;
  return function float(x, y, text, kind = 'money') {
    const it = pool[next]; next = (next + 1) % pool.length;
    if (!LIFE[kind]) kind = 'money';
    it.a?.cancel();
    txt(it.e, text);
    if (it.kind !== kind) { it.kind = kind; it.e.className = 'float f-' + kind; }
    side = -side;
    const big = kind === 'perfect' || kind === 'crit';
    const jx = (big ? 0 : side * (8 + Math.random() * 20)), mx = ctx.big ? 90 : 60;
    const rise = ctx.big ? (big ? 92 : 76) : ctx.h < 480 ? 34 : 54;
    // never rise into the top panels
    x = Math.max(mx, Math.min(ctx.w - mx, x + jx)); y = Math.max((ctx.big ? 165 : ctx.h < 480 ? 95 : 185) + rise, y);
    const rot = big ? 0 : side * 3;
    const at = (dy, s) => `translate3d(${x}px,${y - dy}px,0) translate(-50%,-50%) rotate(${rot}deg) scale(${s})`;
    if (!it.e.animate) return;
    it.a = it.e.animate(ctx.reduced
      ? [{ transform: at(20, 1), opacity: 1 }, { transform: at(20, 1), opacity: 1, offset: 0.7 }, { transform: at(20, 1), opacity: 0 }]
      : [{ transform: at(0, 0.3), opacity: 0, easing: 'cubic-bezier(.2,1.6,.4,1)' }, { transform: at(rise * 0.35, big ? 1.22 : 1.12), opacity: 1, offset: 0.16, easing: 'ease-out' }, { transform: at(rise * 0.5, 1), opacity: 1, offset: 0.32 }, { transform: at(rise * 0.85, 1), opacity: 1, offset: 0.7 }, { transform: at(rise, 0.9), opacity: 0 }],
    { duration: LIFE[kind], fill: 'both' });
  };
}

export function createToasts(ctx, parent) {
  const box = el('div', 'toasts'); box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite');
  parent.append(box);
  const list = [];
  const IC = { info: 'gem', danger: 'flame', win: 'trophy' };
  function drop(i) { const o = list.splice(i, 1)[0]; cls(o.e, 'on', false); setTimeout(() => o.e.remove(), 260); }
  return {
    toast(text, kind = 'info') {
      if (!IC[kind]) kind = 'info';
      const same = list.find((o) => o.text === text);
      if (same) { same.left = 3.2; return; }
      const e = el('div', 'toast t-' + kind, `${icon(IC[kind])}<span>${esc(text)}</span>`);
      box.append(e);
      list.push({ e, text, left: Math.max(2.8, 1.6 + text.length * 0.05) });
      requestAnimationFrame(() => requestAnimationFrame(() => cls(e, 'on', true)));
      const max = ctx.big ? 3 : 2;
      while (list.length > max) drop(0);
    },
    update(dt) { for (let i = list.length - 1; i >= 0; i--) if ((list[i].left -= dt) <= 0) drop(i); },
    clear() { while (list.length) drop(0); },
  };
}

export function createBanner(ctx, parent) {
  const e = el('div', 'banner', '<div class="bn-bg"></div><div class="bn-t"></div><div class="bn-s"></div>');
  parent.append(e);
  const [, t, s] = e.children;
  let left = 0;
  return {
    show(title, sub, kind = 'info', seconds = 2.4) {
      txt(t, title); txt(s, sub || '');
      cls(e, 'b-danger', kind === 'danger'); cls(e, 'b-win', kind === 'win'); cls(e, 'b-info', kind !== 'danger' && kind !== 'win');
      cls(e, 'nosub', !sub);
      left = seconds || 2.4; cls(e, 'on', true); cls(ctx.root, 'bn', true);
      if (!ctx.reduced) t.animate?.([{ transform: 'scale(1.7)', opacity: 0 }, { transform: 'scale(.94)', opacity: 1, offset: 0.6 }, { transform: 'scale(1)', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.9,.3,1)' });
    },
    update(dt) { if (left > 0 && (left -= dt) <= 0) this.clear(); },
    clear() { left = 0; cls(e, 'on', false); cls(ctx.root, 'bn', false); },
  };
}
