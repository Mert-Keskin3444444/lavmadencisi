// Everything of a film moment: the black bars, the card of an evolution, the card of the arrival, and the target around the phoenix.
// Texts stay in both languages side by side, so this file is copied to en/ as it is.
import { EN } from '../atlas.js';
import { el, txt, cls, esc } from './dom.js';
import { icon } from './icons.js';
import { SIDE } from './cards.js';
import { endlessSVG } from './logo.js';
import { formColors } from './portraits.js';

const t = (tr, en) => (EN ? en : tr), up = (s) => String(s).toLocaleUpperCase(EN ? 'en' : 'tr');
const OUT = 'cubic-bezier(.15,.85,.25,1)', SLAM = 'cubic-bezier(.2,.9,.25,1)';

export function createCinema(ctx, layer, birdL, juice) {
  const bars = el('div', 'bars', '<i></i><i></i>'); layer.append(bars);
  let card = null, timer = 0;
  const drop = () => { if (card) { card.remove(); card = null; } timer = 0; cls(ctx.root, 'card-on', false); };
  function show(c, sec) { drop(); card = c; timer = sec; layer.append(c); cls(ctx.root, 'card-on', true); }
  const play = (e, frames, time, delay = 0, easing = OUT, fill = 'both') => (ctx.reduced ? null : e?.animate?.(frames, { duration: time, delay, easing, fill }));
  const leave = (e, sec, frames = [{ opacity: 1 }, { opacity: 0 }]) => e.animate?.(ctx.reduced ? [{ opacity: 1 }, { opacity: 0 }] : frames, { duration: 300, delay: sec * 1000 - 300, fill: 'forwards', easing: 'ease-in' });
  const letters = (s) => [...s].map((c) => `<span>${c === ' ' ? '&nbsp;' : esc(c)}</span>`).join('');

  // ---------- the machine changes form: the name lands letter by letter under the picture, the machine itself stays free
  function evolve(o) {
    const { desc, bonus, next } = o || {}, form = Math.max(0, o?.form | 0), name = String(o?.name ?? '');
    const [a, b] = o?.colors || formColors(form), c = el('div', 'evo' + (o?.kick ? ' uv' : '')); c.style.setProperty('--a', a); c.style.setProperty('--b', b); c.setAttribute('role', 'status');
    const nx = next == null || next === '' ? '' : typeof next === 'number' ? t(`Sıradaki evrim ${next}. katmanda`, `Próxima evolução na Camada ${next}`) : typeof next === 'object' ? t(`Sıradaki evrim ${next.at}. katmanda`, `Próxima evolução na Camada ${next.at}`) : String(next);
    const long = [...name].length > 13;
    c.innerHTML = `<div class="ev-sh"></div><div class="ev-in"><div class="ev-k"><i></i><span>${o?.kick ? esc(o.kick) : `${t('EVRİM', 'EVOLUÇÃO')} ${form + 1}`}${o?.rank ? `<small>${' ★'.repeat(o.rank)}</small>` : ''}</span><i></i></div><div class="ev-n${long ? ' long' : ''}" aria-label="${esc(name)}">${up(name).split(' ').filter(Boolean).map((w) => `<span class="ev-w">${[...w].map((c) => `<span><i>${esc(c)}</i><b>${esc(c)}</b></span>`).join('')}</span>`).join('')}</div>${desc ? `<p class="ev-d">${esc(desc)}</p>` : ''}<div class="ev-r">${bonus ? `<b class="ev-b">${icon('gem')}${esc(bonus)}${o?.kick ? '' : t(' kazanç', ' nos ganhos')}</b>` : ''}${nx ? `<span class="ev-x">${esc(nx)}</span>` : ''}</div></div>`;
    const stay = o?.stay || 2.7; show(c, stay); const q = (s) => c.querySelector(s);
    { const n = q('.ev-n'), w = Math.max(1, ...[...n.children].map((e) => e.offsetWidth)), m = n.clientWidth; if (w > m) n.style.fontSize = Math.floor(parseFloat(getComputedStyle(n).fontSize) * m / w) + 'px'; } // a line breaks between words only; one word wider than the screen gets smaller
    play(q('.ev-sh'), [{ opacity: 0 }, { opacity: 1 }], 260); play(q('.ev-k'), [{ transform: 'scaleX(.2)', opacity: 0 }, { transform: 'none', opacity: 1 }], 320, 60);
    [...c.querySelectorAll('.ev-w > span')].forEach((e, i, l) => play(e, [{ transform: `translateY(-90%) scale(2.1) rotate(${(i - l.length / 2) * 3}deg)`, opacity: 0 }, { transform: 'translateY(6%) scale(.93)', opacity: 1, offset: 0.62 }, { transform: 'none', opacity: 1 }], 330, 200 + i * (380 / l.length), SLAM));
    play(q('.ev-d'), [{ transform: 'translateY(60%)', opacity: 0 }, { transform: 'none', opacity: 1 }], 300, 700); play(q('.ev-b'), [{ transform: 'scale(0) rotate(-12deg)', opacity: 0 }, { transform: 'scale(1.16) rotate(2deg)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], 380, 900); play(q('.ev-x'), [{ opacity: 0 }, { opacity: 1 }], 300, 1150);
    leave(c, stay - 0.05);
  }

  // ---------- the arrival: the endless sign falls into the picture and burst away towards the player
  function arrive(o) {
    const title = o?.title || t('Lav Madencisi', 'Lava Miner'), sub = o?.sub || '';
    const c = el('div', 'arr'); c.setAttribute('role', 'status');
    c.innerHTML = `<div class="ar-sh"></div><div class="ar-in"><div class="ar-ray"></div><div class="ar-glow"></div><div class="ar-t">${letters(up(title))}</div><div class="ar-n">${endlessSVG('n2b')}<div class="ar-hot"></div></div><div class="ar-s">${esc(sub)}</div></div>`;
    c.querySelector('.ar-t').style.fontSize = `min(3.7em, ${Math.min(8.2, 136 / title.length).toFixed(1)}vw)`; // always on one line
    show(c, 3.1); const q = (s) => c.querySelector(s), cx = ctx.w / 2, cy = ctx.h / 2;
    play(q('.ar-sh'), [{ opacity: 0 }, { opacity: 1 }], 300); play(q('.ar-glow'), [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1.25)', offset: 0.4 }, { opacity: 0.85, transform: 'scale(1)' }], 900, 330);
    play(q('.ar-ray'), [{ opacity: 0, transform: 'rotate(-30deg) scale(.4)' }, { opacity: 1, transform: 'rotate(0deg) scale(1)', offset: 0.35 }, { opacity: 0.8, transform: 'rotate(26deg) scale(1.08)' }], 2600, 380, 'ease-out');
    [...q('.ar-t').children].forEach((e, i, l) => play(e, [{ transform: 'translateY(70%) scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], 340, 620 + i * (340 / l.length)));
    play(q('.ar-n'), [{ transform: 'translateY(-20%) scale(5.5) rotate(-10deg)', opacity: 0 }, { transform: 'translateY(0) scale(.9) rotate(1deg)', opacity: 1, offset: 0.62 }, { transform: 'scale(1.05)', opacity: 1, offset: 0.8 }, { transform: 'none', opacity: 1 }], 560, 120, 'cubic-bezier(.5,0,.4,1)');
    play(q('.ar-hot'), [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 0 }], 620, 430, 'ease-out');
    play(q('.ar-s'), [{ transform: 'translateY(90%)', opacity: 0 }, { transform: 'none', opacity: 1 }], 380, 1000);
    if (!ctx.reduced) setTimeout(() => { if (card !== c) return; juice.ring(cx, cy, Math.min(ctx.w, ctx.h) * 1.5, '#ffe27a', 700); juice.burst(cx, cy, 30, ctx.big ? 7 : 4.5, 'fire'); play(q('.ar-in'), [{ transform: 'none' }, { transform: 'translate(-9px,7px)' }, { transform: 'translate(8px,-6px)' }, { transform: 'translate(-5px,3px)' }, { transform: 'none' }], 320, 0, 'linear', 'none'); }, 440);
    leave(c, 3.05, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.7)' }]);
  }

  // ---------- a card doubles its power: a stamp with its picture lands beside the scoop, the stars it has count up under it. It never stops the game.
  const stamp = el('div', 'stamp', '<div class="sp-r"></div><div class="sp-i"></div><div class="sp-x">x2</div><div class="sp-t"><b></b><small></small></div>'); layer.append(stamp);
  let stampT = 0;
  function star(o) {
    const { id, name, star: n } = o, q = (s) => stamp.querySelector(s); stampT = 2.1; stamp.style.setProperty('--h', (hash(id) * 47 + n * 31) % 360);
    q('.sp-i').innerHTML = icon(id === 'storm' || id === 'ult' ? 'tornado' : id); q('.sp-t b').textContent = name; q('.sp-x').innerHTML = o.text ? icon('star') + n : 'x2'; /* an ability star adds a part, only a card's star doubles */ q('.sp-t small').textContent = o.text ? t(`${n}. yıldız: `, `Estrela ${n}: `) + o.text : SIDE.has(id) ? t(`${n}. yıldız: bütün kazancın katlandı`, `Estrela ${n}: todos os seus ganhos dobraram`) : t(`${n}. yıldız: gücü katlandı`, `Estrela ${n}: a força dobrou`); cls(stamp, 'on', true);
    play(q('.sp-i'), [{ transform: 'scale(4) rotate(-25deg)', opacity: 0 }, { transform: 'scale(.86) rotate(4deg)', opacity: 1, offset: 0.55 }, { transform: 'scale(1.06)', opacity: 1, offset: 0.78 }, { transform: 'none', opacity: 1 }], 420, 0, SLAM);
    play(q('.sp-r'), [{ transform: 'scale(.2) rotate(0deg)', opacity: 0 }, { transform: 'scale(1.1) rotate(50deg)', opacity: 1, offset: 0.25 }, { transform: 'scale(1) rotate(150deg)', opacity: 0.9 }], 2100, 160, 'ease-out');
    play(q('.sp-x'), [{ transform: 'translateX(-60%) scale(.2)', opacity: 0 }, { transform: 'translateX(4%) scale(1.35)', opacity: 1, offset: 0.6 }, { transform: 'none', opacity: 1 }], 340, 300, SLAM); play(q('.sp-t'), [{ transform: 'translateY(60%)', opacity: 0 }, { transform: 'none', opacity: 1 }], 260, 420);
    if (!ctx.reduced) setTimeout(() => { if (stampT <= 0) return; const r = ctx.boxOf(q('.sp-i')); juice.ring(r.x, r.y, r.w * 1.9, '#ffe27a', 340); juice.burst(r.x, r.y, 22, 2.4, 'party'); }, 230);
  }
  const hash = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 97; };

  // ---------- the phoenix: a ring with brackets that follows it, one feather lights up with every hit
  const bird = el('div', 'bird', `<div class="bd-s"><svg viewBox="-60 -60 120 120"><g fill="none"><circle r="47" stroke="#14060f" stroke-width="9" opacity=".8"/><g class="bd-c"><circle r="47" stroke="#ffd23f" stroke-width="4.500" stroke-dasharray="37 12.200"/></g></g></svg><svg class="bd-b" viewBox="-60 -60 120 120"><g fill="none" stroke-linejoin="round" stroke-linecap="round">${['#14060f:13', '#fff:6'].map((s) => { const [c, w] = s.split(':'); return `<path stroke="${c}" stroke-width="${w}" d="M-52 -30V-52H-30M52 -30V-52H30M-52 30V52H-30M52 30V52H30"/>`; }).join('')}</g></svg></div><div class="bd-p"></div><div class="bd-l">${t('YAKALA!', 'PEGUE!')}</div>`);
  birdL.append(bird);
  const scale = bird.querySelector('.bd-s'), frame = bird.querySelector('.bd-b'), pips = bird.querySelector('.bd-p'), label = bird.querySelector('.bd-l');
  let bx = -1, by = -1, br = -1, hits = 0, need = 0, bon = false;
  function target(s) {
    const b = s.bars ? null : s.bird; if (!!b !== bon) { bon = !!b; cls(bird, 'on', bon); if (b) hits = b.hits | 0; }
    if (!b) return;
    const x = Math.round(b.x), y = Math.round(b.y), r = Math.round(Math.max(ctx.big ? 38 : 30, Math.min(ctx.h * 0.2, b.r || 60)));
    if (x !== bx || y !== by) { bx = x; by = y; bird.style.transform = `translate3d(${x}px,${y}px,0)`; }
    if (r !== br) { br = r; scale.style.transform = `scale(${(r / 47).toFixed(3)})`; pips.style.transform = `translate(-50%,${r + 10}px)`; label.style.transform = `translate(-50%,${-r - 12}px) translateY(-100%)`; }
    if (need !== (b.need || 3)) { need = b.need || 3; pips.innerHTML = '<i></i>'.repeat(need); hits = -1; }
    if (b.hits !== hits) {
      if (hits >= 0 && b.hits > hits) { juice.burst(x, y, 16, 2.2, 'fire'); juice.ring(x, y, r * 4.4, '#fff3b0'); if (!ctx.reduced) frame.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(.72) rotate(8deg)' }, { transform: 'scale(1.18) rotate(-3deg)' }, { transform: 'scale(1)' }], { duration: 340, easing: 'ease-out' }); }
      hits = b.hits | 0; [...pips.children].forEach((p, i) => cls(p, 'on', i < hits));
    }
  }
  let bon2 = false;
  return {
    evolve, arrive, star, clear: drop, get on() { return !!card; },
    update(s, dt) {
      if (stampT > 0 && ((stampT -= dt) <= 0 || s.bars)) { stampT = 0; cls(stamp, 'on', false); }
      const b = !!s.bars; if (b !== bon2) { bon2 = b; cls(bars, 'on', b); cls(ctx.root, 'bars-on', b); }
      target(s); if (timer > 0 && (timer -= dt) <= 0) drop();
    },
  };
}
