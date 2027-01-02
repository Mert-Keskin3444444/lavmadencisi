// The guardian's health: name plate, a wide bar whose pale trail shows the damage a moment longer, and an angry look below a third.
// Texts stay in both languages side by side, so this file is copied to en/ as it is.
import { EN } from '../atlas.js';
import { el, txt, cls, bar, attr } from './dom.js';

const t = (tr, en) => (EN ? en : tr), O = '#14060f';
const MASK = `<svg class="bb-m" viewBox="0 0 100 96" aria-hidden="true"><g stroke="${O}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
<path d="M30 32C14 34 2 22 4 3 12 14 24 16 36 18ZM70 32C86 34 98 22 96 3 88 14 76 16 64 18Z" fill="#ffe6bc"/><path d="M4 3C12 14 24 16 36 18L33 24C18 22 7 16 4 3Z" fill="#fffaf0" stroke="none"/>
<path d="M50 9L74 18 84 42 77 66 64 74 60 90H40L36 74 23 66 16 42 26 18Z" fill="#5a3150"/><g stroke="none"><path d="M50 9L26 18 16 42 23 66 36 74 40 90H46L40 62 28 46 42 30Z" fill="#8a5478"/><path d="M50 9L74 18 84 42 77 66 68 60 74 40 62 26Z" fill="#3c1c38"/><path d="M50 9L60 24 50 40 40 24Z" fill="#b98aa8"/></g><path d="M50 9L74 18 84 42 77 66 64 74 60 90H40L36 74 23 66 16 42 26 18Z" fill="none"/>
<g class="bb-e"><path d="M24 42L45 52C44 62 27 62 24 42ZM76 42L55 52C56 62 73 62 76 42Z" fill="#ffd23a" stroke-width="4"/><path d="M34 49L39 51 37 57 33 55ZM66 49L61 51 63 57 67 55Z" fill="${O}" stroke="none"/></g>
<path d="M38 72H62L58 84H42Z" fill="${O}" stroke-width="3"/><path d="M40 72L44 79 48 72 52 79 56 72 60 79 61 72Z" fill="#fff6e0" stroke="none"/></g></svg>`;

