// The gallery of the ten forms the machine can take.
// Texts stay in both languages side by side, so this file is copied to en/ as it is.
import { EN } from '../atlas.js';
import { el, esc } from './dom.js';
import { icon } from './icons.js';
import { portrait, FORM_COLORS } from './portraits.js';

const t = (tr, en) => (EN ? en : tr);
export const FORMS_NAME = t('Makinenin evrimi', 'Evolution of the machine');
const tint = (e, i) => { const [a, b] = FORM_COLORS[i % 10]; e.style.setProperty('--a', a); e.style.setProperty('--b', b); return e; };

export function openForms(ctx, modals) {
  const s = ctx.getState(), F = s.forms || []; if (!F.length) return;
  const cur = Math.max(0, Math.min(F.length - 1, s.form | 0)), have = F.filter((f) => f.have).length, deep = Math.max(s.bestLayer || 0, s.layer || 0) + 1;
  const next = F.findIndex((f) => !f.have);
  modals.open({ id: 'forms', title: FORMS_NAME, ic: 'evolve', cls: 'wide fmm', build(b) {
    // the form in use, or a tapped one, large
    const hero = el('section', 'fm-h'); hero.setAttribute('aria-live', 'polite'); b.append(hero);
    const tiles = [];
    const road = (i) => { const to = F[i].at, from = i ? F[i - 1].at || 1 : 1, k = Math.max(0.03, Math.min(1, (deep - from) / Math.max(1, to - from))); return `<div class="fm-g"><div class="track"><div class="fillb" style="transform:translate3d(${(k - 1) * 100}%,0,0)"></div></div><span>${t(`Katman ${deep} / ${to}`, `Layer ${deep} / ${to}`)}</span></div>`; };
    const pick = (i, quiet) => {
      const f = F[i]; tint(hero, i); hero.className = 'fm-h' + (f.have ? '' : ' shut');
      hero.innerHTML = `<div class="fm-p"><span class="fm-ray"></span>${portrait(i)}${f.have ? '' : `<span class="fm-lk">${icon('lock')}</span>`}</div><div class="fm-t"><small>${i === cur ? t('Şu anki biçimin', 'Your current form') : f.have ? t('Kazandın', 'Earned') : t('Kilitli', 'Locked')} · ${i + 1} / ${F.length}</small><b>${esc(f.name)}</b><p>${esc(f.desc)}</p><div class="fm-r">${f.bonus ? `<span class="fm-b">${icon('gem')}${esc(f.bonus)} ${t('kazanç', 'income')}</span>` : ''}${f.have ? '' : road(i)}</div></div>${f.have && next > 0 ? `<button class="fm-nx" data-n>${portrait(next)}<span><small>${t('Sıradaki evrim', 'Next evolution')}</small>${road(next)}</span></button>` : ''}`;
      const nx = hero.querySelector('[data-n]'); if (nx) { tint(nx, next); nx.addEventListener('click', () => { ctx.click(); pick(next); tiles[next].focus({ preventScroll: true }); }); }
      tiles.forEach((x, j) => { x.classList.toggle('sel', j === i); x.setAttribute('aria-pressed', j === i); });
      if (!quiet && !ctx.reduced) hero.querySelector('.pt').animate?.([{ transform: 'scale(.6) rotate(-8deg)', opacity: 0 }, { transform: 'scale(1.08) rotate(2deg)', opacity: 1, offset: 0.65 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'ease-out' });
    };
    const g = el('div', 'fm-l'); b.append(g);
    F.forEach((f, i) => {
      const x = tint(el('button', `fm ${f.have ? 'have' : 'shut'}${i === cur ? ' cur' : ''}${i === next ? ' next' : ''}`, `<span class="fm-i">${portrait(i)}</span><b>${f.have ? esc(f.name) : '???'}</b><small>${f.have ? (i === cur ? t('Takılı', 'In use') : esc(f.bonus || '')) : t(`Katman ${f.at}`, `Layer ${f.at}`)}</small>`), i);
      x.setAttribute('aria-label', f.have ? f.name : t(`Kilitli biçim, Katman ${f.at} ile açılır`, `Locked form, opens at Layer ${f.at}`)); if (i === cur) x.dataset.focus = '';
      x.addEventListener('click', () => { ctx.click(); pick(i); }); tiles.push(x); g.append(x);
    });
    pick(cur, true);
    b.append(el('p', 'note', next < 0 ? t('On biçimin hepsi senin. Bu madenin en güçlü makinesi sende!', 'All ten forms are yours. You own the mightiest machine of the mine!') : t(`${have} / ${F.length} biçim açıldı. Yeni bir derinliğe inince makine kendiliğinden evrim geçirir ve öyle kalır, volkanı patlatsan da.`, `${have} of ${F.length} forms found. The machine evolves by itself when you reach a new depth and stays that way, even after you erupt the volcano.`)));
  } });
}
