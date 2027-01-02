// What the layer rules put on screen: the card that introduces a layer, the line that says what is going on, darkness and golden light, and the museum, which grows with every layer.
// Texts stay in both languages side by side, so this file is copied to en/ as it is.
import { COUNT, EN, RULES, bossAt, goalOf, lawAt, nameAt, regionOf, relicAt, rulesAt } from '../atlas.js';
import { zoneOf } from '../deep.js';
import { fmt } from '../numbers.js';
import { relicMult } from '../events.js';
import { el, txt, cls, bar, esc } from './dom.js';
import { icon } from './icons.js';

const t = (tr, en) => (EN ? en : tr);
const HUE = { hour: 45, chain: 175, dark: 265, temper: 8, stuck: 15, runner: 130, spark: 215, rain: 50, ice: 190, wind: 170, spring: 195, volatile: 0, hidden: 280, sleepy: 235, light: 55, crust: 28, solo: 340, shift: 160, row: 20, gate: 38, pole: 320, heavy: 230, leak: 22, order: 145, combo: 35, gas: 85, tired: 300, ghost: 180, tide: 12, meteor: 5, quake: 30, boss: 350 };
export const chip = r => `<span class="rl" style="--h:${HUE[r]}">${esc(RULES[r][0])}</span>`;

// one star for every hundred layers a guardian has survived; many of them are written as a number
export const stars = n => (n > 5 ? `★ ${n}` : '★'.repeat(n));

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
      const boss = o.rules.includes('boss'), star = boss ? bossAt(o.layer).star : 0, law = o.law, deep = o.layer >= COUNT;
      card.innerHTML = `<div class="in-h"><small>${esc(t('Katman', 'Camada'))} ${o.layer + 1} · ${esc(regionOf(o.layer))}</small><b>${esc(o.name)}</b></div>`
        + (law ? `<div class="in-l"><b>${esc(law.name)}</b><span>${esc(law.text)}</span></div>` : '')
        + (o.rules.length ? `<ul>${o.rules.map(r => `<li style="--h:${HUE[r]}"><b>${esc(r === 'boss' && star ? `${bossAt(o.layer).name} ${stars(star)}` : RULES[r][0])}</b><span>${esc(RULES[r][1])}</span></li>`).join('')}</ul>` : '')
        + `<p>${icon('trophy')}<span>${o.goal.done ? esc(t('Hazinesi sende: ', 'Você tem a relíquia: ') + o.goal.relic) : `${esc(o.goal.text)}: <b>${esc(o.goal.relic)}</b>`}</span></p>`;
      cls(card, 'boss', boss); cls(card, 'deep', deep); if (deep) card.style.setProperty('--z', Math.round(zoneOf(o.layer).hue * 360)); cls(card, 'on', true); cls(ctx.root, 'in-on', true); left = 3.6 + 1.5 * o.rules.length + (law ? 1.2 : 0);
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
const OLD = 24; // so many regions are listed at first, the ones before them on request
export function openAtlas(ctx, modals) {
  const s = ctx.getState(), have = new Set(s.relics || []), best = Math.max(s.bestLayer || 0, s.layer || 0);
  modals.open({ id: 'atlas', title: t('Katmanlar ve müze', 'Camadas e museu'), ic: 'trophy', cls: 'wide atl', build(b) {
    const gain = Math.round((relicMult(have) - 1) * 100), seen = best + 1, per = new Map(); for (const i of have) { const k = Math.floor(i / 10); per.set(k, (per.get(k) || 0) + 1); }
    b.append(el('div', 'ach-sum', `<span>${fmt(have.size)} ${(have.size === 1 ? 'relíquia' : 'relíquias')}</span><div class="track"><div class="fillb" style="transform:translate3d(${Math.min(100, have.size / seen * 100) - 100}%,0,0)"></div></div><span>${t('Kazanç', 'Ganhos')} +${EN ? fmt(gain) + '%' : '%' + fmt(gain)}</span>`));
    b.append(el('p', 'note', t('Her katmanda bir görev, bir de hazine var ve katmanların sonu yok. Görevi otopilotsuz bitir, hazineyi al, kazancın hep %2 fazla olsun. Bir bölgenin on hazinesini toplarsan %15 daha. Volkanı patlatsan da müzen durur.', 'Cada camada tem uma missão e uma relíquia, e as camadas não acabam. Cumpra a missão sem o piloto automático, leve a relíquia e ganhe 2% a mais para sempre. As dez relíquias de uma região dão mais 15%. O museu continua seu quando você explode o vulcão.')));
    let here = null;
    const item = i => {
      const open = i <= best, got = have.has(i), li = el('li', `${got ? 'done' : ''} ${open ? '' : 'shut'} ${i === s.layer ? 'here' : ''}`);
      if (open) { const G = goalOf(i), rules = rulesAt(i); li.innerHTML = `<i>${i + 1}</i><div><b>${esc(nameAt(i))}</b><div class="rls">${rules.map(chip).join('')}</div>${rules.map(r => `<small>${esc(RULES[r][1])}</small>`).join('')}<p>${icon('trophy')}<span>${got ? esc(relicAt(i)) : esc(G.text)}</span></p></div>`; }
      else li.innerHTML = `<i>${i + 1}</i><div><b>???</b><small>${t('Buraya inince açılır', 'Abre quando você chegar aqui')}</small></div>`;
      if (i === s.layer) here = li; return li;
    };
    // a region writes its ten layers when it is opened, so a museum of a thousand regions opens as fast as one of ten
    const region = k => {
      const from = k * 10, n = per.get(k) || 0, now = Math.floor(s.layer / 10) === k, law = from <= best ? lawAt(from) : null, star = from >= COUNT && from <= best ? bossAt(from + 9).star : 0;
      const sec = el('details', 'at-r'), sum = el('summary', '', `<h3><span>${from <= best ? esc(regionOf(from)) : '???'}</span><small>${from + 1}-${from + 10} · ${n} / 10${n === 10 ? ' · ' + t('+%15', '+15%') : ''}</small></h3>`), ul = el('ul'); let full = false; if (from >= COUNT) sec.style.setProperty('--z', Math.round(zoneOf(from).hue * 360));
      cls(sec, 'deep', from >= COUNT); const fill = () => { if (full) return; full = true; if (law) sec.insertBefore(el('p', 'at-l', `<b>${esc(law.name)}</b> ${esc(law.text)}`), ul); if (star) sec.insertBefore(el('p', 'at-l', `<b>${stars(star)}</b> ${esc(t('Bekçisi: ', 'Guardião: ') + bossAt(from + 9).name)}`), ul); for (let i = from; i < from + 10; i++) ul.append(item(i)); };
      sec.append(sum, ul); if (now) { sec.open = true; fill(); } sec.addEventListener('toggle', () => { if (sec.open) fill(); }); return sec;
    };
    const last = Math.max(COUNT / 10 - 1, Math.floor(best / 10) + 1), first = Math.max(0, last + 1 - OLD), list = el('div', 'at-all');
    for (let k = last; k >= first; k--) list.append(region(k)); b.append(list);
    if (first > 0) { let k = first; const more = el('button', 'btn alt', t('Daha yukarıdaki bölgeler', 'Regiões mais acima')); more.type = 'button'; more.addEventListener('click', () => { const f = document.createDocumentFragment(), to = Math.max(0, k - OLD); while (k > to) f.append(region(--k)); list.append(f); if (!k) more.remove(); }); b.append(more); }
    b.append(el('p', 'note', t('Maden hiç bitmez: her on katmanda yeni bir bölge başlar. 100. katmandan sonra her bölgenin kendi kuralı, her katmanda üç olayı ve yıldız takmış bir bekçisi vardır.', 'A mina não acaba: uma nova região começa a cada dez camadas. Abaixo da camada 100, cada região tem sua própria lei, três regras de uma vez e um guardião com estrelas.')));
    if (here) requestAnimationFrame(() => { b.scrollTop = Math.max(0, here.offsetTop - b.clientHeight / 2); });
  } });
}
