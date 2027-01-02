// The upgrade cards: what the next levels cost, how far the next star is, and how many levels one press buys.
// Every star doubles what the card does and gives it a new colour, without end. Texts stay in both languages side by side, so this file is copied to en/ as it is.
import { UPGRADES, lgSum } from '../config.js';
import { EN } from '../atlas.js';
import { el, txt, cls, attr, bar } from './dom.js';
import { icon } from './icons.js';
import { fmt } from './format.js';
import { coin, fmtLg } from '../numbers.js';

const t = (tr, en) => (EN ? en : tr);
export const MODES = [1, 10, 100, 'next', 'max'];
const NAMES = { 1: 'x1', 10: 'x10', 100: 'x100', next: icon('star'), max: 'MAX' };
const SAYS = { 1: t('Birer birer al', 'Comprar de um em um'), 10: t('Onar onar al', 'Comprar de dez em dez'), 100: t('Yüzer yüzer al', 'Comprar de cem em cem'), next: t('Sıradaki yıldıza kadar al', 'Comprar até a próxima estrela'), max: t('Paran yettiği kadar al', 'Comprar o quanto o dinheiro der') };
export const STARS = ['#e79a5c', '#cfdcf2', '#ffd23f', '#4fe596', '#63d3ff', '#b88cff', '#ff5f86', '#ff8a2a']; // bronze, silver, gold, emerald, ice, violet, ruby, sun; then around again with a second rim
// a small card has room for one word
const SHORT = { armor: t('Zırh', 'Armadura'), belt: t('Motor', 'Motor'), storm: t('Hortum', 'Tornado'), vein: t('Damar', 'Veios'), focus: t('Kusursuz', 'Perfeita'), luck: t('Sandık', 'Baús'), prestige: t('Volkan', 'Vulcão') };
export const SIDE = new Set(['storm', 'vein', 'focus', 'luck']); // a star of these doubles all income (game.js lateStars)
// every digit up to a million, short after that
export const level = (n) => (n < 1000 ? String(n) : n < 1e6 ? String(Math.floor(n)).replace(/\B(?=(\d{3})+$)/g, '.') : fmt(n));

