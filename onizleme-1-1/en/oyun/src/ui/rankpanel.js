import { el, txt } from './dom.js';
import { icon } from './icons.js';
import { fmt, clock } from './format.js';
import { layerAt } from '../config.js';
import { NAME_MAX } from '../rank.js';

const TABS = [['earned', 'Total earned'], ['deep', 'Deepest'], ['speed', 'Fastest finish']];

export function createRankPanel(ctx, modals) {
  const rank = ctx.rank; let out, tab = 'earned', drawn = -1, edit = !rank.state.name, me, list, note = '', wait = false, meKey = '';
  const btn = (label, c, fn) => { const b = el('button', 'btn ' + c, `<span>${label}</span>`); b.addEventListener('click', () => { ctx.click(); fn(b); }); return b; };

  function drawMe() {
    const s = rank.state, key = [edit, wait, note, s.name, s.sent].join('|'); if (key === meKey) return; meKey = key;
    const typed = me.querySelector('input')?.value; me.textContent = ''; if (out) out.hidden = !s.name;
    if (edit) {
      const f = el('form', 'rk-me'), l = el('label', '', 'Your leaderboard name<small>No sign-up, change it any time. Everyone can see it, so do not use your real name.</small>'), i = el('input', 'rk-in');
      i.id = l.htmlFor = 'rk-name'; i.type = 'text'; i.maxLength = NAME_MAX; i.placeholder = 'Example: Lava Master'; i.autocomplete = 'off'; i.spellcheck = false; i.enterKeyHint = 'done'; i.value = typed ?? s.name; i.disabled = wait;
      const go = el('button', 'btn go', `<span>${wait ? 'Sending' : s.name ? 'Change' : 'Join the leaderboard'}</span>`); go.type = 'submit'; go.disabled = wait;
      const m = el('p', 'rk-msg'); m.setAttribute('role', 'alert'); txt(m, note);
      f.append(l, i, go); if (s.name && !wait) f.append(btn('Cancel', 'ghost', () => { edit = false; note = ''; drawMe(); })); f.append(m);
      f.addEventListener('submit', async (e) => { e.preventDefault(); if (wait) return; ctx.click(); wait = true; note = ''; i.blur(); drawMe(); note = await rank.join(i.value); wait = false; edit = !rank.state.name || /letters|not allowed|not support/.test(note); drawMe(); drawList(); });
      me.append(f); return;
    }
    const b = el('div', 'rk-me'), n = el('div', 'rk-n'), sub = el('small');
    n.append(document.createTextNode(s.name), sub); txt(sub, s.sent === 'fail' ? 'Your score could not be sent, we will retry' : s.sent === 'sending' ? 'Sending your score' : 'Your score updates as you play');
    b.append(n, btn('Change name', 'ghost', () => { edit = true; note = ''; drawMe(); me.querySelector('input')?.focus(); })); if (note) { const m = el('p', 'rk-msg'); txt(m, note); b.append(m); }
    me.append(b);
  }
  function row(r, place) {
    const li = el('li', (place <= 3 ? 'p' + place : '') + (r.id === rank.state.id ? ' me' : '')), p = el('span', 'rk-p'), w = el('span', 'rk-w'), b = el('b'), sm = el('small'), v = el('span', 'rk-v');
    p.textContent = place; b.textContent = r.name; b.dir = 'auto'; sm.textContent = tab === 'speed' ? `${fmt(r.earned)} earned` : layerAt(r.deep).name; v.textContent = tab === 'speed' ? clock(r.best) : tab === 'deep' ? `Layer ${r.deep + 1}` : fmt(r.earned);
    w.append(b, sm); li.append(p, w, v); return li;
  }
  function drawList() {
    const s = rank.state, d = rank.board(tab); list.textContent = '';
    if (d.rows.length) {
      const o = el('ol', 'rk'); d.rows.forEach((r, i) => o.append(row(r, i + 1))); list.append(o);
      if (d.mine && d.mine.place > d.rows.length) { const own = el('ol', 'rk rk-own'); own.append(row(d.mine.row, d.mine.place)); list.append(own); }
      if (s.status === 'stale') list.append(el('p', 'note', 'Could not connect, showing the last known list.'));
      return;
    }
    const q = el('div', 'rk-st'); q.setAttribute('role', 'status');
    if (s.status === 'error') { q.textContent = 'Could not reach the leaderboard. Check your connection and try again.'; q.append(btn('Try again', 'ghost', () => rank.refresh())); }
    else q.textContent = s.status === 'ready' ? (tab === 'speed' ? 'Nobody has cleared the Heart of the Volcano yet. Be the first!' : 'The list is still empty. First place is waiting for you!') : 'Loading leaderboard';
    list.append(q);
  }
  return modals.open({ id: 'rank', title: 'World leaderboard', ic: 'rank', cls: 'mid', build(b, m) {
    me = el('div'); list = el('div');
    const seg = el('div', 'seg rk-tabs'); seg.setAttribute('role', 'radiogroup'); seg.setAttribute('aria-label', 'Leaderboard type');
    const tb = TABS.map(([id, l]) => { const x = el('button', '', l); x.setAttribute('role', 'radio'); x.addEventListener('click', () => { ctx.click(); tab = id; mark(); drawList(); }); seg.append(x); return x; });
    const mark = () => tb.forEach((x, i) => { x.classList.toggle('on', TABS[i][0] === tab); x.setAttribute('aria-checked', TABS[i][0] === tab); });
    mark(); b.append(me, seg, list);
    out = el('button', 'rk-out', 'Leave the leaderboard'); out.addEventListener('click', async () => { ctx.click(); out.disabled = true; const ok = await rank.leave(); out.disabled = false; if (ok) { edit = true; note = ''; } else note = 'Could not leave, try again.'; drawMe(); drawList(); }); b.append(out);
    drawMe(); drawList(); rank.submit(true); rank.refresh();
  }, update() { if (drawn !== rank.state.version) { drawn = rank.state.version; drawMe(); drawList(); } } });
}