export function createBossBar(ctx, tc, juice) {
  const box = el('div', 'panel bossb', `<span class="bb-r"></span><div class="bb-f">${MASK}</div><div class="bb-c"><div class="bb-h"><b class="bb-n"></b><i class="bb-k"></i><span class="bb-rg">${t('ÖFKELİ', 'FURIOSO')}</span><span class="bb-p"></span></div><div class="bb-t"><div class="bb-lag"></div><div class="bb-fill"></div><span class="bb-w"></span><i></i><i></i><i></i></div><div class="bb-s"><span></span><i class="bb-k"></i><b></b></div></div><span class="bb-d"></span>`);
  tc.prepend(box);
  const q = (c) => box.querySelector(c), name = q('.bb-n'), rank = q('.bb-k'), rank2 = q('.bb-s i'), pc = q('.bb-p'), fill = q('.bb-fill'), lag = q('.bb-lag'), white = q('.bb-w'), face = q('.bb-f'), dmg = q('.bb-d'), foot = q('.bb-s span'), left = q('.bb-s b');
  box.setAttribute('role', 'meter'); box.setAttribute('aria-valuemin', 0); box.setAttribute('aria-valuemax', 100);
  const starsOf = n => (n > 5 ? `★ ${n}` : '★'.repeat(n || 0)); // one for every hundred layers it has survived
  let on = false, hp = 1, show = 0, trail = 1, wait = 0, sum = 0, sumT = 0, dying = 0;
  const pctOf = (f) => (EN ? `${Math.ceil(f * 100 - 1e-6)}%` : `%${Math.ceil(f * 100 - 1e-6)}`);
  function hit(d) {
    sum += d; sumT = 0.12; if (ctx.reduced) return; const a = Math.min(14, 4 + d * 60);
    box.animate?.([{ transform: 'none' }, { transform: `translate(${-a}px,${a * 0.3}px) rotate(-.6deg)` }, { transform: `translate(${a * 0.8}px,${-a * 0.25}px) rotate(.5deg)` }, { transform: `translate(${-a * 0.45}px,0)` }, { transform: 'none' }], { duration: 300 });
    white.animate?.([{ opacity: 0.95 }, { opacity: 0 }], { duration: 260, easing: 'ease-out' });
    face.animate?.([{ transform: 'none' }, { transform: `scale(${1.12 + Math.min(0.25, d * 2)}) rotate(-9deg)` }, { transform: 'none' }], { duration: 280, easing: 'ease-out' });
  }
  return {
    box, get on() { return on || dying > 0; },
    update(s, dt) {
      const b = s.phase === 'play' || s.phase === 'done' ? s.boss : null, was = on;
      if (b) {
        const f = Math.max(0, Math.min(1, (b.max > 0 ? b.hp / b.max : b.hp) || 0));
        if (!on) { on = true; dying = 0; hp = f; show = 0; trail = 0; cls(box, 'dead', false); cls(box, 'on', true); if (!ctx.reduced) box.animate?.([{ transform: 'translateY(-130%) scale(1.15)' }, { transform: 'translateY(6%) scale(1)', offset: 0.6 }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.2,.9,.3,1)' }); }
        if (f < hp - 1e-5) { hit(hp - f); wait = 0.42; } hp = f;
        txt(name, b.name || ''); cls(box, 'rage', b.rage ?? f < 0.35);
        // the bar fills up when the guardian appears, afterwards it follows at once and the trail comes later
        if (show < hp) { show = Math.min(hp, show + dt * 1.3); trail = Math.max(trail, show); } else show = hp;
        if (wait > 0) wait -= dt; else if (trail > show) trail = Math.max(show, trail - dt * Math.max(0.18, (trail - show) * 3.2));
        txt(pc, pctOf(show)); attr(box, 'aria-label', b.name || ''); attr(box, 'aria-valuenow', Math.ceil(f * 100 - 1e-6));
        txt(rank, starsOf(b.star)); txt(rank2, starsOf(b.star)); txt(foot, t(`Katman ${s.layer + 1}`, `Camada ${s.layer + 1}`)); txt(left, t('Boşalttığın her yük onu vurur', 'Cada carga descarregada é um golpe'));
      } else if (on) {
        on = false; show = 0;
        if (hp < 0.12 && s.phase === 'play' || hp <= 0) { dying = 1.1; txt(pc, pctOf(0)); cls(box, 'dead', true); const r = ctx.boxOf(box); juice.burst(r.x, r.y, 26, 3.4, 'fire'); if (!ctx.reduced) box.animate?.([{ transform: 'none', opacity: 1 }, { transform: 'scale(1.06) rotate(-1.2deg)', opacity: 1, offset: 0.12 }, { transform: 'scale(1.02) rotate(.8deg)', opacity: 1, offset: 0.6 }, { transform: 'translateY(40%) rotate(4deg) scale(.86)', opacity: 0 }], { duration: 1100, easing: 'ease-in' }); }
        else cls(box, 'on', false);
      }
      if (dying > 0) { trail = Math.max(0, trail - dt * 1.4); if ((dying -= dt) <= 0) { cls(box, 'on', false); cls(box, 'dead', false); } }
      if (on || dying > 0) { bar(fill, show, 500); bar(lag, trail, 500); }
      if (sumT > 0 && (sumT -= dt) <= 0) { if (sum >= 0.004) { txt(dmg, '-' + pctOf(sum)); dmg.animate?.(ctx.reduced ? [{ opacity: 1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }] : [{ transform: 'translateY(-20%) scale(.3)', opacity: 0 }, { transform: 'translateY(10%) scale(1.5)', opacity: 1, offset: 0.14 }, { transform: 'translateY(20%) scale(1)', opacity: 1, offset: 0.34 }, { transform: 'translateY(40%) scale(1)', opacity: 1, offset: 0.75 }, { transform: 'translateY(90%) scale(.9)', opacity: 0 }], { duration: 950 }); } sum = 0; }
      return was !== on;
    },
  };
}
