import { el, cls, txt, esc } from './dom.js';
import { icon } from './icons.js';

const LIFE = { money: 1050, crit: 1500, perfect: 1450, combo: 1250, bad: 1300, robot: 850 };
const STAR = { crit: ['#ff3f8e', 11], perfect: ['#1fbf74', 13] };

export function createFloats(ctx, parent, juice) {
  const pool = [];
  for (let i = 0; i < 24; i++) { const e = el('div', 'float'); parent.append(e); pool.push({ e, a: null }); }
  // two numbers at the same place within a moment climb onto each other instead of covering each other
  const px = new Float32Array(6), py = new Float32Array(6), pt = new Float64Array(6); let next = 0, side = 1, slot = 0;
  return function float(x, y, text, kind = 'money') {
    const it = pool[next]; next = (next + 1) % pool.length;
    if (!LIFE[kind]) kind = 'money';
    it.a?.cancel();
    txt(it.e, text);
    if (it.kind !== kind) { it.kind = kind; it.e.className = 'float f-' + kind; }
    side = -side;
    const big = kind === 'perfect' || kind === 'crit', em = ctx.em, now = performance.now();
    // a longer streak and a bigger payout shout louder
    const streak = kind === 'perfect' ? +(/x(\d+)/.exec(text)?.[1] || 1) : 1, loud = big ? Math.min(1.45, 1.05 + streak * 0.05) : 1;
    if (text.charCodeAt(0) === 43 && (kind === 'money' || kind === 'crit')) juice.fly(x, y, kind === 'crit' ? 9 : 5);
    const jx = (big ? 0 : side * (8 + Math.random() * 20)), mx = Math.min(ctx.w / 2, em * (2 + text.length * (big ? 0.72 * loud : 0.52)));
    const rise = ctx.big ? (big ? 88 : 80) : ctx.h < 480 ? 34 : 54;
    // never rise into the top panels
    x = Math.max(mx, Math.min(ctx.w - mx, x + jx)); y = Math.max(ctx.topY + em * 1.5 + rise, y);
    for (let i = 0; i < 6; i++) if (now - pt[i] < 420 && Math.abs(px[i] - x) < em * 7 && Math.abs(py[i] - y) < em * 2.1) y = py[i] + em * 2.3;
    px[slot] = x; py[slot] = y; pt[slot] = now; slot = (slot + 1) % 6;
    const st = STAR[kind]; if (st && text.length < 26) { juice.star(x, y - rise * 0.35, em * st[1] * loud, st[0]); juice.burst(x, y - rise * 0.35, kind === 'crit' ? 12 : 8, 1.5 * loud, kind === 'crit' ? 'gold' : 'mint'); }
    const rot = big ? side * 4 : side * 3;
    const at = (dy, s, r = rot) => `translate3d(${x}px,${y - dy}px,0) translate(-50%,-50%) rotate(${r}deg) scale(${s})`;
    if (!it.e.animate) return;
    it.a = it.e.animate(ctx.reduced
      ? [{ transform: at(20, 1, 0), opacity: 1 }, { transform: at(20, 1, 0), opacity: 1, offset: 0.7 }, { transform: at(20, 1, 0), opacity: 0 }]
      : big
        ? [{ transform: at(rise * 0.2, 0.2, rot * 5), opacity: 0, easing: 'cubic-bezier(.2,.8,.3,1)' }, { transform: at(rise * 0.35, 1.5 * loud, -rot), opacity: 1, offset: 0.1 }, { transform: at(rise * 0.35, 0.92 * loud, rot), opacity: 1, offset: 0.18 }, { transform: at(rise * 0.35, 1.06 * loud, rot * 0.4), opacity: 1, offset: 0.25 }, { transform: at(rise * 0.42, loud, rot * 0.4), opacity: 1, offset: 0.66, easing: 'ease-in' }, { transform: at(rise * 1.15, 0.7 * loud, 0), opacity: 0 }]
        : [{ transform: at(0, 0.3), opacity: 0, easing: 'cubic-bezier(.2,1.6,.4,1)' }, { transform: at(rise * 0.35, 1.22), opacity: 1, offset: 0.14, easing: 'ease-out' }, { transform: at(rise * 0.5, 1), opacity: 1, offset: 0.3 }, { transform: at(rise * 0.85, 1), opacity: 1, offset: 0.7 }, { transform: at(rise, 0.9), opacity: 0 }],
    { duration: LIFE[kind], fill: 'both' });
  };
}

