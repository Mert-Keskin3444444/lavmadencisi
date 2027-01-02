import { el, txt } from './dom.js';
import { icon } from './icons.js';
import { clock } from './format.js';
import { layerAt } from '../config.js';
import { NAME_MAX, COUNTRIES } from '../rank.js';
import { count, fmtLg, zerosLg } from '../numbers.js';

const STEP = 100; // rows that come in at a time while the player scrolls down
const TABS = [['earned', 'Total ganho'], ['deep', 'Mais fundo'], ['speed', 'Final mais rápido']];

const LANG = 'pt-BR'; let names; try { names = new Intl.DisplayNames([LANG], { type: 'region' }); } catch { /* old browser: the codes stay */ }
const landName = (c) => { try { return names?.of(c) || c; } catch { return c; } };

export function createRankPanel(ctx, modals) {
  const rank = ctx.rank; let out, tab = 'earned', mineOnly = false, room = STEP, eye = null, landB, drawn = -1, edit = !rank.state.name, me, list, note = '', wait = false, meKey = '';
  const btn = (label, c, fn) => { const b = el('button', 'btn ' + c, `<span>${label}</span>`); b.addEventListener('click', () => { ctx.click(); fn(b); }); return b; };

  function drawMe() {
    const s = rank.state, key = [edit, wait, note, s.name, s.land, s.sent].join('|'); if (key === meKey) return; meKey = key;
    const typed = me.querySelector('input')?.value, picked = me.querySelector('select')?.value; me.textContent = ''; if (out) out.hidden = !s.name;
    if (edit) {
      const f = el('form', 'rk-me'), l = el('label', '', 'Seu nome no ranking<small>Sem cadastro, mude quando quiser. Todo mundo vê, então não use seu nome verdadeiro.</small>'), i = el('input', 'rk-in');
      i.id = l.htmlFor = 'rk-name'; i.type = 'text'; i.maxLength = NAME_MAX; i.placeholder = 'Exemplo: Rei da Lava'; i.autocomplete = 'off'; i.spellcheck = false; i.enterKeyHint = 'done'; i.value = typed ?? s.name; i.disabled = wait;
      const c = el('select', 'rk-in rk-land'); c.setAttribute('aria-label', 'Seu país'); c.disabled = wait; c.append(new Option('Não mostrar meu país', ''));
      for (const [k, v] of COUNTRIES.map((k) => [k, landName(k)]).sort((x, y) => x[1].localeCompare(y[1], LANG))) c.append(new Option(v, k)); c.value = picked ?? s.land;
      const go = el('button', 'btn go', `<span>${wait ? 'Enviando' : s.name ? 'Mudar' : 'Entrar no ranking'}</span>`); go.type = 'submit'; go.disabled = wait;
      const m = el('p', 'rk-msg'); m.setAttribute('role', 'alert'); txt(m, note);
      f.append(l, i, c, go); if (s.name && !wait) f.append(btn('Cancelar', 'ghost', () => { edit = false; note = ''; drawMe(); })); f.append(m);
      f.addEventListener('submit', async (e) => { e.preventDefault(); if (wait) return; ctx.click(); wait = true; note = ''; i.blur(); drawMe(); note = await rank.join(i.value, c.value); wait = false; edit = !rank.state.name || /letras|permitido|compatível/.test(note); drawMe(); drawList(); });
      me.append(f); return;
    }
    const b = el('div', 'rk-me'), n = el('div', 'rk-n'), sub = el('small');
    n.append(document.createTextNode(s.land ? `${s.name}, ${landName(s.land)}` : s.name), sub); txt(sub, s.sent === 'fail' ? 'Sua pontuação não foi enviada, vamos tentar de novo' : s.sent === 'sending' ? 'Enviando sua pontuação' : 'Sua pontuação se atualiza enquanto você joga');
    b.append(n, btn('Mudar', 'ghost', () => { edit = true; note = ''; drawMe(); me.querySelector('input')?.focus(); })); if (note) { const m = el('p', 'rk-msg'); txt(m, note); b.append(m); }
    me.append(b);
  }
  function row(r, place) {
    const li = el('li', (place <= 3 ? 'p' + place : '') + (r.id === rank.state.id ? ' me' : '')), p = el('span', 'rk-p'), w = el('span', 'rk-w'), b = el('b'), sm = el('small'), v = el('span', 'rk-v');
    b.textContent = r.name; b.dir = 'auto'; if (r.land) { const t = el('span', 'rk-c', r.land); t.title = landName(r.land); w.classList.add('has-c'); w.append(t); } p.textContent = count(place); if (r.lg >= 100) { li.classList.add('googol'); li.style.setProperty('--tier', Math.floor(r.lg / 100) - 1); } sm.textContent = tab === 'speed' ? `${fmtLg(r.lg)} ganhos` : tab === 'earned' && r.lg >= 6 ? `${count(zerosLg(r.lg))} zeros, Camada ${count(r.deep + 1)}` : layerAt(r.deep).name; v.textContent = tab === 'speed' ? clock(r.best) : tab === 'deep' ? `Camada ${count(r.deep + 1)}` : fmtLg(r.lg);
    w.append(b, sm); li.append(p, w, v); return li;
  }
  // the list has no last row on the screen: before you reach the end the next hundred are there
  function watch(o) { eye?.disconnect(); eye = null; if (typeof IntersectionObserver !== 'function') { room = Infinity; return; } eye = new IntersectionObserver((q) => { if (q.some((x) => x.isIntersecting)) { room += STEP; const at = scroller()?.scrollTop; drawList(); if (at != null) scroller().scrollTop = at; } }, { rootMargin: '600px' }); eye.observe(o.lastElementChild); }
  const scroller = () => { let e = list; while (e && !(e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY))) e = e.parentElement; return e; };
  function drawList() {
    const s = rank.state, d = rank.board(tab, mineOnly ? s.land : '', room); if (!s.land) mineOnly = false; landB.hidden = !s.land; if (s.land) { txt(landB, mineOnly ? 'Mostrar o mundo todo' : `Só ${landName(s.land)}`); landB.setAttribute('aria-pressed', mineOnly); } list.textContent = '';
    if (d.rows.length) {
      const o = el('ol', 'rk'); d.rows.forEach((r, i) => o.append(row(r, i + 1))); list.append(o); if (d.total > d.rows.length) watch(o); else { eye?.disconnect(); eye = null; }
      if (d.mine && d.mine.place > d.rows.length) { const own = el('ol', 'rk rk-own'); own.append(row(d.mine.row, d.mine.place)); list.append(own); }
      if (s.status === 'stale') list.append(el('p', 'note', 'Sem conexão. Esta é a última lista que temos.'));
      return;
    }
    const q = el('div', 'rk-st'); q.setAttribute('role', 'status');
    if (s.status === 'error') { q.textContent = 'Não foi possível abrir o ranking. Confira sua conexão e tente de novo.'; q.append(btn('Tentar de novo', 'ghost', () => rank.refresh())); }
    else q.textContent = s.status === 'ready' ? (tab === 'speed' ? 'Ninguém limpou o Coração do Vulcão ainda. Seja a primeira pessoa!' : 'A lista ainda está vazia. O primeiro lugar espera por você!') : 'Carregando o ranking';
    list.append(q);
  }
  return modals.open({ id: 'rank', title: 'Ranking mundial', ic: 'rank', cls: 'mid', build(b, m) {
    me = el('div'); list = el('div');
    const seg = el('div', 'seg rk-tabs'); seg.setAttribute('role', 'radiogroup'); seg.setAttribute('aria-label', 'Tipo de ranking');
    const tb = TABS.map(([id, l]) => { const x = el('button', '', l); x.setAttribute('role', 'radio'); x.addEventListener('click', () => { ctx.click(); tab = id; room = STEP; mark(); drawList(); }); seg.append(x); return x; });
    const mark = () => tb.forEach((x, i) => { x.classList.toggle('on', TABS[i][0] === tab); x.setAttribute('aria-checked', TABS[i][0] === tab); });
    mark(); landB = el('button', 'rk-out rk-fl'); landB.addEventListener('click', () => { ctx.click(); mineOnly = !mineOnly; room = STEP; drawList(); }); b.append(me, seg, landB, list);
    out = el('button', 'rk-out', 'Sair do ranking'); out.addEventListener('click', async () => { ctx.click(); out.disabled = true; const ok = await rank.leave(); out.disabled = false; if (ok) { edit = true; note = ''; } else note = 'Não deu para sair, tente de novo.'; drawMe(); drawList(); }); b.append(out);
    drawMe(); drawList(); rank.submit(true); rank.refresh();
  }, update() { if (drawn !== rank.state.version) { drawn = rank.state.version; drawMe(); drawList(); } } });
}