export function createCards(ctx, juice, { shake, pop }) {
  const { actions } = ctx, box = el('div', 'cards'), cd = {}, list = [];

  // ---------- how many levels one press buys: a row of five; a phone shows the chosen one, and a touch on it opens the row
  const modes = el('div', 'modes'), now = el('button', 'mnow'), row = el('div', 'mode'); let modeI = 0, openT = 0, isOpen = false;
  row.setAttribute('role', 'group'); row.setAttribute('aria-label', t('Alım miktarı', 'Quantidade por compra')); now.setAttribute('aria-haspopup', 'true');
  const mb = MODES.map((m, i) => { const b = el('button', 'm-' + m, NAMES[m]); b.setAttribute('aria-label', SAYS[m]); b.title = SAYS[m]; b.addEventListener('click', () => { ctx.click(); setMode(i); open(false); }); row.append(b); return b; });
  modes.append(row, now);
  function open(on) { isOpen = on; openT = 5; cls(modes, 'open', on); cls(ctx.root, 'picking', on); attr(now, 'aria-expanded', on ? 'true' : 'false'); }
  now.addEventListener('click', () => { ctx.click(); open(!isOpen); });
  addEventListener('pointerdown', (e) => { if (isOpen && !modes.contains(e.target)) open(false); }, true);
  function setMode(i) { modeI = i; mb.forEach((b, j) => { cls(b, 'on', i === j); b.setAttribute('aria-pressed', i === j); }); now.innerHTML = NAMES[MODES[i]]; attr(now, 'aria-label', `${t('Alım miktarı', 'Quantidade por compra')}: ${SAYS[MODES[i]]}`); api.dirty = true; }

  // ---------- the cards
  let hold = null, holdT = 0, holdN = 0;
  UPGRADES.forEach((u, i) => {
    const b = el('button', 'card', `<span class="cd-glow"></span><span class="cd-ic">${icon(u.id === 'storm' ? 'tornado' : u.id)}</span><span class="cd-tx"><span class="cd-nm">${u.name}</span><span class="cd-l2"><span class="cd-lv"></span><span class="cd-st">${icon('star')}<b></b></span></span></span><span class="cd-v"><span class="v0"></span><span class="vn">${icon('arrow')}<span class="v1"></span></span><span class="vu"></span></span><span class="cd-g"><span class="track"><span class="fillb"></span></span><span class="cd-k"></span><span class="cd-gn"></span></span><span class="cost"><span class="co-n"></span><span class="co-k"></span></span>${i < 10 ? `<kbd>${(i + 1) % 10}</kbd>` : ''}<span class="need"></span><span class="cd-w"></span><span class="cd-sh"><i></i></span><span class="cd-up"></span>`);
    const q = (c) => b.querySelector(c);
    const c = cd[u.id] = { b, u, nm: q('.cd-nm'), lv: q('.cd-lv'), v0: q('.v0'), v1: q('.v1'), vu: q('.vu'), v: q('.cd-v'), cn: q('.co-n'), ck: q('.co-k'), need: q('.need'), ic: q('.cd-ic'), w: q('.cd-w'), up: q('.cd-up'), glow: q('.cd-glow'), st: q('.cd-st'), sn: q('.cd-st b'), f: q('.fillb'), gn: q('.cd-gn'), k: q('.cd-k'), sh: q('.cd-sh i'), level: -1, star: -1, can: false };
    list.push(c);
    b.addEventListener('pointerdown', (e) => { if (e.button > 0) return; hold = u.id; holdT = 0.38; holdN = 0; buy(u.id); });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => { if (hold === u.id) hold = null; });
    b.addEventListener('click', (e) => { if (e.detail === 0) buy(u.id); });
    box.append(b);
  });
  function buy(id, quiet) {
    const c = cd[id]; api.dirty = true;
    if (!c.can) { if (!quiet) { shake(c.b); actions.buy?.(id, MODES[modeI]); } hold = null; return; }
    const got = actions.buy?.(id, MODES[modeI]);
    if (got) bought(c, got);
  }
  const place = (c) => { if (c.lay !== ctx.lay) { c.lay = ctx.lay; c.box = ctx.boxOf(c.b); } return c.box; };
  const rise = (e, time) => e.animate?.([{ transform: 'translateY(40%) scale(.4)', opacity: 0 }, { transform: 'translateY(-30%) scale(1.35)', opacity: 1, offset: 0.25 }, { transform: 'translateY(-50%) scale(1)', opacity: 1, offset: 0.65 }, { transform: 'translateY(-120%) scale(.9)', opacity: 0 }], { duration: time, easing: 'ease-out' });
  // shards from the card and the number of levels
  let sparkT = 0;
  function bought(c, got) {
    const at = performance.now(), many = at - sparkT < 150; sparkT = at; if (ctx.reduced) return;
    const q = place(c), x = q.x - q.w * 0.5 + ctx.em * 2, y = q.y - q.h * 0.5 + ctx.em * 2;
    if (!many) { juice.burst(x, y, 9, 1.25, 'mint'); juice.ring(x, y, ctx.em * 11, '#8dffc2', 380); }
    c.w.animate?.([{ opacity: 0.8 }, { opacity: 0 }], { duration: 260, easing: 'ease-out' });
    if (at < c.party) return; // the words of the star stay readable
    cls(c.up, 'two', false); txt(c.up, '+' + level(got === true ? 1 : got)); rise(c.up, 620);
  }
  // a star: the card leaps, light runs over it, the medal spins in, and the card stands there in its new colour
  function party(c, n) {
    c.party = performance.now() + 900; if (ctx.reduced) return;
    const q = place(c), col = STARS[(c.star - 1) % STARS.length]; clearTimeout(c.tm); cls(c.b, 'party', true); c.tm = setTimeout(() => cls(c.b, 'party', false), 1100);
    juice.burst(q.x, q.y - q.h * 0.25, 22, ctx.big ? 2.6 : 2, 'party'); juice.ring(q.x, q.y, Math.max(q.w, q.h) * 2.4, col, 620);
    c.b.animate?.([{ transform: 'none' }, { transform: 'translateY(-1em) scale(1.12) rotate(-2deg)', offset: 0.22, easing: 'ease-in' }, { transform: 'translateY(.25em) scale(.96) rotate(.8deg)', offset: 0.5 }, { transform: 'translateY(-.2em) scale(1.02)', offset: 0.72 }, { transform: 'none' }], { duration: 680, easing: 'cubic-bezier(.2,.8,.3,1)' });
    c.sh.animate?.([{ transform: 'translateX(-160%) skewX(-22deg)' }, { transform: 'translateX(460%) skewX(-22deg)' }], { duration: 720, delay: 120, easing: 'ease-in-out' });
    c.st.animate?.([{ transform: 'scale(4.5) rotate(-200deg)', opacity: 0 }, { transform: 'scale(.8) rotate(12deg)', opacity: 1, offset: 0.6 }, { transform: 'none', opacity: 1 }], { duration: 560, easing: 'ease-in' });
    const k = 2 ** Math.min(n, 60); cls(c.up, 'two', true); txt(c.up, 'x' + (k < 1e4 ? k : fmt(k))); rise(c.up, 1000);
  }

  let tight = 0; // 0 roomy card, 1 small, 2 smallest
  // Names that do not fit their card: first the short form, then smaller letters. Measured only when the size of the cards changes.
  let sized = ''; document.fonts?.ready.then(() => { sized = ''; });
  function fitNames(key) {
    const er = box.parentNode?.querySelector('.prestige .cd-nm'), all = er ? [...list, { nm: er, u: { id: 'prestige', name: er.dataset.ad ||= er.textContent }, full: true }] : list;
    const wide = (c) => c.nm.scrollWidth > c.nm.clientWidth + 1, open = all.filter((c) => c.nm.clientWidth); if (!open.length) return; sized = key;
    for (const c of open) { c.nm.style.fontSize = ''; txt(c.nm, tight && !c.full && SHORT[c.u.id] || c.u.name); }
    const over = open.filter(wide); for (const c of over) if (SHORT[c.u.id]) txt(c.nm, SHORT[c.u.id]);
    const k = over.map((c) => (wide(c) ? Math.max(0.7, (c.nm.clientWidth - 1) / c.nm.scrollWidth) : 1)); over.forEach((c, i) => { if (k[i] < 1) c.nm.style.fontSize = parseFloat(getComputedStyle(c.nm).fontSize) * k[i] + 'px'; });
  }
  // the price of what one press buys: as many levels as the money allows, one at the least
  const price = (id, st) => { const m = MODES[modeI]; if (m !== 1) return actions.quote(id, m); one.cost = st.cost; return one; }, one = { n: 1, cost: 0 };
  // written from its power of ten: next to a very large purse the plain number of an old card would round to 0
  const tag = (u, st, p) => { const l = lgSum(u, st.level, p.n), x = l < 15 ? coin(p.cost) : fmtLg(l); return tight && x.length > 9 ? x.replace(/([.,]\d)\d/, '$1') : x; };

  let shown = 0;
  function update(s) {
    let n = 0, free; for (const c of list) if (!c.b._c_soon) n++;
    const ready = n;
    free = 6 - n; for (const c of list) cls(c.b, 'gone', c.b._c_soon && free-- <= 0); // the first six keep their place, later ones take none until they open
    if ((n = Math.max(6, n)) !== shown) { shown = n; box.style.setProperty('--n', n); box.style.setProperty('--h', Math.ceil(n / 2)); cls(box, 'many', n > 6); ctx.lay++; }
    const w = ctx.big || ctx.tall && n < 7 ? 999 : ctx.w / (ctx.tall ? Math.ceil(n / 2) : n), how = w < 72 ? 2 : w < 127 ? 1 : 0; // small cards write 300K instead of 300.000, the smallest only the number
    if (tight !== how) { tight = how; for (const c of list) c.level = -1; }
    const key = `${ctx.w}x${ctx.h} ${ctx.em} ${ready} ${tight}`; if (key !== sized) fitNames(key);
    const up = [], fit = ((ctx.w / ctx.em - (ctx.big ? 17 : 0)) / (ctx.big ? n : Math.ceil(n / 2)) - 3.1) / 0.57; // letters of "19,5K > 22K" that fit side by side; with more of them only the next value stays
    for (const id in cd) {
      const c = cd[id], st = s.upgrades?.[id]; if (!st) continue;
      if (st.level !== c.level || (id === 'robots' && s.model !== c.model)) {
        c.model = s.model;
        if (c.level >= 0 && st.level > c.level) { pop(c.b, 1.045); pop(c.ic, 1.3); }
        c.level = st.level; const l = tight && st.level >= 1e4 ? fmt(st.level) : level(st.level);
        txt(c.lv, tight > 1 && !(id === 'robots' && s.model > 0) ? l : id === 'robots' ? (s.model > 0 ? `${tight > 1 || (tight && s.model > 8) ? 'M' : 'Modelo '}${s.model < (tight ? 999 : 9999) ? level(s.model + 1) : fmt(s.model + 1)}` : t(`${l} adet`, `você tem ${l}`)) : st.level < (tight ? 1e3 : 1e4) ? t(`Sv. ${l}`, `Nv. ${l}`) : l);
      }
      bar(c.f, (st.level - st.from) / Math.max(1, st.goal - st.from), 60); if (c.goal !== st.goal) txt(c.gn, level(c.goal = st.goal));
      const star = st.star;
      if (star !== c.star) {
        const more = c.star >= 0 ? star - c.star : 0; c.star = star; cls(c.b, 'st', star > 0); cls(c.b, 'lap', star > STARS.length); txt(c.sn, star < 1000 ? String(star) : fmt(star).replace(/[.,]\d+/, ''));
        if (star > 0) c.b.style.setProperty('--rc', STARS[(star - 1) % STARS.length]); c.b.style.setProperty('--nc', STARS[star % STARS.length]); if (more > 0) up.push(c, more);
      }
      txt(c.v0, st.value ?? ''); txt(c.v1, st.next ?? ''); txt(c.vu, st.unit ?? '');
      cls(c.v, 'last', st.next == null || st.next === ''); cls(c.v, 'long', `${st.value ?? ''}${st.next ?? ''}`.length > fit);
      const p = price(id, st), can = !!st.can, cost = tag(c.u, st, p);
      txt(c.cn, cost); cls(c.cn, 'long', tight && cost.length > 7); const k = p.n > 1 ? '+' + level(p.n) : ''; txt(c.ck, k); txt(c.k, k);
      if (can !== c.can) { c.can = can; cls(c.b, 'can', can); if (can && !ctx.reduced) c.glow.animate?.([{ opacity: 0 }, { opacity: 1 }, { opacity: 0.55 }], { duration: 480 }); }
      const need = id === 'armor' && s.armorNeed && st.level < s.armorNeed;
      cls(c.b, 'needed', need); cls(c.b, 'urgent', need && s.progress >= 1); if (need) txt(c.need, t(`Sv. ${level(s.armorNeed)} gerek`, `Pede Nv. ${level(s.armorNeed)}`));
      attr(c.b, 'aria-label', `${c.u.name}, ${t('seviye', 'nível')} ${st.level}, ${star ? `${star} ${(star > 1 ? 'estrelas' : 'estrela')}, ` : ''}${t('fiyatı', 'custa')} ${cost}`);
      attr(c.b, 'title', `${st.note ? st.note + '. ' : ''}${t(`Sıradaki yıldız ${level(st.goal)}. seviyede`, `Próxima estrela no nível ${level(st.goal)}`)}${SIDE.has(id) ? '' : t(', gücü ikiye katlanır', ', ela dobra a força')}`);
      attr(c.b, 'aria-disabled', can ? null : 'true');
    }
    if (up.length && up.length <= 6 && s.phase !== 'title') for (let i = 0; i < up.length; i += 2) party(up[i], up[i + 1]); // more at once is another save, not a purchase
  }

  const api = {
    box, modes, cards: cd, buy, update, dirty: false,
    needArmor() { shake(cd.armor.b); },
    next() { setMode((modeI + 1) % MODES.length); },
    key(n, repeat) { const u = UPGRADES[(n + 9) % 10]; if (!u || cd[u.id].b._c_soon) return false; buy(u.id, repeat); return true; },
    stop() { hold = null; open(false); },
    // a held card goes on buying, faster and faster; says whether the prices have to be worked out again right now
    step(dt, again) {
      if (isOpen && (openT -= dt) <= 0) open(false);
      if (hold && (holdT -= dt) <= 0) { holdN++; holdT = Math.max(0.045, 0.13 - holdN * 0.006); again(); if (hold) buy(hold, true); }
      const d = api.dirty; api.dirty = false; return d;
    },
  };
  setMode(0);
  return api;
}
