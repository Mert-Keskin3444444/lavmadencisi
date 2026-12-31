import { el } from './dom.js';
import { icon } from './icons.js';
import { logoSVG } from './logo.js';
import { layerAt } from '../config.js';
import { VERSION, newsUnseen } from '../news.js';

export function createTitle(ctx, parent, open) {
  let box = null, again = null;
  return {
    get on() { return !!box; },
    start(cb) {
      again = cb;
      const s = ctx.getState(), old = s.runs > 0 || s.runTime > 5 || s.money > 0;
      box = el('div', 'title', `<div class="ti-shade"></div><div class="ti-logo">${logoSVG()}</div><div class="ti-b"><p class="ti-s">${old ? `Layer ${(s.layer || 0) + 1}: ${layerAt(s.layer || 0).name}` : 'Fill the scoop, let go at the perfect moment.'}</p></div>`);
      const b = box.querySelector('.ti-b');
      const play = el('button', 'btn go play', `${icon('play')}<span>${old ? 'Continue' : 'Play'}</span>`);
      const row = el('div', 'ti-r');
      const set = el('button', 'btn ghost', `${icon('gear')}<span>Settings</span>`);
      set.addEventListener('click', () => { ctx.click(); open.settings(); });
      if (ctx.rank) { const r = el('button', 'btn ghost', `${icon('rank')}<span>Leaderboard</span>`); r.addEventListener('click', () => { ctx.click(); open.rank(); }); row.append(r); }
      row.append(set);
      if (old) for (const [ic, l, fn] of [['daily', 'Tasks', open.daily], ['trophy', 'Achievements', open.achievements]]) { const a = el('button', 'btn ghost', `${icon(ic)}<span>${l}</span>`); a.addEventListener('click', () => { ctx.click(); fn(); }); row.append(a); }
      const nw = el('button', 'ti-v', `<span>Version ${VERSION}</span><b>What’s new</b>`); if (old && newsUnseen()) nw.classList.add('dot');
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
