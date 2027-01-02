// The abilities grow with use, without an end: the badge on their buttons, the moment a star comes, and the window that shows the road to the next one.
// Texts stay in both languages side by side, so this file is copied to en/ as it is. What a star does is said by game.js (state.skills[id] and state.ult: star, have, goal, gain, more).
import { EN } from '../atlas.js';
import { SKILLS } from '../config.js';
import { metal } from '../ach.js';
import { cls, el, esc, txt } from './dom.js';
import { icon } from './icons.js';
import { fmt } from './format.js';

const t = (tr, en) => (EN ? en : tr), ULT = t('Lav Hortumu', 'Tornado de Lava');
export const MASTERY_NAME = t('Yetenekler', 'Habilidades');

export function createMastery(ctx, win, juice) {
  const all = [...SKILLS.map((k) => ({ id: k.id, ic: k.id, name: k.name, lay: k.layer, of: (s) => s.skills?.[k.id] })), { id: 'ult', ic: 'tornado', name: ULT, lay: 0, of: (s) => s.ult }];
  const tags = {};
  // a small shield with a star on the button, in the metal of the achievements
  function tag(id, b) { const e = el('span', 'sk-st', '<i class="star5"></i><b></b>'); b.append(e); tags[id] = { b, e, n: e.lastChild, was: -1 }; }
  function update(s) { for (const a of all) { const T = tags[a.id], m = a.of(s); if (!T || !m) continue; const n = m.star | 0; if (n === T.was) continue; T.was = n; cls(T.b, 'has-st', n > 0); txt(T.n, n > 999 ? '999+' : String(n)); T.b.style.setProperty('--mc', metal(n).color); } }
  // a new star: the badge jumps and sparks fly from the button
  function star(id) {
    const T = tags[id]; if (!T) return; update(ctx.getState()); const r = T.b.getBoundingClientRect(); if (!r.width) return;
    juice.ring(r.left + r.width / 2, r.top + r.height / 2, r.width * 2.4, metal(T.was).color, 620); juice.burst(r.left + r.width / 2, r.top + r.height / 2, 18, 2.6, 'gold');
    if (!ctx.reduced) T.e.animate?.([{ transform: 'scale(3.4) rotate(-40deg)', opacity: 0 }, { transform: 'scale(.8) rotate(8deg)', opacity: 1, offset: 0.55 }, { transform: 'scale(1.25)', offset: 0.75 }, { transform: 'none' }], { duration: 620, easing: 'ease-out' });
  }
  function open() {
    const modals = win(), s = ctx.getState(); if (modals.stack.some((m) => m.id === 'mastery')) return;
    modals.open({ id: 'mastery', title: MASTERY_NAME, ic: 'arcane', cls: 'mid', build(b) {
      b.append(el('p', 'lead', t('Kullandıkça güçlenirler, sonu yok.', 'Ficam mais fortes com o uso, sem fim.')));
      b.append(el('ul', 'ach fam mst', all.filter((a) => a.of(s)?.goal).map((a) => {
        const m = a.of(s), n = m.star | 0, M = metal(n), shut = m.unlocked === false, k = Math.max(0, Math.min(1, (m.have || 0) / m.goal));
        return `<li class="${n ? 'done' : ''}" style="--mc:${M.color}"><span class="a-ic">${icon(shut ? 'lock' : a.ic)}</span><div><b>${esc(a.name)}</b><span class="st-r" role="img" aria-label="${t(`${n} yıldız`, `${n} estrelas`)}">${[1, 2, 3, 4, 5].map((i) => `<i class="star5${i <= M.lit ? '' : ' off'}"></i>`).join('')}${n > 5 ? `<em>${esc(M.name)}</em>` : ''}</span>${shut ? `<small>${t(`Katman ${a.lay + 1}'de açılır`, `Abre na Camada ${a.lay + 1}`)}</small>` : `${n && m.gain ? `<small class="ms-g">${esc(m.gain)}</small>` : ''}<span class="st-p"><div class="track"><div class="fillb" style="transform:translate3d(${(k - 1) * 100}%,0,0)"></div></div><span>${fmt(m.have || 0)} / ${fmt(m.goal)}</span></span>${m.more ? `<small>${t('Sıradaki yıldız', 'Próxima estrela')}: ${esc(m.more)}</small>` : ''}`}</div></li>`;
      }).join('')));
    } });
  }
  return { tag, update, star, open };
}
