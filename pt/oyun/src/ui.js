import { el, cls } from './ui/dom.js';
import { createHud } from './ui/hud.js';
import { createRing } from './ui/ring.js';
import { createFloats, createToasts, createBanner } from './ui/feedback.js';
import { createJuice } from './ui/juice.js';
import { createCinema } from './ui/cinema.js';
import { openForms } from './ui/forms.js';
import { createModals, createPanels } from './ui/panels.js';
import { createNovaUI } from './ui/nova.js';
import { createMastery } from './ui/mastery.js';
import { createRankPanel } from './ui/rankpanel.js';
import { createLayerView, openAtlas } from './ui/atlas.js';
import { createTitle } from './ui/title.js';
import { createTutorial } from './ui/tutorial.js';

export { fmt, pct, clock } from './ui/format.js';

export function createUI({ root, actions = {}, getState, rank = null }) {
  root.classList.add('lm'); root.lang = 'pt-BR';
  const mqR = window.matchMedia?.('(prefers-reduced-motion: reduce)'), mqT = window.matchMedia?.('(pointer: coarse)');
  const ctx = {
    root, actions, getState, rank, w: innerWidth, h: innerHeight, em: 14, lay: 0, topY: 130, big: true, bars: false, reduced: false, touch: !!mqT?.matches, ringR: 90, juice: null,
    // centre and size of an element on the screen; read on events only, never per frame
    boxOf(e) { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; },
    click() { actions.click?.(); },
    toast: (t, k) => toasts.toast(t, k),
    onSetting(k, v) { if (k === 'reducedMotion') setReduced(v); },
    sync,
    afterReset() { title.refresh(); },
  };
  // On a phone our own site shows the game full screen with an exit button on top (#kapat), right over the money and the layer name.
  // While playing it is hidden, and the pause menu offers the exit instead.
  let host = null; try { host = window.parent !== window ? window.parent.document.getElementById('kapat') : null; } catch { /* another site's page */ }
  const hostShow = (v) => { if (host && host.style.visibility !== v) host.style.visibility = v; };
  ctx.exit = () => (host && window.parent.document.documentElement.classList.contains('tam') ? () => { hostShow(''); host.click(); } : null);
  const lay = (c) => { const e = el('div', c); root.append(e); return e; };
  const danger = lay('edge e-danger'), frost = lay('edge e-frost'), shade = lay('shade'), ringL = lay('ring-l'), birdL = lay('bird-l'), starL = lay('float-l'), floatL = lay('float-l'); // the stars lie under the words, or they hide them
  const juiceL = el('div', 'juice-l'), juice = ctx.juice = createJuice(ctx, juiceL, starL);
  const open = { forms: () => openForms(ctx, modals), atlas: () => openAtlas(ctx, modals), road: () => panels.road(), rank: () => createRankPanel(ctx, modals), daily: () => panels.daily(), news: () => panels.news(), settings: () => panels.settings(), achievements: () => panels.achievements(), stats: () => panels.stats(), pause: () => panels.pause(), tree: () => panels.tree(), prestige: () => panels.prestige(), nova: () => nova.ask(), mastery: () => mastery.open() };
  const ring = createRing(ctx, ringL);
  const pops = createFloats(ctx, floatL, juice), float = (x, y, text, kind) => { text = String(text); if (text[0] === '+') hud.gain(text); pops(x, y, text, kind); };
  const mastery = ctx.mastery = createMastery(ctx, () => modals, juice), hud = createHud(ctx, root, open, juice);
  const tutL = lay('tut-l');
  const tut = createTutorial(ctx, tutL, hud);
  const noteL = lay('note-l');
  const view = createLayerView(ctx, noteL, shade, hud.tc);
  const banner = createBanner(ctx, noteL, juice), toasts = createToasts(ctx, noteL);
  root.append(juiceL);
  let after = null;
  const cinema = createCinema(ctx, lay('cine-l'), birdL, juice);
  const titleL = lay('title-l'), modalL = lay('modal-l');
  const modals = createModals(ctx, modalL, sync);
  const nova = createNovaUI(ctx, modals), panels = createPanels(ctx, modals, open); ctx.universe = nova.line;
  const title = createTitle(ctx, titleL, open);
  let reducedSet = null, titled = false;

  function setReduced(v) { reducedSet = v; ctx.reduced = !!v || !!mqR?.matches; cls(root, 'rm', ctx.reduced); }
  function sync() {
    const m = modals.stack.length > 0;
    hud.hud.inert = m || title.on || ctx.bars; titleL.inert = m;
    cls(root, 'titled', title.on); cls(root, 'modal-on', m);
    if (m) hud.stopHold();
  }
  function resize() {
    ctx.w = innerWidth; ctx.h = innerHeight; ctx.big = ctx.w > 700 && ctx.h > 480 && !(ctx.w <= 1100 && ctx.h >= ctx.w); ctx.tall = !ctx.big && !(ctx.h <= 480 && ctx.w >= 560); // the phone layout of style.css also serves upright tablets
    ctx.ringR = Math.max(44, Math.min(124, 1.62 * Math.min(ctx.h * 0.057, ctx.w / 20.5) * 1.22));
    ctx.em = parseFloat(getComputedStyle(root).fontSize) || 14; ctx.lay++;
    ring.size(ctx.w, ctx.h); hud.size(); place(); requestAnimationFrame(tut.place);
  }
  // The banner and the card of a layer hang below whatever stands at the top right now. Measured only when that changes.
  let under = -1;
  function place() { const t = hud.tc.offsetTop + hud.tc.offsetHeight; ctx.topY = Math.max(60, t); root.style.setProperty('--under', t + 'px'); }
  document.fonts?.ready?.then(() => { ctx.lay++; place(); });
  addEventListener('resize', resize); resize();
  addEventListener('pointerdown', (e) => { ctx.touch = e.pointerType === 'touch'; cls(root, 'touch', ctx.touch); cls(root, 'kb', false); }, true);
  // While one finger digs, browsers send no click for a second finger. Give it one, so skills and buttons work with the other hand.
  const second = new Map(); let mine = null, mineT = 0;
  const btnAt = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.lm button:not(.card)');
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && !e.isPrimary) second.set(e.pointerId, btnAt(e)); }, true);
  addEventListener('pointercancel', (e) => second.delete(e.pointerId), true);
  addEventListener('pointerup', (e) => { const b = second.get(e.pointerId); second.delete(e.pointerId); if (b && b === btnAt(e)) { mine = null; b.click(); mine = b; mineT = e.timeStamp; } }, true);
  addEventListener('click', (e) => { if (e.isTrusted && mine && e.timeStamp - mineT < 500 && mine.contains(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); } mine = null; }, true); // a browser that does send one must not press twice
  addEventListener('blur', () => hud.stopHold());
  root.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('keydown', (e) => {
    if (e.key === 'Tab' || e.key.startsWith('Arrow')) cls(root, 'kb', true);
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { e.preventDefault(); if (!modals.escape() && !title.on && canPause()) panels.pause(); return; }
    if (title.on && !modals.stack.length && (e.key === 'Enter' || e.key === ' ') && e.target?.tagName !== 'BUTTON') { e.preventDefault(); title.enter(); return; }
    if (modals.stack.length || title.on || /^(INPUT|TEXTAREA)$/.test(e.target?.tagName)) return;
    if (e.key === 'p' || e.key === 'P' || (e.code === 'KeyP' && !/^[a-z]$/i.test(e.key))) { if (canPause()) panels.pause(); return; }
    if (getState().phase === 'cinematic' || ctx.bars) return;
    if (hud.key(e)) e.preventDefault();
  });
  const canPause = () => { const p = getState().phase; return p === 'play' || p === 'done'; };
  setReduced(getState()?.settings?.reducedMotion);

  return {
    update(dt) {
      const s = getState(); if (!s) return;
      if (s.settings && !!s.settings.reducedMotion !== !!reducedSet) setReduced(!!s.settings.reducedMotion);
      const film = !!s.bars || cinema.on; // the controls come back when the words of the scene are gone, not under them
      if (after && !film) { const o = after; after = null; if (s.phase === 'play') { banner.clear(); view.intro(o); } }
      if (ctx.bars !== film) { ctx.bars = film; sync(); if (ctx.bars) hud.stopHold(); }
      const cine = ctx.bars || s.phase === 'cinematic' || (s.phase === 'title' && !title.on && !titled);
      cls(root, 'cine', cine); hostShow(s.phase === 'title' ? '' : 'hidden');
      ring.update(s, dt); hud.update(s, dt); tut.update(s); cls(root, 'ulting', !!s.ult?.on); ctx.bird = !!s.bird && !s.bars; cls(root, 'birding', ctx.bird);
      // a message that something else covers waits until it can be read
      if (!(!ctx.big && (view.shown() || ctx.bird)) && !(ctx.tall && s.ult?.on) && !(banner.shown() && (root._c_bossing || !ctx.big && (!ctx.tall || root['_c_tut-on'] || s.boost)))) toasts.update(dt); banner.update(dt); view.update(s, dt); modals.update(s); cinema.update(s, dt);
      const top = (s.boss ? 1 : 0) + (s.erupting ? 2 : 0) + (s.boost ? 4 : 0) + (s.event?.text ? 8 : 0) + (s.cleared ? 16 : 0) + (cine ? 32 : 0) + (root._c_bossing ? 64 : 0); if (top !== under) { under = top; requestAnimationFrame(place); }
      const lv = s.erupting ? 3 : s.anger > 0.9 ? 2 : s.anger > 0.75 ? 1 : 0;
      if (danger._l !== lv) { danger._l = lv; danger.dataset.l = lv; }
      cls(frost, 'on', s.frost > 0.15);
    },
    float, toast: toasts.toast, banner(...a) { view.clear(); banner.show(...a); }, intro(o) { if (cinema.on) { after = o; return; } after = null; banner.clear(); view.intro(o); }, // the card of the layer waits for the words of a scene
    showMutatorChoice: panels.mutators, showLayerDone: panels.layerDone, showOffline: panels.offline, showWin: panels.win,
    showUniverseChoice: nova.choose, askNova: nova.ask, evolve: cinema.evolve, arrive: cinema.arrive, star: cinema.star, mastery(o) { mastery.star(o.id); cinema.star(o); },
    hideAll() { modals.closeAll(); toasts.clear(); banner.clear(); view.clear(); after = null; tut.show(null); cinema.clear(); },
    start(cb) { titled = true; title.start(cb); },
    tutorial: tut.show,
    isBlocking: () => modals.stack.length > 0,
  };
}
