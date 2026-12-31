import { el, txt } from './dom.js';
import { icon } from './icons.js';
import { fmt, clock } from './format.js';
import { layerAt } from '../config.js';
import { NAME_MAX, COUNTRIES } from '../rank.js';
import { zeros } from '../numbers.js';

const TABS = [['earned', 'Toplam kazanç'], ['deep', 'En derin'], ['speed', 'En hızlı bitiriş']];

const LANG = 'tr'; let names; try { names = new Intl.DisplayNames([LANG], { type: 'region' }); } catch { /* old browser: the codes stay */ }
const landName = (c) => { try { return names?.of(c) || c; } catch { return c; } };

export function createRankPanel(ctx, modals) {
  const rank = ctx.rank; let out, tab = 'earned', mineOnly = false, landB, drawn = -1, edit = !rank.state.name, me, list, note = '', wait = false, meKey = '';
  const btn = (label, c, fn) => { const b = el('button', 'btn ' + c, `<span>${label}</span>`); b.addEventListener('click', () => { ctx.click(); fn(b); }); return b; };

  function drawMe() {
    const s = rank.state, key = [edit, wait, note, s.name, s.land, s.sent].join('|'); if (key === meKey) return; meKey = key;
    const typed = me.querySelector('input')?.value, picked = me.querySelector('select')?.value; me.textContent = ''; if (out) out.hidden = !s.name;
    if (edit) {
      const f = el('form', 'rk-me'), l = el('label', '', 'Sıralamadaki ismin<small>Üyelik yok, ismini istediğin zaman değiştirirsin. Herkes görür, gerçek adını yazma.</small>'), i = el('input', 'rk-in');
      i.id = l.htmlFor = 'rk-name'; i.type = 'text'; i.maxLength = NAME_MAX; i.placeholder = 'Örnek: Lav Ustası'; i.autocomplete = 'off'; i.spellcheck = false; i.enterKeyHint = 'done'; i.value = typed ?? s.name; i.disabled = wait;
      const c = el('select', 'rk-in rk-land'); c.setAttribute('aria-label', 'Ülken'); c.disabled = wait; c.append(new Option('Ülkemi gösterme', ''));
      for (const [k, v] of COUNTRIES.map((k) => [k, landName(k)]).sort((x, y) => x[1].localeCompare(y[1], LANG))) c.append(new Option(v, k)); c.value = picked ?? s.land;
      const go = el('button', 'btn go', `<span>${wait ? 'Gönderiliyor' : s.name ? 'Değiştir' : 'Sıralamaya gir'}</span>`); go.type = 'submit'; go.disabled = wait;
      const m = el('p', 'rk-msg'); m.setAttribute('role', 'alert'); txt(m, note);
      f.append(l, i, c, go); if (s.name && !wait) f.append(btn('Vazgeç', 'ghost', () => { edit = false; note = ''; drawMe(); })); f.append(m);
      f.addEventListener('submit', async (e) => { e.preventDefault(); if (wait) return; ctx.click(); wait = true; note = ''; i.blur(); drawMe(); note = await rank.join(i.value, c.value); wait = false; edit = !rank.state.name || /harf|olmaz|desteklemiyor/.test(note); drawMe(); drawList(); });
      me.append(f); return;
    }
    const b = el('div', 'rk-me'), n = el('div', 'rk-n'), sub = el('small');
    n.append(document.createTextNode(s.land ? `${s.name}, ${landName(s.land)}` : s.name), sub); txt(sub, s.sent === 'fail' ? 'Skorun gitmedi, birazdan yine deneyeceğiz' : s.sent === 'sending' ? 'Skorun gönderiliyor' : 'Skorun oynadıkça güncellenir');
    b.append(n, btn('Değiştir', 'ghost', () => { edit = true; note = ''; drawMe(); me.querySelector('input')?.focus(); })); if (note) { const m = el('p', 'rk-msg'); txt(m, note); b.append(m); }
    me.append(b);
  }
  function row(r, place) {
    const li = el('li', (place <= 3 ? 'p' + place : '') + (r.id === rank.state.id ? ' me' : '')), p = el('span', 'rk-p'), w = el('span', 'rk-w'), b = el('b'), sm = el('small'), v = el('span', 'rk-v');
    p.textContent = place; b.textContent = r.name; b.dir = 'auto'; if (r.land) { const t = el('span', 'rk-c', r.land); t.title = landName(r.land); w.classList.add('has-c'); w.append(t); } if (r.earned >= 1e100) li.classList.add('googol'); sm.textContent = tab === 'speed' ? `${fmt(r.earned)} kazanç` : tab === 'earned' && r.earned >= 1e6 ? `${zeros(r.earned)} sıfır, Katman ${r.deep + 1}` : layerAt(r.deep).name; v.textContent = tab === 'speed' ? clock(r.best) : tab === 'deep' ? `Katman ${r.deep + 1}` : fmt(r.earned);
    w.append(b, sm); li.append(p, w, v); return li;
  }
  function drawList() {
    const s = rank.state, d = rank.board(tab, mineOnly ? s.land : ''); if (!s.land) mineOnly = false; landB.hidden = !s.land; if (s.land) { txt(landB, mineOnly ? 'Tüm dünyayı göster' : `Yalnızca ${landName(s.land)}`); landB.setAttribute('aria-pressed', mineOnly); } list.textContent = '';
    if (d.rows.length) {
      const o = el('ol', 'rk'); d.rows.forEach((r, i) => o.append(row(r, i + 1))); list.append(o);
      if (d.mine && d.mine.place > d.rows.length) { const own = el('ol', 'rk rk-own'); own.append(row(d.mine.row, d.mine.place)); list.append(own); }
      if (s.status === 'stale') list.append(el('p', 'note', 'Bağlanamadık. Bu, elimizdeki son liste.'));
      return;
    }
    const q = el('div', 'rk-st'); q.setAttribute('role', 'status');
    if (s.status === 'error') { q.textContent = 'Sıralamaya bağlanamadık. İnternetini kontrol edip tekrar dene.'; q.append(btn('Tekrar dene', 'ghost', () => rank.refresh())); }
    else q.textContent = s.status === 'ready' ? (tab === 'speed' ? 'Volkanın Kalbi’ni henüz kimse temizlemedi. İlk sen ol!' : 'Liste henüz boş. İlk sıra seni bekliyor!') : 'Sıralama yükleniyor';
    list.append(q);
  }
  return modals.open({ id: 'rank', title: 'Dünya sıralaması', ic: 'rank', cls: 'mid', build(b, m) {
    me = el('div'); list = el('div');
    const seg = el('div', 'seg rk-tabs'); seg.setAttribute('role', 'radiogroup'); seg.setAttribute('aria-label', 'Sıralama türü');
    const tb = TABS.map(([id, l]) => { const x = el('button', '', l); x.setAttribute('role', 'radio'); x.addEventListener('click', () => { ctx.click(); tab = id; mark(); drawList(); }); seg.append(x); return x; });
    const mark = () => tb.forEach((x, i) => { x.classList.toggle('on', TABS[i][0] === tab); x.setAttribute('aria-checked', TABS[i][0] === tab); });
    mark(); landB = el('button', 'rk-out rk-fl'); landB.addEventListener('click', () => { ctx.click(); mineOnly = !mineOnly; drawList(); }); b.append(me, seg, landB, list);
    out = el('button', 'rk-out', 'Sıralamadan çık'); out.addEventListener('click', async () => { ctx.click(); out.disabled = true; const ok = await rank.leave(); out.disabled = false; if (ok) { edit = true; note = ''; } else note = 'Sıralamadan çıkamadın, tekrar dene.'; drawMe(); drawList(); }); b.append(out);
    drawMe(); drawList(); rank.submit(true); rank.refresh();
  }, update() { if (drawn !== rank.state.version) { drawn = rank.state.version; drawMe(); drawList(); } } });
}
