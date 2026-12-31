// The gallery of the forms the machine has taken, the next three, and what it wears on top. There is always a next one (evrim.js).
// Texts stay in both languages side by side, so this file is copied to en/ as it is.
import { EN } from '../atlas.js';
import { el, esc } from './dom.js';
import { icon } from './icons.js';
import { portrait, formColors } from './portraits.js';
import { ranksOf, nextOf, tellOf, atOf } from '../evrim.js';

const t = (tr, en) => (EN ? en : tr);
export const FORMS_NAME = t('Makinenin evrimi', 'Machine evolution');
const tint = (e, n) => { const [a, b] = formColors(n); e.style.setProperty('--a', a); e.style.setProperty('--b', b); return e; };

export function openForms(ctx, modals) {
  const s = ctx.getState(), F = s.forms || []; if (!F.length) return;
  const cur = Math.max(0, F.findIndex((f) => f.n === (s.form | 0))), rank = s.rank | 0, deep = Math.max(s.bestLayer || 0, s.layer || 0) + 1, next = F.findIndex((f) => !f.have), N = nextOf(F[cur].n, rank);
  const rankOf = (f) => (f.have ? Math.min(f.rank, ranksOf(f.n)) : 0), before = tellOf(F[cur].n, rank).at;
  modals.open({ id: 'forms', title: FORMS_NAME, ic: 'evolve', cls: 'wide fmm', build(b) {
    // the form in use, or a tapped one, large
    const hero = el('section', 'fm-h'); hero.setAttribute('aria-live', 'polite'); b.append(hero);
    const tiles = [];
    const road = (to, from) => { const k = Math.max(0.03, Math.min(1, (deep - from) / Math.max(1, to - from))); return `<div class="fm-g"><div class="track"><div class="fillb" style="transform:translate3d(${(k - 1) * 100}%,0,0)"></div></div><span>${t(`Katman ${deep} / ${to}`, `Layer ${deep} / ${to}`)}</span></div>`; };
    const stars = (f) => { const n = ranksOf(f.n), r = rankOf(f); return n ? `<span class="fm-s" role="img" aria-label="${t(`${n} yıldızdan ${r} tanesi`, `${r} of ${n} stars`)}">${'<i class="on">★</i>'.repeat(r)}${'<i>★</i>'.repeat(n - r)}</span>` : ''; };
    const pick = (i, quiet) => {
      const f = F[i], T = tellOf(f.n, rankOf(f)); tint(hero, f.n); hero.className = 'fm-h' + (f.have ? '' : ' shut');
      hero.innerHTML = `<div class="fm-p"><span class="fm-ray"></span>${portrait(f.n, rankOf(f))}${f.have ? '' : `<span class="fm-lk">${icon('lock')}</span>`}</div><div class="fm-t"><small>${i === cur ? t('Şu anki formun', 'Your current form') : f.have ? t('Açıldı', 'Unlocked') : t('Kilitli', 'Locked')} · ${t(`${f.n + 1}. evrim`, `Evolution ${f.n + 1}`)}</small><b>${esc(T.name)}</b><p>${esc(T.desc)}</p><div class="fm-r">${f.bonus ? `<span class="fm-b">${icon('gem')}${esc(f.bonus)} ${t('kazanç', 'income')}</span>` : ''}${stars(f)}${f.have ? '' : road(f.at, atOf(Math.max(0, f.n - 1)))}</div></div>${f.have ? `<button class="fm-nx" data-n>${portrait(N.n, N.rank)}<span><small>${N.rank ? t('Sıradaki sürpriz', 'Next surprise') : t('Sıradaki evrim', 'Next evolution')}</small>${road(N.at, before)}</span></button>` : ''}`;
      const nx = hero.querySelector('[data-n]'); if (nx) { tint(nx, N.n); nx.addEventListener('click', () => { ctx.click(); pick(next); tiles[next].focus({ preventScroll: true }); }); }
      tiles.forEach((x, j) => { x.classList.toggle('sel', j === i); x.setAttribute('aria-pressed', j === i); });
      if (!quiet && !ctx.reduced) hero.querySelector('.pt').animate?.([{ transform: 'scale(.6) rotate(-8deg)', opacity: 0 }, { transform: 'scale(1.08) rotate(2deg)', opacity: 1, offset: 0.65 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'ease-out' });
    };
    const g = el('div', 'fm-l'); b.append(g);
    F.forEach((f, i) => {
      const x = tint(el('button', `fm ${f.have ? 'have' : 'shut'}${i === cur ? ' cur' : ''}${i === next ? ' next' : ''}`, `<span class="fm-i">${portrait(f.n, rankOf(f))}</span><b>${f.have ? esc(f.name) : '???'}</b><small>${f.have ? (i === cur ? t('Şu anki', 'In use') : esc(f.bonus || '')) : t(`Katman ${f.at}`, `Layer ${f.at}`)}</small>`), f.n);
      x.setAttribute('aria-label', f.have ? f.name : t(`Kilitli form, ${f.at}. katmanda açılır`, `Locked form, unlocks at Layer ${f.at}`)); if (i === cur) x.dataset.focus = '';
      x.addEventListener('click', () => { ctx.click(); pick(i); }); tiles.push(x); g.append(x);
    });
    pick(cur, true);
    b.append(el('p', 'note', t('Evrimin sonu yok: ne kadar derine inersen makinen o kadar değişir. 10. katmandan sonra her 5 katmanda üstüne yeni bir şey takılır, 110. katmandan sonra her 10 katmanda yepyeni bir form gelir ve kazancını 2 katına çıkarır. Volkanı patlatsan bile formu geri gitmez.', 'Evolution never ends: the deeper you go, the more your machine changes. After Layer 10 it puts on something new every 5 layers, after Layer 110 a brand-new form comes every 10 layers and doubles your income. It keeps its form even after you erupt the volcano.')));
  } });
}
