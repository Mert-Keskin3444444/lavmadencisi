import { el, cls } from './ui/dom.js';
import { createHud } from './ui/hud.js';
import { createRing } from './ui/ring.js';
import { createFloats, createToasts, createBanner } from './ui/feedback.js';
import { createModals, createPanels } from './ui/panels.js';
import { createRankPanel } from './ui/rankpanel.js';
import { createLayerView, openAtlas } from './ui/atlas.js';
import { createTitle } from './ui/title.js';
import { createTutorial } from './ui/tutorial.js';

export { fmt, pct, clock } from './ui/format.js';

export function createUI({ root, actions = {}, getState, rank = null }) {
  root.classList.add('lm'); root.lang = 'tr';
  const mqR = window.matchMedia?.('(prefers-reduced-motion: reduce)'), mqT = window.matchMedia?.('(pointer: coarse)');
  const ctx = {
    root, actions, getState, rank, w: innerWidth, h: innerHeight, big: true, reduced: false, touch: !!mqT?.matches, ringR: 90,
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
  const danger = lay('edge e-danger'), frost = lay('edge e-frost'), shade = lay('shade'), ringL = lay('ring-l'), floatL = lay('float-l');
  const open = { atlas: () => openAtlas(ctx, modals), road: () => panels.road(), rank: () => createRankPanel(ctx, modals), daily: () => panels.daily(), news: () => panels.news(), settings: () => panels.settings(), achievements: () => panels.achievements(), stats: () => panels.stats(), pause: () => panels.pause(), tree: () => panels.tree(), prestige: () => panels.prestige() };
  const ring = createRing(ctx, ringL);
  const float = createFloats(ctx, floatL);
  const hud = createHud(ctx, root, open);
  const tutL = lay('tut-l');
  const tut = createTutorial(ctx, tutL, hud);
  const noteL = lay('note-l');
  const view = createLayerView(ctx, noteL, shade, hud.tc);
  const banner = createBanner(ctx, noteL), toasts = createToasts(ctx, noteL);
  const titleL = lay('title-l'), modalL = lay('modal-l');
  const modals = createModals(ctx, modalL, sync);
  const panels = createPanels(ctx, modals, open);
  const title = createTitle(ctx, titleL, open);
  let reducedSet = null, titled = false;

  function setReduced(v) { reducedSet = v; ctx.reduced = !!v || !!mqR?.matches; cls(root, 'rm', ctx.reduced); }
  function sync() {
    const m = modals.stack.length > 0;
    hud.hud.inert = m || title.on; titleL.inert = m;
    cls(root, 'titled', title.on); cls(root, 'modal-on', m);
    if (m) hud.stopHold();
  }
  function resize() {
    ctx.w = innerWidth; ctx.h = innerHeight; ctx.big = ctx.w > 700 && ctx.h > 480 && !(ctx.w <= 1100 && ctx.h >= ctx.w); // the phone layout of style.css also serves upright tablets
    ctx.ringR = Math.max(44, Math.min(124, 1.62 * Math.min(ctx.h * 0.057, ctx.w / 20.5) * 1.22));
    ring.size(ctx.w, ctx.h); requestAnimationFrame(tut.place);
  }
  addEventListener('resize', resize); resize();
  addEventListener('pointerdown', (e) => { ctx.touch = e.pointerType === 'touch'; cls(root, 'touch', ctx.touch); cls(root, 'kb', false); }, true);
  // While one finger digs, browsers send no click for a second finger. Give it one, so skills and buttons work with the other hand.
  const second = new Map(); let mine = null, mineT = 0;
  const under = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.lm button:not(.card)');
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && !e.isPrimary) second.set(e.pointerId, under(e)); }, true);
  addEventListener('pointercancel', (e) => second.delete(e.pointerId), true);
  addEventListener('pointerup', (e) => { const b = second.get(e.pointerId); second.delete(e.pointerId); if (b && b === under(e)) { mine = null; b.click(); mine = b; mineT = e.timeStamp; } }, true);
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
    if (getState().phase === 'cinematic') return;
    if (hud.key(e)) e.preventDefault();
  });
  const canPause = () => { const p = getState().phase; return p === 'play' || p === 'done'; };
  setReduced(getState()?.settings?.reducedMotion);

  return {
    update(dt) {
      const s = getState(); if (!s) return;
      if (s.settings && !!s.settings.reducedMotion !== !!reducedSet) setReduced(!!s.settings.reducedMotion);
      const cine = s.phase === 'cinematic' || (s.phase === 'title' && !title.on && !titled);
      cls(root, 'cine', cine); hostShow(s.phase === 'title' ? '' : 'hidden');
      ring.update(s, dt); hud.update(s, dt); tut.update(s); if (ctx.big || !view.shown()) toasts.update(dt); banner.update(dt); view.update(s, dt); modals.update(s);
      const lv = s.erupting ? 3 : s.anger > 0.9 ? 2 : s.anger > 0.75 ? 1 : 0;
      if (danger._l !== lv) { danger._l = lv; danger.dataset.l = lv; }
      cls(frost, 'on', s.frost > 0.15);
    },
    float, toast: toasts.toast, banner(...a) { view.clear(); banner.show(...a); }, intro(o) { banner.clear(); view.intro(o); },
    showMutatorChoice: panels.mutators, showLayerDone: panels.layerDone, showOffline: panels.offline, showWin: panels.win,
    hideAll() { modals.closeAll(); toasts.clear(); banner.clear(); view.clear(); tut.show(null); },
    start(cb) { titled = true; title.start(cb); },
    tutorial: tut.show,
    isBlocking: () => modals.stack.length > 0,
  };
}
