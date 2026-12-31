import { el } from './dom.js';
import { icon } from './icons.js';
import { logoSVG, logoHeat, endlessSVG } from './logo.js';
import { portrait } from './portraits.js';
import { layerAt } from '../config.js';
import { VERSION, newsUnseen } from '../news.js';

// embers that rise past the title; every one has its own place, size and pace
const EMBERS = Array.from({ length: 22 }, (_, i) => `<i style="left:${(i * 37.3) % 100}%;--s:${(0.5 + (i * 0.37) % 1).toFixed(2)};--d:${(5 + (i * 1.7) % 5).toFixed(1)}s;--w:${((i * 2.3) % 9).toFixed(1)}s;--x:${(((i * 53) % 17) - 8).toFixed(0)}vw"></i>`).join('');

export function createTitle(ctx, parent, open) {
  let box = null, again = null;
  return {
    get on() { return !!box; },
    start(cb) {
      again = cb;
      const s = ctx.getState(), old = s.runs > 0 || s.runTime > 5 || s.money > 0;
      box = el('div', 'title', `<div class="ti-shade"></div><div class="ti-em">${EMBERS}</div><div class="ti-logo"><span class="ti-halo"></span>${logoSVG()}${logoHeat()}<span class="ti-20">${endlessSVG('n2t')}</span></div><div class="ti-b">${old ? `<div class="ti-now"><span>${portrait(s.form || 0, s.rank)}</span><p><small>${`Layer ${(s.layer || 0) + 1}`}</small><b>${layerAt(s.layer || 0).name}</b></p></div>` : '<p class="ti-s">Fill the scoop, let go at the perfect moment.</p>'}</div>`);
      const b = box.querySelector('.ti-b');
      const play = el('button', 'btn go play', `<span class="pl-sh"></span>${icon('play')}<span>${old ? 'Continue' : 'Play'}</span>`);
      const row = el('div', 'ti-r');
      const set = el('button', 'btn ghost', `${icon('gear')}<span>Settings</span>`);
      set.addEventListener('click', () => { ctx.click(); open.settings(); });
      if (ctx.rank) { const r = el('button', 'btn ghost', `${icon('rank')}<span>Leaderboard</span>`); r.addEventListener('click', () => { ctx.click(); open.rank(); }); row.append(r); }
      row.append(set);
      if (old) for (const [ic, l, fn] of [['daily', 'Tasks', open.daily], ['trophy', 'Achievements', open.achievements]]) { const a = el('button', 'btn ghost', `${icon(ic)}<span>${l}</span>`); a.addEventListener('click', () => { ctx.click(); fn(); }); row.append(a); }
      const nw = el('button', 'ti-v', `<b>What’s new</b><span>Version ${VERSION}</span>`); if (old && newsUnseen()) nw.classList.add('dot');
      nw.addEventListener('click', () => { ctx.click(); nw.classList.remove('dot'); open.news(); });
      b.append(play, row, nw);
      parent.append(box);
      play.addEventListener('click', () => {
        if (!box) return;
        const e = box; box = null; e.style.pointerEvents = 'none'; play.blur();
        ctx.click();
        if (ctx.reduced || !e.animate) e.remove();
        else {
          e.querySelector('.ti-logo').animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-40px) scale(1.12)', opacity: 0 }], { duration: 360, easing: 'ease-in', fill: 'forwards' });
          e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, fill: 'forwards' }).onfinish = () => e.remove();
        }
        ctx.sync(); cb?.();
      }, { once: true });
      ctx.sync();
    },
    enter() { box?.querySelector('.play').click(); },
    refresh() { if (box) { box.remove(); box = null; this.start(again); } },
    remove() { if (box) { box.remove(); box = null; ctx.sync(); } },
  };
}