// Messages stand low in the middle, right above the controls: nothing of the mine is played there.
export function createToasts(ctx, parent) {
  const box = el('div', 'toasts'); box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite');
  parent.append(box);
  const list = [], queue = []; let held = 0;
  const IC = { info: 'gem', danger: 'flame', win: 'trophy' };
  function drop(i) { const o = list.splice(i, 1)[0]; cls(o.e, 'on', false); setTimeout(() => o.e.remove(), 260); }
  // on a phone a tip and a message together would cover the hill, so praise waits a while for the tip to go; nothing at all covers the phoenix
  const busy = () => !ctx.big && ((ctx.tip && held < 7) || ctx.bird);
  function add(text, kind) {
    const e = el('div', 'toast t-' + kind, `${icon(IC[kind])}<span>${esc(text)}</span>`);
    box.append(e);
    list.push({ e, text, left: Math.max(2.4, 1.4 + text.length * 0.045) });
    requestAnimationFrame(() => requestAnimationFrame(() => cls(e, 'on', true)));
  }
  return {
    toast(text, kind = 'info') {
      if (!IC[kind]) kind = 'info';
      const same = list.find((o) => o.text === text) || queue.find((o) => o.text === text);
      if (same) { same.left = 3; return; }
      const max = ctx.big ? 2 : 1;
      // a warning is about right now, so it pushes the oldest one out; the rest wait for their turn
      if ((list.length >= max || busy()) && kind !== 'danger') { queue.push({ text, kind }); if (queue.length > 4) queue.shift(); if (list[0]?.left > 1.1) list[0].left = 1.1; return; }
      while (list.length >= max) drop(0);
      add(text, kind);
    },
    update(dt) {
      const card = ctx.root.classList.contains('card-on'); // the card with a name stands where messages stand: they wait for it and keep their time, a warning does not
      for (let i = list.length - 1; i >= 0; i--) if (!(card && !list[i].e.classList.contains('t-danger')) && (list[i].left -= dt) <= 0) drop(i);
      held = ctx.tip && queue.length ? held + dt : 0;
      if (queue.length && !card && !busy() && list.length < (ctx.big ? 2 : 1)) { const o = queue.shift(); add(o.text, o.kind); }
    },
    clear() { queue.length = 0; while (list.length) drop(0); },
  };
}

export function createBanner(ctx, parent, juice) {
  const e = el('div', 'banner', '<div class="bn-bg"><i></i></div><div class="bn-t"></div><div class="bn-s"></div>');
  parent.append(e);
  const [bg, t, s] = e.children, shine = bg.firstChild;
  let left = 0;
  return {
    el: e, shown: () => left > 0,
    show(title, sub, kind = 'info', seconds = 2.4) {
      txt(t, title); txt(s, sub || '');
      cls(e, 'b-danger', kind === 'danger'); cls(e, 'b-win', kind === 'win'); cls(e, 'b-info', kind !== 'danger' && kind !== 'win');
      cls(e, 'nosub', !sub); cls(e, 'long', title.length > 22);
      left = seconds || 2.4; cls(e, 'on', true); cls(ctx.root, 'bn', true);
      if (ctx.reduced) return;
      bg.animate?.([{ transform: 'scaleX(.1)', opacity: 0 }, { transform: 'scaleX(1.05)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.2,.9,.3,1)' });
      t.animate?.([{ transform: 'scale(2)', opacity: 0 }, { transform: 'scale(.92)', opacity: 1, offset: 0.6 }, { transform: 'scale(1)', opacity: 1 }], { duration: 380, delay: 60, fill: 'backwards', easing: 'cubic-bezier(.2,.9,.3,1)' });
      s.animate?.([{ transform: 'translateY(70%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, delay: 260, fill: 'backwards', easing: 'ease-out' });
      shine.animate?.([{ transform: 'translateX(-120%) skewX(-24deg)' }, { transform: 'translateX(720%) skewX(-24deg)' }], { duration: 900, delay: 330, fill: 'backwards', easing: 'ease-in-out' });
      if (kind === 'win' && ctx.big && !ctx.bars) requestAnimationFrame(() => { if (left > 0) { const r = ctx.boxOf(e); juice.burst(r.x - r.w * 0.46, r.y, 9, 1.8); juice.burst(r.x + r.w * 0.46, r.y, 9, 1.8); } });
    },
    update(dt) { if (left > 0 && (left -= dt) <= 0) this.clear(); },
    clear() { left = 0; cls(e, 'on', false); cls(ctx.root, 'bn', false); },
  };
}
