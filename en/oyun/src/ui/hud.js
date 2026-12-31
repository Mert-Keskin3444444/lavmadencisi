import { UPGRADES, SKILLS, MUTATORS, BOOSTS, layerAt, priceOf } from '../config.js';
import { el, txt, cls, attr, bar } from './dom.js';
import { icon, VOLCANO_FACE } from './icons.js';
import { fmt, pct } from './format.js';
import { unit, coin, essence, count, zerosLg } from '../numbers.js';
import { createOrb } from './orb.js';
import { createBossBar } from './boss.js';
import { createFlame, FIRE } from './flame.js';
import { portrait } from './portraits.js';

const MODES = [1, 10, 'max'];

export function createHud(ctx, parent, open, juice) {
  const { actions } = ctx;
  ctx.shake = shake; ctx.pop = pop;
  const hud = el('div', 'hud'); parent.append(hud);

  // ---- top left
  const tl = el('div', 'tl');
  const money = el('button', 'panel money', `<span class="m-ic">${icon('gem')}</span><div class="m-col"><div class="m-n" aria-label="Money"></div><div class="m-s"></div></div><span class="m-z"></span><span class="m-f"></span><span class="m-g"></span><span class="m-c"></span>`);
  const mN = money.querySelector('.m-n'), mS = money.querySelector('.m-s'), mIc = money.querySelector('.m-ic'), mZ = money.querySelector('.m-z'), mF = money.querySelector('.m-f'), mG = money.querySelector('.m-g'), mC = money.querySelector('.m-c');
  money.setAttribute('aria-label', 'The road to 100 zeros'); money.addEventListener('click', () => { ctx.click(); open.road(); });
  const chips = el('div', 'chips');
  const ess = el('button', 'chip ess', `${icon('essence')}<span class="c-l">Magma Essence</span><b></b>`);
  const essB = ess.querySelector('b');
  const mut = el('button', 'chip mut'); mut.append(el('span', 'mu-ic'), el('span', 'c-l'));
  chips.append(ess, mut);
  const combo = el('div', 'combo', '<canvas></canvas><div class="cb-l">COMBO</div><div class="cb-n"></div><div class="cb-m"></div><div class="track"><div class="fillb"></div></div>');
  const cbN = combo.querySelector('.cb-n'), cbM = combo.querySelector('.cb-m'), cbB = combo.querySelector('.fillb');
  tl.append(money, chips, combo);

  // ---- top centre
  const tc = el('div', 'tc');
  const boost = el('div', 'boost', '<span class="bo-ic"></span><span class="bo-t"></span><div class="track"><div class="fillb"></div></div>');
  const boI = boost.querySelector('.bo-ic'), boT = boost.querySelector('.bo-t'), boB = boost.querySelector('.fillb');
  const layer = el('button', 'panel layer', `<div class="ly-h"><span class="ly-n"></span><span class="ly-p"></span></div><div class="track big"><div class="fillb"></div></div><div class="ly-g"><span class="ly-gi">${icon('trophy')}</span><span class="ly-gt"></span><b></b></div>`);
  layer.setAttribute('aria-label', 'Layers and museum'); layer.addEventListener('click', () => { ctx.click(); open.atlas(); });
  const lyN = layer.querySelector('.ly-n'), lyP = layer.querySelector('.ly-p'), lyB = layer.querySelector('.fillb'), lyG = layer.querySelector('.ly-g'), lyT = layer.querySelector('.ly-gt'), lyC = layer.querySelector('.ly-g b');
  const anger = el('div', 'anger', `<div class="an-face">${VOLCANO_FACE}</div><div class="an-b"><div class="an-h"><span class="an-t"></span><span class="an-p"></span></div><div class="track"><div class="fillb"></div><i class="an-notch"></i></div></div><div class="an-c"></div>`);
  const anT = anger.querySelector('.an-t'), anP = anger.querySelector('.an-p'), anB = anger.querySelector('.fillb'), anC = anger.querySelector('.an-c');
  const descend = el('button', 'btn go descend', '');
  tc.append(layer, anger, descend, boost);
  const guardian = createBossBar(ctx, tc, juice);

  // ---- top right
  const tr = el('div', 'tr');
  const mk = (ic, label, fn, c = '') => { const b = el('button', 'ibtn ' + c, icon(ic)); b.setAttribute('aria-label', label); b.title = label; b.addEventListener('click', () => { ctx.click(); fn(); }); tr.append(b); return b; };
  if (ctx.rank) mk('rank', 'Leaderboard', () => open.rank());
  const dl = mk('daily', 'Daily tasks', () => open.daily(), 'wide day'), dlN = el('b', 'dl-n'); dl.append(dlN);
  const trophy = mk('trophy', 'Achievements', () => open.achievements(), 'wide');
  const fmB = mk('evolve', 'Machine evolution', () => open.forms(), 'form');
  const pauseB = mk('pause', 'Pause', () => open.pause());

  // ---- bottom
  const bottom = el('div', 'bottom');
  const skills = el('div', 'skills'), sk = {};
  for (const d of SKILLS) {
    const b = el('button', 'skill sk-' + d.id, `<span class="sk-in">${icon(d.id)}</span><span class="sweep"><i class="sw-r"><u></u></i><i class="sw-l"><u></u></i></span><span class="sk-cd"></span><span class="sk-act"><i></i></span><span class="sk-lock">${icon('lock')}</span><kbd>${d.key}</kbd><span class="sk-nm">${d.name}</span>`);
    b.title = d.desc;
    b.addEventListener('click', () => fire(d.id));
    skills.append(b);
    sk[d.id] = { b, cd: b.querySelector('.sk-cd'), r: b.querySelector('.sw-r u'), l: b.querySelector('.sw-l u'), nm: b.querySelector('.sk-nm'), act: b.querySelector('.sk-act i'), q: -1, was: 0, d };
  }
  function fire(id) {
    const s = ctx.getState().skills?.[id];
    if (!s) return;
    if (!s.unlocked || s.cd > 0) shake(sk[id].b); else pop(sk[id].b);
    if (!s.unlocked) ctx.toast(`${sk[id].d.name}: unlocks at Layer ${sk[id].d.layer + 1}`, 'info');
    actions.skill?.(id);
  }

  const orb = createOrb(ctx, juice); skills.append(orb.b);

  const mode = el('div', 'mode'); mode.setAttribute('role', 'group'); mode.setAttribute('aria-label', 'Purchase amount');
  let modeI = 0;
  const mb = MODES.map((m, i) => { const b = el('button', '', m === 'max' ? 'MAX' : 'x' + m); b.addEventListener('click', () => { ctx.click(); setMode(!ctx.big && i === modeI ? (i + 1) % 3 : i); }); mode.append(b); return b; }); // a phone shows only the chosen one, a tap moves on
  function setMode(i) { modeI = i; mb.forEach((b, j) => { cls(b, 'on', i === j); b.setAttribute('aria-pressed', i === j); }); slow = 1; }

  const auto = el('button', 'autob', `${icon('robots')}<span>Autopilot</span><i></i>`); let autoOn = false;
  auto.setAttribute('role', 'switch'); auto.setAttribute('aria-label', 'Autopilot');
  const flipAuto = () => { const s = ctx.getState(); if (!s.autoReady) return; const v = !s.settings.auto; actions.setSetting?.('auto', v); slow = 1; pop(auto); ctx.toast(v ? 'Autopilot on. Hands off and the crane digs, touch the game to take over' : 'Autopilot off', 'info'); };
  auto.addEventListener('click', () => { ctx.click(); flipAuto(); });
  const side = el('div', 'side'); side.append(auto, mode);

  const cards = el('div', 'cards'), cd = {};
  let hold = null, holdT = 0, holdN = 0;
  UPGRADES.forEach((u, i) => {
    const b = el('button', 'card', `<span class="cd-glow"></span><span class="cd-ic">${icon(u.id)}</span><span class="cd-tx"><span class="cd-nm">${u.name}</span><span class="cd-lv"></span></span><span class="cd-v"><span class="v0"></span>${icon('arrow')}<span class="v1"></span><span class="vu"></span></span><span class="cost"><span class="co-n"></span><span class="co-k"></span></span><kbd>${i + 1}</kbd><span class="need"></span><span class="cd-w"></span><span class="cd-up"></span>`);
    const q = (c) => b.querySelector(c);
    cd[u.id] = { b, u, lv: q('.cd-lv'), v0: q('.v0'), v1: q('.v1'), vu: q('.vu'), v: q('.cd-v'), cn: q('.co-n'), ck: q('.co-k'), need: q('.need'), ic: q('.cd-ic'), w: q('.cd-w'), up: q('.cd-up'), level: -1, can: false };
    b.addEventListener('pointerdown', (e) => { if (e.button > 0) return; hold = u.id; holdT = 0.38; holdN = 0; buy(u.id); });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => { if (hold === u.id) hold = null; });
    b.addEventListener('click', (e) => { if (e.detail === 0) buy(u.id); });
    cards.append(b);
  });
  function buy(id, quiet) {
    const c = cd[id];
    slow = 1;
    if (!c.can) { if (!quiet) { shake(c.b); actions.buy?.(id, MODES[modeI]); } hold = null; return; }
    const got = actions.buy?.(id, MODES[modeI]);
    if (got) bought(c, got);
  }
  // shards from the card, the number of levels, and the price leaving the money box
  let sparkT = 0;
  function bought(c, got) {
    const now = performance.now(), many = now - sparkT < 150; sparkT = now; if (ctx.reduced) return;
    if (c.lay !== ctx.lay) { c.lay = ctx.lay; c.box = ctx.boxOf(c.b); }
    const x = c.box.x - c.box.w * 0.5 + ctx.em * 2, y = c.box.y - c.box.h * 0.5 + ctx.em * 2;
    if (!many) { juice.burst(x, y, 9, 1.25, 'mint'); juice.ring(x, y, ctx.em * 11, '#8dffc2', 380); }
    c.w.animate?.([{ opacity: 0.8 }, { opacity: 0 }], { duration: 260, easing: 'ease-out' });
    txt(c.up, '+' + (got === true ? 1 : got)); c.up.animate?.([{ transform: 'translateY(40%) scale(.4)', opacity: 0 }, { transform: 'translateY(-30%) scale(1.35)', opacity: 1, offset: 0.25 }, { transform: 'translateY(-50%) scale(1)', opacity: 1, offset: 0.65 }, { transform: 'translateY(-120%) scale(.9)', opacity: 0 }], { duration: 620, easing: 'ease-out' });
  }

  const pres = el('button', 'prestige', `<span class="cd-glow"></span><span class="cd-ic">${icon('volcano')}</span><span class="cd-tx"><span class="cd-nm">Erupt Volcano</span><span class="cd-lv"></span></span><span class="cd-v"></span><span class="cost"><span class="co-n">ERUPT</span></span>`);
  const prL = pres.querySelector('.cd-lv'), prV = pres.querySelector('.cd-v'), prC = pres.querySelector('.co-n');
  pres.addEventListener('click', () => { ctx.click(); open.prestige(); });
  ess.addEventListener('click', () => { ctx.click(); open.tree(); });
  mut.addEventListener('click', () => { ctx.click(); const m = MUTATORS.find((x) => x.id === ctx.getState().mutator); if (m) ctx.toast(`${m.name}: ${m.good}, ${m.bad.charAt(0).toLocaleLowerCase('en') + m.bad.slice(1)}`, 'info'); });
  descend.addEventListener('click', () => {
    ctx.click(); const s = ctx.getState();
    if (s.armorNeed) { shake(cd.armor.b); shake(descend); } else actions.nextLayer?.();
  });
  bottom.append(skills, side, cards, pres);
  hud.append(tl, tc, tr, bottom);
  // Mouse clicks on controls must not leave keyboard focus behind (space would trigger them again).
  hud.addEventListener('mousedown', (e) => e.preventDefault());

  function shake(e) { if (!ctx.reduced) e.animate?.([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(0)' }], { duration: 220 }); }
  function pop(e, k = 1.08) { if (!ctx.reduced) e.animate?.([{ transform: 'scale(1)' }, { transform: `scale(${k})` }, { transform: 'scale(1)' }], { duration: 200, easing: 'ease-out' }); }

  // ---- cost helpers: a geometric series from the current price
  const out = { n: 1, cost: 0, can: false };
  function price(u, st, money) {
    const m = MODES[modeI], room = Math.max(0, (st.max ?? u.max) - st.level);
    out.n = 1; out.cost = st.cost; out.can = !!st.can;
    if (m === 1 || room <= 1) return out;
    // x10 means "up to ten": with less money it offers what is affordable. Prices are rounded up one by one, same as game.buy
    let c = st.cost, k = 1;
    const top = m === 'max' ? room : Math.min(m, room);
    while (k < top) { const q = priceOf(u, st.level + k); if (c + q > money) break; c += q; k++; }
    out.n = k; out.cost = c;
    return out;
  }

  // A first game starts with an almost empty screen; every part arrives when it starts to matter. state.fresh is what a
  // newcomer has earned in total, and -1 for everyone who has been below the first layer: they see it all.
  const OPEN = { scoop: 1, crane: 30, armor: 75, robots: 110, refinery: 170 }, parts = [];
  const part = (e, when) => parts.push({ e, when, on: null });
  for (const id in cd) part(cd[id].b, (s, f) => (s.upgrades?.[id]?.level > 0 || (id === 'belt' ? s.upgrades?.robots?.level > 0 || f > 2500 : f >= OPEN[id])));
  for (const id in sk) part(sk[id].b, (s, f) => (id === 'frost' ? f >= 200 || s.erupting : f === Infinity));
  part(pres, (s, f) => f === Infinity);
  part(mode, (s, f) => f >= 1200);
  part(anger, (s, f) => f >= 45 || s.anger > 0.3);
  part(fmB, (s, f) => f >= 400);
  for (const b of tr.querySelectorAll('.wide:not([data-keep])')) part(b, (s, f) => f >= 400);
  function updParts(s) {
    const f = s.fresh >= 0 ? s.fresh : Infinity;
    cls(ctx.root, 'bare', f < 200 && !s.erupting && !(s.ult?.k > 0) && !s.ult?.on); // nothing above the cards yet: on a phone a tip can hang lower and leave the hopper free
    for (const p of parts) {
      const on = !!p.when(s, f); if (on === p.on) continue;
      const first = p.on === null; p.on = on; cls(p.e, 'soon', !on);
      if (on && !first && !ctx.reduced && s.phase === 'play') p.e.animate?.([{ transform: 'translateY(40%) scale(.6)', opacity: 0 }, { transform: 'translateY(-6%) scale(1.08)', opacity: 1, offset: 0.65 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'ease-out' });
    }
  }

  let shown = null, shownU = 0, moneyT = 0, lastMoney = 0, spent = 0, spentT = 0, formI = -2, slow = 1, eruptMax = 14, lastCombo = 0, mood = -1;
  const mutIc = mut.querySelector('.mu-ic'), mutL = mut.querySelector('.c-l');

  function updMoney(s, dt) {
    const target = s.money || 0;
    if (shownU !== unit.U) { const k = 10 ** (shownU - unit.U); if (shown !== null) shown = k < 1 ? shown * k : target; lastMoney = k < 1 ? lastMoney * k : target; spent = k < 1 ? spent * k : 0; shownU = unit.U; } // the money changed its unit, not its worth
    if (shown === null) shown = target;
    if (shown !== target) {
      const d = target - shown;
      shown = Math.abs(d) < Math.max(0.5, Math.abs(target) * 0.0004) ? target : shown + d * Math.min(1, dt * 9);
      if (d < 0 && target < shown * 0.98) shown = target + (shown - target) * Math.max(0, 1 - dt * 14);
    }
    if ((moneyT -= dt) <= 0) { moneyT = 0.045; const t = coin(shown, true); txt(mN, t); cls(money, 'long', t.length > 6); cls(money, 'xlong', t.length > 8); }
    if (target < lastMoney) { spent += lastMoney - target; if (spentT <= 0) spentT = 0.18; }
    if (spentT > 0 && (spentT -= dt) <= 0) { txt(mC, '-' + coin(spent)); spent = 0; if (!ctx.reduced) mC.animate?.([{ transform: 'translateY(0) scale(.7)', opacity: 0 }, { transform: 'translateY(30%) scale(1.1)', opacity: 1, offset: 0.2 }, { transform: 'translateY(55%) scale(1)', opacity: 1, offset: 0.6 }, { transform: 'translateY(130%) scale(.9)', opacity: 0 }], { duration: 760, easing: 'ease-out' }); }
    lastMoney = target;
  }
  // the ore of a load lands in the box
  juice.target = () => { const r = ctx.boxOf(mIc); return { x: r.x, y: r.y }; };
  let gain = '', gainAt = 0;
  juice.arrived = (last) => {
    if (ctx.reduced) return;
    mIc.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.42) rotate(-12deg)', offset: 0.35 }, { transform: 'scale(.94) rotate(4deg)', offset: 0.7 }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' });
    mN.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.16)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' });
    mF.animate?.([{ opacity: 0.9 }, { opacity: 0 }], { duration: 420, easing: 'ease-out' });
    if (gain && performance.now() - gainAt < 2500) { txt(mG, gain); gain = ''; if (!ctx.big) mS.animate?.([{ opacity: 0 }, { opacity: 0, offset: 0.8 }, { opacity: 1 }], { duration: 1150 }); mG.animate?.([{ transform: 'translateY(60%) scale(.4)', opacity: 0 }, { transform: 'translateY(-10%) scale(1.25)', opacity: 1, offset: 0.2 }, { transform: 'translateY(-10%) scale(1)', opacity: 1, offset: 0.75 }, { transform: 'translateY(-70%) scale(.9)', opacity: 0 }], { duration: 1150, easing: 'ease-out' }); }
  };

  function updSlow(s) {
    updParts(s);
    txt(dlN, s.daily.all ? '✓' : `${s.daily.done}/${s.daily.tasks.length}`); cls(dl, 'alldone', s.daily.all);
    txt(mS, s.moneyPerSec > 0 ? `+${coin(s.moneyPerSec)} / s` : 'Dig and earn');
    const z = zerosLg(s.lgEarned || 0); cls(money, 'z', z >= 6); txt(mZ, `${count(z)} zeros`);
    if (autoOn !== !!s.settings.auto) { autoOn = !!s.settings.auto; cls(auto, 'on', autoOn); attr(auto, 'aria-checked', autoOn); }
    cls(auto, 'show', !!s.autoReady); cls(auto, 'live', !!s.auto);
    if (formI !== (s.form ?? -1) || !!s.forms !== !!fmB._f) { formI = s.form ?? -1; fmB._f = !!s.forms; cls(fmB, 'show', !!s.forms?.length); cls(ctx.root, 'has-form', !!s.forms?.length); if (formI >= 0) { fmB.innerHTML = portrait(formI); pop(fmB, 1.25); } }
    cls(ess, 'show', s.essence > 0 || s.runs > 0);
    txt(essB, essence(s.essence || 0));
    cls(ess, 'can', s.tree && Object.values(s.tree).some((x) => x.can));
    if (mut._m !== s.mutator) {
      mut._m = s.mutator; const m = MUTATORS.find((x) => x.id === s.mutator);
      cls(mut, 'show', !!m); if (m) { mutIc.innerHTML = icon(m.id); mutL.textContent = m.name; }
    }
    const L = layerAt(s.layer);
    txt(lyN, `Layer ${(s.layer || 0) + 1}: ${L.name}`);
    txt(lyP, s.progress >= 1 ? 'Cleared!' : ctx.w > 620 ? `${pct(s.progress || 0)} cleared` : pct(s.progress || 0));
    const G = s.goal; cls(lyG, 'done', G.done); txt(lyT, G.done ? G.relic || G.text : G.text); txt(lyC, G.done ? '✓' : `${G.have}/${G.n}`);
    const done = s.cleared && s.phase === 'play';
    cls(descend, 'show', done);
    cls(descend, 'locked', !!s.armorNeed); cls(ctx.root, 'dsc', done);
    if (done) txt(descend, s.armorNeed ? `Heat Armor Lv. ${s.armorNeed} needed` : 'Descend to the next layer');

    for (const id in cd) {
      const c = cd[id], st = s.upgrades?.[id];
      if (!st) continue;
      const max = st.level >= (st.max ?? c.u.max);
      if (st.level !== c.level || (id === 'robots' && s.model !== c.model)) {
        c.model = s.model;
        if (c.level >= 0 && st.level > c.level) { pop(c.b, 1.045); pop(c.ic, 1.3); }
        c.level = st.level;
        txt(c.lv, id === 'robots' ? (s.model > 0 ? `Model ${s.model + 1}` : `${st.level} owned`) : `Lv. ${st.level}`);
      }
      txt(c.v0, st.value ?? ''); txt(c.v1, max ? '' : st.next ?? ''); txt(c.vu, st.unit ?? '');
      cls(c.v, 'last', max || st.next == null || st.next === '');
      const p = max ? null : price(c.u, st, s.money);
      const can = !!p && p.can;
      txt(c.cn, max ? 'MAX' : coin(p.cost)); txt(c.ck, p && p.n > 1 ? '+' + p.n : '');
      if (can !== c.can) {
        c.can = can; cls(c.b, 'can', can);
        if (can && !ctx.reduced) c.b.querySelector('.cd-glow').animate?.([{ opacity: 0 }, { opacity: 1 }, { opacity: 0.55 }], { duration: 480 });
      }
      cls(c.b, 'max', max);
      const need = id === 'armor' && s.armorNeed && st.level < s.armorNeed;
      cls(c.b, 'needed', need); cls(c.b, 'urgent', need && s.progress >= 1); if (need) txt(c.need, `Need Lv. ${s.armorNeed}`);
      attr(c.b, 'aria-label', `${c.u.name}, level ${st.level}, ${max ? 'max level' : 'cost ' + coin(p.cost)}`);
      attr(c.b, 'title', st.note || null);
      attr(c.b, 'aria-disabled', can ? null : 'true');
    }
    cls(pres, 'ready', s.canPrestige);
    txt(prL, s.canPrestige ? `+${essence(s.essenceGain || 0)} Magma Essence` : 'Unlocks at Layer 3');
    txt(prV, s.canPrestige ? 'Restart stronger' : 'Go deeper, get stronger');
    txt(prC, s.canPrestige ? 'ERUPT' : 'LOCKED');
    attr(pres, 'aria-label', s.canPrestige ? `Erupt the volcano, gain ${essence(s.essenceGain || 0)} Magma Essence` : 'Erupt the volcano, unlocks at Layer 3');

    for (const id in sk) {
      const k = sk[id], st = s.skills?.[id];
      if (!st) continue;
      cls(k.b, 'locked', !st.unlocked);
      txt(k.nm, st.unlocked ? k.d.name : `Layer ${k.d.layer + 1}`);
      txt(k.cd, st.unlocked && st.cd > 0 && !(st.active > 0) ? String(Math.ceil(st.cd)) : '');
      attr(k.b, 'aria-label', `${k.d.name}: ${!st.unlocked ? `unlocks at Layer ${k.d.layer + 1}` : st.cd > 0 ? `ready in ${Math.ceil(st.cd)} seconds` : 'ready'}`);
    }
  }

  function updSkills(s) {
    for (const id in sk) {
      const k = sk[id], st = s.skills?.[id];
      if (!st) continue;
      const f = st.unlocked && st.cd > 0 ? Math.min(1, st.cd / (st.cdMax || k.d.cooldown)) : 0;
      const q = Math.round(f * 180);
      if (q !== k.q) {
        const e = (180 - q) * 2;
        k.r.style.transform = `rotate(${Math.min(180, e)}deg)`; k.l.style.transform = `rotate(${Math.max(0, e - 180)}deg)`;
        if (q === 0 && k.q > 0) pop(k.b, 1.16);
        k.q = q; cls(k.b, 'cool', q > 0);
      }
      cls(k.b, 'ready', st.unlocked && q === 0 && !(st.active > 0));
      cls(k.b, 'active', st.active > 0);
      if (st.active > 0) bar(k.act, st.active, 100);
    }
  }

  function updAnger(s) {
    const er = !!s.erupting, a = s.anger || 0;
    if (er && !anger._c_erupt) eruptMax = Math.max(1, s.eruptLeft || 14);
    cls(anger, 'erupt', er);
    const m = er ? 3 : a > 0.88 ? 3 : a > 0.66 ? 2 : a > 0.36 ? 1 : 0;
    if (m !== mood) { mood = m; anger.dataset.m = m; }
    if (er) { bar(anB, s.eruptLeft / eruptMax, 200); txt(anC, String(Math.ceil(s.eruptLeft))); txt(anT, 'ERUPTION! Avoid the rings'); txt(anP, ''); }
    else { bar(anB, a, 200); txt(anP, pct(a)); txt(anC, ''); txt(anT, m === 3 ? 'About to erupt!' : m === 2 ? 'The volcano is furious!' : m === 1 ? 'The volcano grumbles' : 'The volcano is dozing'); }
  }

  // ---- combo: from a glow to a fire that turns violet at the top
  const cbC = combo.querySelector('canvas'), cbG = cbC.getContext('2d'), blaze = createFlame(48); let cbW = 0, cbH = 0, cbK = 0, cbA = 0, cbDpr = 1, cbLit = false;
  const burn = (q) => { const f = Math.random(); q.x = cbW * (0.1 + 0.6 * f * (0.62 + 0.38 * cbK)); q.y = cbH * 0.84; q.u = (Math.random() - 0.5) * cbW * 0.12; q.v = -cbH * (0.5 + Math.random() * 0.6) * (0.6 + 0.5 * cbK); q.r = ctx.em * (0.8 + Math.random() * 0.6) * (0.65 + 0.6 * cbK); q.life = 0.42 + Math.random() * 0.32; };
  function sizeCombo() { const em = parseFloat(getComputedStyle(combo).fontSize) || ctx.em; cbDpr = Math.min(2, window.devicePixelRatio || 1); cbW = em * 11; cbH = em * 7.6; cbC.width = Math.round(cbW * cbDpr); cbC.height = Math.round(cbH * cbDpr); cbC.style.width = cbW + 'px'; cbC.style.height = cbH + 'px'; }
  function updCombo(s, dt) {
    const c = s.combo || 0;
    cls(combo, 'on', c > 0);
    if (c > 0) {
      bar(cbB, s.comboTime, 200); cls(combo, 'low', s.comboTime < 0.35); cls(combo, 'top', c >= s.comboMax);
      if (c !== lastCombo) {
        cbK = Math.min(1, c / Math.max(1, s.comboMax)); const l = c >= s.comboMax ? 4 : cbK > 0.66 ? 3 : cbK > 0.33 ? 2 : c > 2 ? 1 : 0; if (combo._l !== l) { combo._l = l; combo.dataset.l = l; }
        txt(cbN, 'x' + c);
        const p = Math.round(((s.comboMult || 1) - 1) * 100);
        txt(cbM, c >= s.comboMax ? `Max! +${p}%` : `+${p}% income`);
        if (c > lastCombo && !ctx.reduced) cbN.animate?.([{ transform: `scale(${1.8 + cbK * 0.5}) rotate(-8deg)` }, { transform: 'scale(.86) rotate(3deg)', offset: 0.55 }, { transform: 'scale(1)' }], { duration: 340, easing: 'cubic-bezier(.2,.9,.3,1)' });
      }
    }
    // the fire burns down after the combo is lost
    const lit = !ctx.reduced && s.phase === 'play' && !s.bars && c > 2;
    if ((lit || cbLit) && (cbA += dt) > (ctx.touch ? 0.032 : 0.015)) {
      blaze.step(cbA, lit ? 16 + 62 * cbK : 0, burn); cbA = 0; cbLit = blaze.live > 0;
      cbG.setTransform(cbDpr, 0, 0, cbDpr, 0, 0); cbG.clearRect(0, 0, cbW, cbH); blaze.draw(cbG, combo._l === 4 ? FIRE.plasma : FIRE.ember, ctx.em * 0.16);
    }
    lastCombo = c;
  }

  function updBoost(s) {
    if (boost._b !== s.boost) {
      boost._b = s.boost; const b = BOOSTS.find((x) => x.id === s.boost); cls(boost, 'on', !!b); cls(ctx.root, 'bst', !!b);
      if (b) { boI.innerHTML = icon(b.id); boT.textContent = b.name; boost._t = b.time; }
    }
    if (s.boost) bar(boB, s.boostLeft / boost._t, 200);
  }

  setMode(0);
  return {
    hud, tc, cards: cd, anger, layer, money, skills: sk, descend, prestige: pres, orb, ess, trophy, pause: pauseB,
    size() { orb.size(); sizeCombo(); },
    gain(text) { gain = text; gainAt = performance.now(); },
    stopHold() { hold = null; },
    key(e) {
      // the letter comes first, then the place of the key, so Cyrillic, Arabic and French keyboards work too
      const k = e.key.toLowerCase(), code = e.code || '', n = /^[0-9]$/.test(e.key) ? +e.key : +(/^(?:Digit|Numpad)(\d)$/.exec(code)?.[1] ?? 0);
      if (n >= 1 && n <= UPGRADES.length) { buy(UPGRADES[n - 1].id, e.repeat); return true; }
      if (e.repeat) return false;
      const d = SKILLS.find((x) => x.key.toLowerCase() === k) || (k !== 'x' && SKILLS.find((x) => 'Key' + x.key === code));
      if (d) { fire(d.id); return true; }
      if (k === 'r' || code === 'KeyR') { if (!e.repeat) orb.press(); return true; }
      if (k === 'o' || code === 'KeyO') { flipAuto(); return true; }
      if (k === 'x' || code === 'KeyX') { setMode((modeI + 1) % 3); return true; }
      return false;
    },
    update(s, dt) {
      updMoney(s, dt); guardian.update(s, dt); cls(ctx.root, 'bossing', guardian.on); updAnger(s); updCombo(s, dt); updSkills(s); updBoost(s); orb.update(s, dt);
      bar(lyB, s.progress, 500);
      if (hold && (holdT -= dt) <= 0) { holdN++; holdT = Math.max(0.045, 0.13 - holdN * 0.006); slow = 1; updSlow(s); if (hold) buy(hold, true); }
      if ((slow += dt) > 0.12) { slow = 0; updSlow(s); }
    },
  };
}
