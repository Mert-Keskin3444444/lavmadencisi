// What the layer rules put on screen: the card that introduces a layer, the line that says what is going on, darkness and golden light, and the museum of the hundred layers.
// Texts stay in both languages side by side, so this file is copied to en/ as it is.
import { ATLAS, COUNT, EN, REGIONS, RULES, goalOf, regionOf } from '../atlas.js';
import { relicMult } from '../events.js';
import { el, txt, cls, bar, esc } from './dom.js';
import { icon } from './icons.js';

const t = (tr, en) => (EN ? en : tr);
const HUE = { hour: 45, chain: 175, dark: 265, temper: 8, stuck: 15, runner: 130, spark: 215, rain: 50, ice: 190, wind: 170, spring: 195, volatile: 0, hidden: 280, sleepy: 235, light: 55, crust: 28, solo: 340, shift: 160, row: 20, gate: 38, pole: 320, heavy: 230, leak: 22, order: 145, combo: 35, gas: 85, tired: 300, ghost: 180, tide: 12, meteor: 5, quake: 30, boss: 350 };
export const chip = r => `<span class="rl" style="--h:${HUE[r]}">${esc(RULES[r][0])}</span>`;

export function createLayerView(ctx, note, shade, tc) {
  // ---------- darkness and gold: one small gradient, only moved and stretched, so phones do not repaint the screen
  const dark = el('div', 'dk'), gold = el('div', 'edge e-gold'); shade.append(dark, gold);
  // ---------- what is going on right now
  const now = el('div', 'evt', '<span></span><div class="track"><div class="fillb"></div></div>'), nT = now.querySelector('span'), nB = now.querySelector('.fillb'); tc.append(now);
  // ---------- the card
  const card = el('div', 'intro panel'); card.setAttribute('role', 'status'); note.append(card); let left = 0; card.addEventListener('pointerdown', () => clear());
  const clear = () => { left = 0; cls(card, 'on', false); cls(ctx.root, 'in-on', false); };
  return {
    now,
    intro(o) {
      const rel = o.layer < COUNT, boss = o.rules.includes('boss');
      card.innerHTML = `<div class="in-h"><small>${esc(t('Katman', 'Layer'))} ${o.layer + 1} · ${esc(regionOf(o.layer))}</small><b>${esc(o.name)}</b></div>`
        + (o.rules.length ? `<ul>${o.rules.map(r => `<li style="--h:${HUE[r]}"><b>${esc(RULES[r][0])}</b><span>${esc(RULES[r][1])}</span></li>`).join('')}</ul>` : '')
        + (rel ? `<p>${icon('trophy')}<span>${o.goal.done ? esc(t('Hazinesi sende: ', 'You have its relic: ') + o.goal.relic) : `${esc(o.goal.text)}: <b>${esc(o.goal.relic)}</b>`}</span></p>` : '');
      cls(card, 'boss', boss); cls(card, 'on', true); cls(ctx.root, 'in-on', true); left = 3.6 + 1.5 * o.rules.length;
      if (!ctx.reduced) card.animate?.([{ transform: 'translateY(-14px) scale(.96)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 280, easing: 'ease-out' });
    },
    clear, shown: () => left > 0,
    update(s, dt) {
      const play = s.phase === 'play', e = s.event;
      if (left > 0 && ((left -= dt) <= 0 || !play)) clear();
      const on = play && !!e.text; cls(now, 'on', on); cls(ctx.root, 'ev', on);
      if (on) { txt(nT, e.text); cls(now, 'good', e.kind === 'good'); cls(now, 'bad', e.kind === 'bad'); cls(now, 'nob', !(e.k > 0)); if (e.k > 0) bar(nB, e.k, 100); }
      const d = play && s.dark > 0; cls(dark, 'on', d); cls(gold, 'on', play && s.gold > 0);
      if (d) { const p = s.scoopScreen, k = Math.max(ctx.w, ctx.h) * 2.3 / 512, r = Math.round(Math.min(120, ctx.ringR * 2.5 / k)); if (dark._r !== r) { dark._r = r; dark.style.setProperty('--r', r + 'px'); } dark.style.transform = `translate3d(${p.x - 256}px,${p.y - 256}px,0) scale(${k})`; }
    },
  };
}

// ---------- the museum ----------
export function openAtlas(ctx, modals) {
  const s = ctx.getState(), have = new Set(s.relics || []), best = Math.max(s.bestLayer || 0, s.layer || 0);
  modals.open({ id: 'atlas', title: t('Katmanlar ve müze', 'Layers and museum'), ic: 'trophy', cls: 'wide atl', build(b) {
    const gain = Math.round((relicMult(have) - 1) * 100);
    b.append(el('div', 'ach-sum', `<span>${have.size} / ${COUNT} ${t('hazine', 'relics')}</span><div class="track"><div class="fillb" style="transform:translate3d(${have.size - 100}%,0,0)"></div></div><span>${t('Kazanç', 'Income')} +${EN ? gain + '%' : '%' + gain}</span>`));
    b.append(el('p', 'note', t('Her katmanda bir görev, bir de hazine var. Görevi otopilotsuz bitir, hazineyi al, kazancın hep %2 fazla olsun. Bir bölgenin on hazinesini toplarsan %15 daha. Volkanı patlatsan da müzen durur.', 'Every layer has a task and a relic. Finish the task without the autopilot, take the relic and earn 2% more from then on. All ten relics of a region add another 15%. You keep the museum when you erupt the volcano.')));
    let here = null;
    REGIONS.forEach((name, k) => {
      let n = 0; for (let i = k * 10; i < k * 10 + 10; i++) if (have.has(i)) n++;
      const sec = el('section', 'at-r', `<h3>${esc(name)}<small>${n} / 10${n === 10 ? ' · ' + t('+%15', '+15%') : ''}</small></h3>`), ul = el('ul');
      for (let i = k * 10; i < k * 10 + 10; i++) {
        const A = ATLAS[i], open = i <= best, li = el('li', `${have.has(i) ? 'done' : ''} ${open ? '' : 'shut'} ${i === s.layer ? 'here' : ''}`);
        li.innerHTML = `<i>${i + 1}</i><div><b>${open ? esc(A.name) : '???'}</b>${open ? `<div class="rls">${A.rules.map(chip).join('')}</div>${A.rules.map(r => `<small>${esc(RULES[r][1])}</small>`).join('')}<p>${icon('trophy')}<span>${have.has(i) ? esc(A.relic) : esc(goalOf(i).text)}</span></p>` : `<small>${t('Buraya inince açılır', 'Opens when you get here')}</small>`}</div>`;
        if (i === s.layer) here = li; ul.append(li);
      }
      sec.append(ul); b.append(sec);
    });
    b.append(el('p', 'note', t('100. katmandan sonra da maden devam eder: her katmanda üç olay birden, her onuncu katmanda bir bekçi.', 'The mine goes on below layer 100: three rules at once on every layer, and a guardian on every tenth.')));
    if (here) requestAnimationFrame(() => { b.scrollTop = Math.max(0, here.offsetTop - b.clientHeight / 2); });
  } });
}
