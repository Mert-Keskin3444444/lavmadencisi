import { TREE, MUTATORS, LAYERS } from '../config.js';
import { el, txt, cls, bar, esc } from './dom.js';
import { icon } from './icons.js';
import { fmt, clock } from './format.js';

const FOCUS = 'button:not([disabled]),input,[tabindex="0"]';

export function createModals(ctx, parent, onChange) {
  const stack = [];
  const top = () => stack[stack.length - 1];
  function open({ id, title, ic, cls: c = '', closable = true, onClose, onGone, build, update }) {
    const old = stack.find((m) => m.id === id); if (old) close(old, true);
    const wrap = el('div', 'modal-w'), box = el('div', 'panel modal ' + c);
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', title); box.tabIndex = -1;
    const head = el('header', 'md-h', `${ic ? `<span class="md-ic">${icon(ic)}</span>` : ''}<h2>${esc(title)}</h2>`);
    const body = el('div', 'md-b');
    const m = { id, wrap, box, onClose, onGone, closable, update, back: document.activeElement };
    if (closable) { const x = el('button', 'ibtn md-x', icon('close')); x.setAttribute('aria-label', 'Close'); x.addEventListener('click', () => { ctx.click(); close(m); }); head.append(x); }
    box.append(head, body); wrap.append(box);
    m.api = { close: (silent) => close(m, silent), body, box };
    build(body, m.api);
    if (closable) wrap.addEventListener('pointerdown', (e) => { if (e.target === wrap) close(m); });
    wrap.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const f = [...box.querySelectorAll(FOCUS)].filter((n) => n.offsetParent); if (!f.length) return;
      const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === a || document.activeElement === box)) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    });
    const prev = top(); if (prev) prev.box.inert = true;
    parent.append(wrap); stack.push(m); onChange();
    (box.querySelector('[data-focus]') || box).focus({ preventScroll: true });
    if (!ctx.reduced) { wrap.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 160 }); box.animate?.([{ transform: 'translateY(26px) scale(.94)' }, { transform: 'translateY(-4px) scale(1.01)', offset: 0.7 }, { transform: 'none' }], { duration: 300, easing: 'ease-out' }); }
    return m.api;
  }
  function close(m, silent) {
    const i = stack.indexOf(m); if (i < 0) return;
    stack.splice(i, 1);
    const t = top(); if (t) t.box.inert = false;
    m.wrap.style.pointerEvents = 'none';
    const a = ctx.reduced ? null : m.wrap.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: 130, fill: 'forwards' });
    if (a) a.onfinish = () => m.wrap.remove(); else m.wrap.remove();
    onChange();
    if (m.back && m.back.isConnected && m.back !== document.body) m.back.focus({ preventScroll: true });
    m.onGone?.();
    if (!silent) m.onClose?.();
  }
  return {
    open, stack,
    escape() { const m = top(); if (!m) return false; if (m.closable) { ctx.click(); close(m); } return true; },
    closeAll() { while (stack.length) close(top(), true); },
    update(s) { for (const m of stack) m.update?.(s); },
  };
}

export function createPanels(ctx, modals) {
  const { actions, getState } = ctx;
  const btn = (label, c, fn, focus) => { const b = el('button', 'btn ' + c, `<span>${label}</span>`); if (focus) b.dataset.focus = ''; b.addEventListener('click', () => { ctx.click(); fn(b); }); return b; };
  const rows = (list) => `<dl class="rows">${list.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>`;

  function confirm({ title, text, yes, no = 'Cancel', danger, onYes }) {
    modals.open({ id: 'confirm', title, cls: 'small', ic: danger ? 'flame' : null, build(b, m) {
      b.append(el('p', 'lead', text));
      const f = el('div', 'md-f'); f.append(btn(no, 'ghost', () => m.close(), true), btn(yes, danger ? 'bad' : 'go', () => { m.close(); onYes(); })); b.append(f);
    } });
  }

  function settings() {
    const S = getState().settings || {};
    modals.open({ id: 'settings', title: 'Settings', ic: 'gear', cls: 'mid', build(b) {
      const row = (label, node, note) => { const r = el('div', 'set', `<div class="set-l"><b>${label}</b>${note ? `<small>${note}</small>` : ''}</div>`); r.append(node); b.append(r); };
      const set = (k, v) => { actions.setSetting?.(k, v); ctx.onSetting(k, v); };
      const seg = el('div', 'seg'); seg.setAttribute('role', 'radiogroup'); seg.setAttribute('aria-label', 'Graphics quality');
      const Q = [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra']];
      const qb = Q.map(([v, l]) => { const x = el('button', '', l); x.setAttribute('role', 'radio'); x.addEventListener('click', () => { ctx.click(); mark(v); set('quality', v); }); seg.append(x); return x; });
      const mark = (v) => qb.forEach((x, i) => { cls(x, 'on', Q[i][0] === v); x.setAttribute('aria-checked', Q[i][0] === v); });
      mark(S.quality || 'auto');
      row('Graphics quality', seg, 'Lower it one step if the game stutters');
      const slide = (k, label) => {
        const w = el('div', 'slide'), i = el('input'), o = el('output');
        i.type = 'range'; i.min = 0; i.max = 100; i.step = 5; i.value = Math.round((S[k] ?? 0.7) * 100); i.setAttribute('aria-label', label);
        const show = () => { i.style.setProperty('--p', i.value + '%'); o.textContent = +i.value ? i.value + '%' : 'Off'; };
        i.addEventListener('input', () => { show(); set(k, i.value / 100); }); i.addEventListener('change', () => ctx.click());
        show(); w.append(i, o); row(label, w);
      };
      slide('music', 'Music'); slide('sfx', 'Sound effects');
      const tog = (k, label, def, note) => {
        const x = el('button', 'tog', '<i></i>'); let v = S[k] ?? def;
        x.setAttribute('role', 'switch'); x.setAttribute('aria-label', label);
        const show = () => { cls(x, 'on', v); x.setAttribute('aria-checked', v); };
        x.addEventListener('click', () => { v = !v; show(); ctx.click(); set(k, v); }); show(); row(label, x, note);
      };
      tog('shake', 'Camera shake', true); tog('reducedMotion', 'Reduced motion', false, 'Simplifies interface animations');
      const f = el('div', 'md-f left');
      f.append(btn('Reset progress', 'ghost dangerish', () => confirm({ title: 'Delete everything?', text: 'Your money, upgrades, Magma Essence tree and achievements will be erased. This cannot be undone.', yes: 'Yes, delete', danger: true, onYes: () => { modals.closeAll(); actions.resetSave?.(); ctx.afterReset?.(); } })));
      b.append(f);
    } });
  }

  function achievements() {
    const L = getState().achievements || [], d = L.filter((a) => a.done).length;
    modals.open({ id: 'ach', title: 'Achievements', ic: 'trophy', cls: 'wide', build(b) {
      b.append(el('div', 'ach-sum', `<span>${d} / ${L.length} completed</span><div class="track"><div class="fillb" style="transform:translate3d(${(L.length ? d / L.length - 1 : -1) * 100}%,0,0)"></div></div>`));
      b.append(el('ul', 'ach', [...L].sort((x, y) => !!y.done - !!x.done).map((a) => `<li class="${a.done ? 'done' : ''}"><span class="a-ic">${icon(a.done ? 'trophy' : 'lock')}</span><div><b>${esc(a.name)}</b><small>${esc(a.desc)}</small></div></li>`).join('')));
    } });
  }

  function stats() {
    let last = '', dl;
    const html = () => rows(Object.entries(getState().stats || {}));
    modals.open({ id: 'stats', title: 'Statistics', ic: 'stats', cls: 'mid', build(b) { dl = el('div'); b.append(dl); dl.innerHTML = last = html(); }, update() { const h = html(); if (h !== last) dl.innerHTML = last = h; } });
  }

  function pause() {
    if (modals.stack.some((m) => m.id === 'pause')) return;
    actions.pause?.(true);
    modals.open({ id: 'pause', title: 'Paused', ic: 'pause', cls: 'small', onGone: () => actions.pause?.(false), build(b, m) {
      const s = getState(), L = LAYERS[s.layer] || LAYERS[0];
      b.append(el('p', 'lead', `The volcano is waiting. ${esc(L.name)} is ${Math.floor((s.progress || 0) * 100)}% cleared.`));
      const c = el('div', 'menu');
      c.append(btn('Continue', 'go big', () => m.close(), true));
      const g = el('div', 'menu-g');
      for (const [ic, l, fn] of [['gear', 'Settings', settings], ['trophy', 'Achievements', achievements], ['stats', 'Statistics', stats], ['essence', 'Magma Essence', tree]]) { const x = el('button', 'tile', `${icon(ic)}<span>${l}</span>`); x.addEventListener('click', () => { ctx.click(); fn(); }); g.append(x); }
      c.append(g); b.append(c);
    } });
  }

  function tree() {
    const nodes = {}; let ess, gain, pb;
    modals.open({ id: 'tree', title: 'Magma Essence Tree', ic: 'essence', cls: 'wide treem', build(b) {
      const h = el('div', 'tr-h', `<div class="tr-e">${icon('essence')}<b></b><span>Magma Essence</span></div>`); ess = h.querySelector('b');
      const p = el('div', 'tr-p'); gain = el('span', 'tr-g'); pb = btn('Erupt the volcano', 'go', () => prestige()); p.append(gain, pb); h.append(p);
      const t = el('div', 'tree-g');
      TREE.forEach((d, i) => {
        const pips = d.max <= 8 ? `<span class="pips">${'<i></i>'.repeat(d.max)}</span>` : '<span class="pips bar"><u class="fillb"></u></span>';
        const n = el('button', 'node', `<span class="nd-ic">${icon(d.id)}</span><b class="nd-n">${esc(d.name)}</b><small>${esc(d.desc).replace(/[+-]\d+%?/g, '<span class="nb">$&</span>')}</small>${pips}<span class="nd-f"><span class="nd-l"></span><span class="nd-c">${icon('essence')}<b></b></span></span>`);
        n.style.setProperty('--i', i);
        n.addEventListener('click', () => { const st = getState().tree?.[d.id]; if (st?.can) { actions.buyTree?.(d.id); if (!ctx.reduced) n.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }], { duration: 220 }); } else { actions.buyTree?.(d.id); if (!ctx.reduced) n.animate?.([{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }], { duration: 180 }); } });
        nodes[d.id] = { n, d, l: n.querySelector('.nd-l'), c: n.querySelector('.nd-c b'), p: [...n.querySelectorAll('.pips i')], u: n.querySelector('.pips u') };
        t.append(n);
      });
      b.append(h, el('p', 'note', 'These powers are permanent and stay with you through every eruption.'), t);
      upd(getState());
    }, update: upd });
    function upd(s) {
      txt(ess, fmt(s.essence || 0));
      txt(gain, s.canPrestige ? `Erupt now for +${fmt(s.essenceGain || 0)}` : 'Reach Layer 3 to erupt');
      if (pb._on !== !!s.canPrestige) { pb._on = !!s.canPrestige; pb.disabled = !s.canPrestige; }
      for (const id in nodes) {
        const o = nodes[id], st = s.tree?.[id]; if (!st) continue;
        const max = st.level >= (st.max ?? o.d.max);
        txt(o.l, max ? 'Max' : `${st.level} / ${st.max ?? o.d.max}`); txt(o.c, max ? 'Done' : fmt(st.cost));
        o.p.forEach((p, i) => cls(p, 'on', i < st.level)); if (o.u) bar(o.u, st.level / o.d.max);
        cls(o.n, 'can', st.can); cls(o.n, 'max', max); cls(o.n, 'own', st.level > 0);
      }
    }
  }

  function prestige() {
    const s = getState();
    if (!s.canPrestige) return tree();
    modals.open({ id: 'prestige', title: 'Erupt the volcano?', ic: 'volcano', cls: 'mid erup', build(b, m) {
      b.append(el('div', 'bigwin', `${icon('essence')}<b>+${fmt(s.essenceGain || 0)}</b><span>Magma Essence</span>`));
      b.append(el('div', 'two', `<div class="lose"><h3>${icon('minus')}Lost to the lava</h3><p>Your money, upgrades and current layer</p></div><div class="keep"><h3>${icon('plus')}Comes with you</h3><p>Your Magma Essence tree, achievements and statistics</p></div>`));
      b.append(el('p', 'note', 'Then you pick one of three traits for your new volcano.'));
      const f = el('div', 'md-f'); f.append(btn('Dig a bit more', 'ghost', () => m.close()), btn('Erupt the volcano!', 'go big', () => { modals.closeAll(); actions.prestige?.(); }, true)); b.append(f);
    } });
  }

  function mutators(list, cb) {
    list = (list || []).map((m) => (typeof m === 'string' ? MUTATORS.find((x) => x.id === m) : m)).filter(Boolean);
    modals.open({ id: 'mut', title: 'New volcano, new rules', cls: 'wide mutm', closable: false, build(b, m) {
      b.append(el('p', 'lead', 'Pick the trait that applies for this whole run.'));
      const g = el('div', 'muts');
      list.forEach((d, i) => {
        const c = el('button', 'mcard mc-' + d.id, `<span class="mc-ic">${icon(d.id)}</span><b>${esc(d.name)}</b><span class="mc-g">${icon('plus')}<span>${esc(d.good)}</span></span><span class="mc-b">${icon('minus')}<span>${esc(d.bad)}</span></span><span class="mc-go">Choose</span>`);
        if (!ctx.reduced) c.animate?.([{ transform: 'translateY(60px) rotate(' + (i - 1) * 5 + 'deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, delay: 90 * i, fill: 'backwards', easing: 'cubic-bezier(.2,1.2,.4,1)' });
        c.addEventListener('click', () => { ctx.click(); m.close(true); cb?.(d.id); if (Object.values(getState().tree || {}).some((x) => x.can)) tree(); });
        g.append(c);
      });
      b.append(g);
    } });
  }

  // info fields are all optional, numbers get formatted, strings are shown as they are
  function infoRows(info) {
    const r = [], v = (x) => (typeof x === 'number' ? fmt(x) : x), has = (x) => x != null && x !== 0 && x !== '';
    if (has(info.reward)) r.push(['Clear bonus', '+' + v(info.rewardText ?? info.reward)]);
    if (has(info.earned)) r.push(['Earned this run', v(info.earned)]);
    if (has(info.time)) r.push(['Time', typeof info.time === 'number' ? clock(info.time) : info.time]);
    if (has(info.best)) r.push(['Your fastest finish', typeof info.best === 'number' ? clock(info.best) : info.best]);
    if (has(info.perfects)) r.push(['Perfect scoops', v(info.perfects)]);
    if (has(info.bestCombo)) r.push(['Highest combo', 'x' + info.bestCombo]);
    if (info.canPrestige && has(info.essenceGain)) r.push(['If you erupt now', `+${v(info.essenceGain)} Magma Essence`]);
    return r;
  }

  // Game portals do not allow outgoing links, so their builds (window.PORTAL) get no share button.
  function share(text) {
    if (window.PORTAL) return null;
    const url = 'https://mert-keskin3444444.github.io/lavmadencisi/en/';
    return btn('Share your score', 'ghost', async (b) => {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
      let ok = true; try { await navigator.clipboard.writeText(`${text} ${url}`); } catch { ok = false; }
      txt(b.firstChild, ok ? 'Copied' : 'Could not copy'); setTimeout(() => txt(b.firstChild, 'Share your score'), 2200);
    });
  }

  function layerDone(info, cb, stay) {
    info = info || {};
    const s = getState(), i = info.layer ?? s.layer ?? 0, L = LAYERS[i] || LAYERS[0], N = LAYERS[i + 1];
    let nb, warn, go;
    const needOf = (st) => (N && (st.upgrades?.armor?.level ?? 0) < N.armor ? N.armor : 0);
    const upd = (st) => {
      const need = needOf(st);
      txt(warn, need ? `${N.name} is far hotter: we need Heat Armor Lv. ${need} to descend. Yours is Lv. ${st.upgrades?.armor?.level ?? 0}.` : N ? `Next up: ${N.name}, ${N.depth} meters deep.` : '');
      cls(warn, 'hotw', need); nb.style.display = need ? 'none' : ''; txt(go, need ? 'Keep digging' : 'Upgrade first');
      cls(go.parentNode, 'go', need); cls(go.parentNode, 'ghost', !need);
    };
    const next = () => (cb ? cb() : actions.nextLayer?.());
    modals.open({ id: 'done', title: `${L.name} cleared!`, ic: 'trophy', cls: 'mid win', onClose: () => (stay || next)(), build(b, m) {
      b.append(el('div', 'gems', `<div class="burst"></div>${icon('gem')}${icon('trophy')}${icon('gem')}`));
      const r = infoRows(info); if (r.length) b.append(el('div', '', rows(r)));
      warn = el('p', 'lead'); b.append(warn);
      const f = el('div', 'md-f'), g = btn('', '', () => m.close()); go = g.firstChild;
      nb = btn('Descend', 'go big', () => { m.close(true); next(); }, true);
      const sh = share(info.time ? `Lava Miner: ${L.name} cleared in ${typeof info.time === 'number' ? clock(info.time) : info.time}. Can you beat it?` : `Lava Miner: ${L.name} cleared. Can you do it?`);
      f.append(g, ...(sh ? [sh] : []), nb); b.append(f);
      upd(s);
    }, update: upd });
  }

  function offline(amount, cb, seconds) {
    const a = typeof amount === 'object' && amount ? amount : { amount, seconds };
    modals.open({ id: 'offline', title: 'The robots kept busy', ic: 'robots', cls: 'small win', onClose: () => cb?.(), build(b, m) {
      b.append(el('p', 'lead', a.seconds || a.time ? `They dug for ${clock(a.seconds ?? a.time)} while you were away.` : 'They kept digging while you were away.'));
      b.append(el('div', 'bigwin', `${icon('gem')}<b>+${typeof a.amount === 'number' ? fmt(a.amount) : esc(a.amount)}</b>`));
      const f = el('div', 'md-f'); f.append(btn('Collect', 'go big', () => m.close(), true)); b.append(f);
    } });
  }

  function win(info, cb) {
    info = info || {};
    modals.open({ id: 'win', title: 'The Heart of the Volcano is yours!', ic: 'trophy', cls: 'mid win', onClose: () => cb?.(), build(b, m) {
      b.append(el('div', 'gems huge', `<div class="burst"></div>${icon('essence')}${icon('volcano')}${icon('essence')}`));
      b.append(el('p', 'lead', 'You cleared all five layers, well done. Erupt the volcano for Magma Essence and start again far stronger.'));
      const r = infoRows(info); if (r.length) b.append(el('div', '', rows(r)));
      const f = el('div', 'md-f'); const pr = info.canPrestige ?? getState().canPrestige;
      f.append(btn('Keep digging', pr ? 'ghost' : 'go big', () => m.close(), !pr));
      const sh = share(info.time ? `Lava Miner: the Heart of the Volcano is mine! My finish time: ${typeof info.time === 'number' ? clock(info.time) : info.time}. Can you beat it?` : 'Lava Miner: the Heart of the Volcano is mine! Can you do it?'); if (sh) f.append(sh);
      if (pr) f.append(btn('Erupt the volcano', 'go big', () => { m.close(); prestige(); }, true));
      b.append(f);
    } });
  }

  return { settings, achievements, stats, pause, tree, prestige, mutators, layerDone, offline, win, confirm };
}
