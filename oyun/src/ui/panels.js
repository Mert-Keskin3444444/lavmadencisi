import { TREE, MUTATORS, layerAt } from '../config.js';
import { el, txt, cls, bar, esc } from './dom.js';
import { icon } from './icons.js';
import { fmt, clock } from './format.js';
import { decodeSave } from '../save.js';
import { ROAD, digits, longName, zeroName, zeros } from '../numbers.js';
import { NEWS, newsLang, newsSeen, VERSION } from '../news.js';
import { canWrite, sendNote, NOTE_MAX } from '../gorus.js';

const FOCUS = 'button:not([disabled]),input,textarea,[tabindex="0"]';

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
    if (closable) { const x = el('button', 'ibtn md-x', icon('close')); x.setAttribute('aria-label', 'Kapat'); x.addEventListener('click', () => { ctx.click(); close(m); }); head.append(x); }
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

export function createPanels(ctx, modals, open) {
  const { actions, getState } = ctx;
  const btn = (label, c, fn, focus) => { const b = el('button', 'btn ' + c, `<span>${label}</span>`); if (focus) b.dataset.focus = ''; b.addEventListener('click', () => { ctx.click(); fn(b); }); return b; };
  const rows = (list) => `<dl class="rows">${list.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>`;

  function confirm({ title, text, yes, no = 'Vazgeç', danger, onYes }) {
    modals.open({ id: 'confirm', title, cls: 'small', ic: danger ? 'flame' : null, build(b, m) {
      b.append(el('p', 'lead', text));
      const f = el('div', 'md-f'); f.append(btn(no, 'ghost', () => m.close(), true), btn(yes, danger ? 'bad' : 'go', () => { m.close(); onYes(); })); b.append(f);
    } });
  }

  function settings() {
    const S = getState().settings || {};
    modals.open({ id: 'settings', title: 'Ayarlar', ic: 'gear', cls: 'mid', build(b) {
      const row = (label, node, note) => { const r = el('div', 'set', `<div class="set-l"><b>${label}</b>${note ? `<small>${note}</small>` : ''}</div>`); r.append(node); b.append(r); };
      const set = (k, v) => { actions.setSetting?.(k, v); ctx.onSetting(k, v); };
      const seg = el('div', 'seg'); seg.setAttribute('role', 'radiogroup'); seg.setAttribute('aria-label', 'Grafik kalitesi');
      const Q = [['auto', 'Otomatik'], ['low', 'Düşük'], ['medium', 'Orta'], ['high', 'Yüksek'], ['ultra', 'Ultra']];
      const qb = Q.map(([v, l]) => { const x = el('button', '', l); x.setAttribute('role', 'radio'); x.addEventListener('click', () => { ctx.click(); mark(v); set('quality', v); }); seg.append(x); return x; });
      const mark = (v) => qb.forEach((x, i) => { cls(x, 'on', Q[i][0] === v); x.setAttribute('aria-checked', Q[i][0] === v); });
      mark(S.quality || 'auto');
      row('Grafik kalitesi', seg, 'Takılma olursa bir kademe düşür');
      const slide = (k, label) => {
        const w = el('div', 'slide'), i = el('input'), o = el('output');
        i.type = 'range'; i.min = 0; i.max = 100; i.step = 5; i.value = Math.round((S[k] ?? 0.7) * 100); i.setAttribute('aria-label', label);
        const show = () => { i.style.setProperty('--p', i.value + '%'); o.textContent = +i.value ? '%' + i.value : 'Kapalı'; };
        i.addEventListener('input', () => { show(); set(k, i.value / 100); }); i.addEventListener('change', () => ctx.click());
        show(); w.append(i, o); row(label, w);
      };
      slide('music', 'Müzik'); slide('sfx', 'Ses efektleri');
      const tog = (k, label, def, note) => {
        const x = el('button', 'tog', '<i></i>'); let v = S[k] ?? def;
        x.setAttribute('role', 'switch'); x.setAttribute('aria-label', label);
        const show = () => { cls(x, 'on', v); x.setAttribute('aria-checked', v); };
        x.addEventListener('click', () => { v = !v; show(); ctx.click(); set(k, v); }); show(); row(label, x, note);
      };
      tog('shake', 'Kamera sarsıntısı', true); tog('reducedMotion', 'Azaltılmış hareket', false, 'Arayüz animasyonlarını sadeleştirir');
      if (getState().autoReady) tog('autoBuy', 'Otopilot yükseltme alsın', true, 'Otopilot açıkken paranı en uygun yükseltmeye harcar');
      const f = el('div', 'md-f left');
      f.append(btn('Kaydı taşı', 'ghost', saveCode), btn('İlerlemeyi sıfırla', 'ghost dangerish', () => confirm({ title: 'Her şey silinsin mi?', text: 'Paran, yükseltmelerin, Magma Özü ağacın, müzen ve başarımların tamamen silinir. Bunu geri alamazsın.', yes: 'Evet, sil', danger: true, onYes: () => { modals.closeAll(); actions.resetSave?.(); ctx.afterReset?.(); } })));
      b.append(f);
    } });
  }

  // ---- save code
  function saveCode() {
    modals.open({ id: 'code', title: 'Kaydı taşı', ic: 'move', cls: 'mid', build(b, m) {
      b.append(el('p', 'lead', 'Bu kod ilerlemenin tamamını taşır. Başka bir tarayıcıda ya da sitede aynı ekrana yapıştır.'));
      const area = (label, ro) => { const t = el('textarea', 'code'), l = el('label', 'code-l', label); t.id = l.htmlFor = 'code-' + (ro ? 'out' : 'in'); t.rows = 3; t.readOnly = !!ro; t.spellcheck = false; t.autocomplete = 'off'; b.append(l, t); return t; };
      const out = area('Senin kodun', true); out.value = actions.exportCode?.() ?? ''; out.addEventListener('focus', () => out.select());
      const f1 = el('div', 'md-f'); f1.append(btn('Kodu kopyala', 'go', async (x) => { let ok = true; try { await navigator.clipboard.writeText(out.value); } catch { out.focus(); out.select(); try { ok = document.execCommand('copy'); } catch { ok = false; } } txt(x.firstChild, ok ? 'Kopyalandı' : 'Kodu elle seçip kopyala'); setTimeout(() => txt(x.firstChild, 'Kodu kopyala'), 2200); })); b.append(f1);
      const inp = area('Başka yerden getirdiğin kod'), msg = el('p', 'rk-msg'); msg.setAttribute('role', 'alert'); inp.placeholder = 'LM1.';
      const f2 = el('div', 'md-f'); f2.append(btn('Kodu yükle', 'ghost', () => {
        const s = decodeSave(inp.value); if (!s) { txt(msg, 'Bu kod eksik ya da hatalı. Tamamını kopyaladığından emin ol.'); return; }
        txt(msg, ''); const st = getState();
        confirm({ title: 'Bu kayıt yüklensin mi?', text: `Koddaki kayıt: Katman ${s.layer + 1}, ${fmt(s.money)} para, ${s.runs} volkan patlatma. Buradaki kaydın (Katman ${(st.layer || 0) + 1}, ${fmt(st.money || 0)} para) silinir ve yerine bu gelir.`, yes: 'Evet, yükle', danger: true, onYes: () => {
          const title = st.phase === 'title'; modals.closeAll(); if (actions.loadCode?.(s)) { if (title) ctx.afterReset?.(); else actions.start?.(); ctx.toast('Kaydın yüklendi', 'win'); } } });
      })); b.append(msg, f2);
    } });
  }

  // ---- daily tasks
  function daily() {
    let list, foot, last = '';
    const upd = (s) => {
      const d = s.daily, key = JSON.stringify(d); if (key === last || !list) return; last = key;
      list.innerHTML = d.tasks.map((t) => `<li class="${t.done ? 'done' : ''}"><span class="a-ic">${icon(t.done ? 'check' : 'daily')}</span><div><b>${esc(t.text)}</b><div class="track"><div class="fillb" style="transform:translate3d(${(t.have / t.goal - 1) * 100}%,0,0)"></div></div></div><span class="dy-n">${t.have} / ${t.goal}</span></li>`).join('');
      txt(foot, d.all ? `Bugünlük bitti. Yarın 3 yeni görev var${d.streak > 1 ? `, serin ${d.streak} gün` : ''}.` : `Üçünü de bitir: +${d.reward} Magma Özü${d.streak > 0 ? `. Serin ${d.streak} gün` : ''}.`);
    };
    modals.open({ id: 'daily', title: 'Günün görevleri', ic: 'daily', cls: 'mid', build(b) {
      list = el('ul', 'ach dy'); foot = el('p', 'lead'); b.append(list, foot, el('p', 'note', 'Her görev para kazandırır. Üst üste 3 gün bitirirsen günlük ödül 2, 7 gün bitirirsen 3 Magma Özü olur.')); upd(getState());
    }, update: upd });
  }

  // ---- what's new
  function news() {
    newsSeen(); const lang = newsLang(), day = (d) => new Date(d + 'T12:00:00').toLocaleDateString(lang === 'en' ? 'en-GB' : 'tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
    modals.open({ id: 'news', title: 'Yenilikler', ic: 'news', cls: 'mid', build(b) {
      for (const n of NEWS) b.append(el('section', 'nw', `<h3>${esc('Sürüm ' + n.v)}<small>${esc(day(n.d))}</small></h3><ul>${n[lang].map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`));
    } });
  }

  // ---- feedback
  function feedback() {
    modals.open({ id: 'note', title: 'Görüş bildir', ic: 'chat', cls: 'mid', build(b, m) {
      const l = el('label', 'code-l', 'Neyi sevdin, ne eksik, nerede takıldın?'), t = el('textarea', 'code note-t'), n = el('span', 'nt-n'), msg = el('p', 'rk-msg'); msg.setAttribute('role', 'status');
      t.id = l.htmlFor = 'note-in'; t.rows = 5; t.maxLength = NOTE_MAX; const count = () => txt(n, `${t.value.length} / ${NOTE_MAX}`); t.addEventListener('input', count); count();
      const go = btn('Gönder', 'go', async () => {
        if (go.disabled) return; go.disabled = true; t.readOnly = true; txt(go.firstChild, 'Gönderiliyor'); txt(msg, '');
        const why = await sendNote(t.value, { v: VERSION, l: (getState().bestLayer || 0) + 1, k: newsLang(), c: ctx.touch ? 1 : 0 });
        t.readOnly = false; go.disabled = false; txt(go.firstChild, 'Gönder');
        if (!why) { m.close(); ctx.toast('Görüşün iletildi, teşekkürler!', 'win'); return; }
        txt(msg, why === 'short' ? 'Birkaç kelime yaz.' : why === 'wait' ? 'Az önce yazdın. Bir dakika sonra yeniden gönderebilirsin.' : 'Gönderilemedi. İnternetini kontrol edip tekrar dene, yazdığın burada duruyor.');
      });
      const f = el('div', 'md-f'); f.append(btn('Vazgeç', 'ghost', () => m.close()), go);
      b.append(l, t, n, msg, el('p', 'note', 'Şifreli gider, yalnızca oyunu yapan okur. Yanına oyun sürümü, ulaştığın katman, dil ve dokunmatik ekran bilgisi eklenir. Cevap gönderemeyiz, kişisel bilgi yazma.'), f);
    } });
  }

  function achievements() {
    const L = getState().achievements || [], d = L.filter((a) => a.done).length;
    modals.open({ id: 'ach', title: 'Başarımlar', ic: 'trophy', cls: 'wide', build(b) {
      b.append(el('div', 'ach-sum', `<span>${d} / ${L.length} tamamlandı</span><div class="track"><div class="fillb" style="transform:translate3d(${(L.length ? d / L.length - 1 : -1) * 100}%,0,0)"></div></div>`));
      b.append(el('ul', 'ach', [...L].sort((x, y) => !!y.done - !!x.done).map((a) => `<li class="${a.done ? 'done' : ''}"><span class="a-ic">${icon(a.done ? 'trophy' : 'lock')}</span><div><b>${esc(a.name)}</b><small>${esc(a.desc)}</small></div></li>`).join('')));
    } });
  }

  function stats() {
    let last = '', dl;
    const html = () => rows(Object.entries(getState().stats || {}));
    modals.open({ id: 'stats', title: 'İstatistikler', ic: 'stats', cls: 'mid', build(b) { dl = el('div'); b.append(dl); dl.innerHTML = last = html(); }, update() { const h = html(); if (h !== last) dl.innerHTML = last = h; } });
  }

  // ---- the road to 100 zeros
  function road() {
    let big, name, line, zn, list, key = '';
    const upd = (s) => {
      const v = s.earned || 0, z = zeros(v), k = fmt(v) + '/' + s.road; if (k === key || !big) return; key = k;
      txt(big, digits(v).replace(/[.,]/g, '$&\u200b')); // may break only after a separator
      txt(name, longName(v)); txt(zn, `${z} / 100`); bar(line, Math.min(1, z / 100));
      const next = ROAD[s.road]; if (list._r === s.road) return; list._r = s.road;
      list.innerHTML = ROAD.map((r, i) => `<li class="${i < s.road ? 'done' : r === next ? 'next' : ''}"><b>${r}</b><span>${esc(zeroName(r))}</span></li>`).join('');
    };
    modals.open({ id: 'road', title: '100 sıfıra doğru', ic: 'gem', cls: 'mid roadm', build(b) {
      b.append(el('div', 'rd-top', '<small>Toplam kazancın</small><b class="rd-name"></b><p class="rd-big"></p><div class="rd-bar"><div class="track"><div class="fillb"></div></div><span></span></div>'));
      name = b.querySelector('.rd-name'); big = b.querySelector('.rd-big'); line = b.querySelector('.rd-bar .fillb'); zn = b.querySelector('.rd-bar span');
      list = el('ul', 'rd'); b.append(el('p', 'note', 'Her basamakta bütün kazancın kalıcı olarak 2 katına çıkar. Volkanı patlatsan da sayılır.'), list); upd(getState());
    }, update: upd });
  }

  function pause() {
    if (modals.stack.some((m) => m.id === 'pause')) return;
    actions.pause?.(true);
    modals.open({ id: 'pause', title: 'Mola', ic: 'pause', cls: 'small', onGone: () => actions.pause?.(false), build(b, m) {
      const s = getState(), L = layerAt(s.layer);
      b.append(el('p', 'lead', `Volkan seni bekliyor. ${esc(L.name)} %${Math.floor((s.progress || 0) * 100)} temizlendi.`));
      const c = el('div', 'menu');
      c.append(btn('Devam et', 'go big', () => m.close(), true));
      const g = el('div', 'menu-g');
      for (const [ic, l, fn] of [['gear', 'Ayarlar', settings], ['map', 'Müze', () => open.atlas()], ...(getState().forms?.length ? [['evolve', 'Evrim', () => open.forms()]] : []), ['daily', 'Görevler', daily], ['trophy', 'Başarımlar', achievements], ['stats', 'İstatistikler', stats], ['essence', 'Magma Özü', tree], ['news', 'Yenilikler', news], ...(canWrite() ? [['chat', 'Görüş bildir', feedback]] : [])]) { const x = el('button', 'tile', `${icon(ic)}<span>${l}</span>`); x.addEventListener('click', () => { ctx.click(); fn(); }); g.append(x); }
      c.append(g); const exit = ctx.exit?.(); if (exit) c.append(btn('Oyundan çık', 'ghost', exit)); b.append(c);
    } });
  }

  function tree() {
    const nodes = {}; let ess, gain, pb;
    modals.open({ id: 'tree', title: 'Magma Özü Ağacı', ic: 'essence', cls: 'wide treem', build(b) {
      const h = el('div', 'tr-h', `<div class="tr-e">${icon('essence')}<b></b><span>Magma Özü</span></div>`); ess = h.querySelector('b');
      const p = el('div', 'tr-p'); gain = el('span', 'tr-g'); pb = btn('Volkanı patlat', 'go', () => prestige()); p.append(gain, pb); h.append(p);
      const t = el('div', 'tree-g');
      TREE.forEach((d, i) => {
        const pips = d.max > 100 ? '<span class="pips none"></span>' : d.max <= 8 ? `<span class="pips">${'<i></i>'.repeat(d.max)}</span>` : '<span class="pips bar"><u class="fillb"></u></span>';
        const n = el('button', 'node', `<span class="nd-ic">${icon(d.id)}</span><b class="nd-n">${esc(d.name)}</b><small>${esc(d.desc).replace(/[+-]%?\d+/g, '<span class="nb">$&</span>')}</small>${pips}<span class="nd-f"><span class="nd-l"></span><span class="nd-c">${icon('essence')}<b></b></span></span>`);
        n.style.setProperty('--i', i);
        n.addEventListener('click', () => { const st = getState().tree?.[d.id]; if (st?.can) { actions.buyTree?.(d.id); if (!ctx.reduced) n.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }], { duration: 220 }); } else { actions.buyTree?.(d.id); if (!ctx.reduced) n.animate?.([{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }], { duration: 180 }); } });
        nodes[d.id] = { n, d, l: n.querySelector('.nd-l'), c: n.querySelector('.nd-c b'), p: [...n.querySelectorAll('.pips i')], u: n.querySelector('.pips u') };
        t.append(n);
      });
      b.append(h, el('p', 'note', 'Bu güçler kalıcıdır, volkan patlasa da seninle kalır.'), t);
      upd(getState());
    }, update: upd });
    function upd(s) {
      txt(ess, fmt(s.essence || 0));
      txt(gain, s.canPrestige ? `Şimdi patlatırsan +${fmt(s.essenceGain || 0)}` : 'Patlatmak için Katman 3’e ulaş');
      if (pb._on !== !!s.canPrestige) { pb._on = !!s.canPrestige; pb.disabled = !s.canPrestige; }
      for (const id in nodes) {
        const o = nodes[id], st = s.tree?.[id]; if (!st) continue;
        const max = st.level >= (st.max ?? o.d.max);
        txt(o.l, max ? 'En üst' : o.d.max > 100 ? `Sv. ${st.level}` : `${st.level} / ${st.max ?? o.d.max}`); txt(o.c, max ? 'Tamam' : fmt(st.cost));
        o.p.forEach((p, i) => cls(p, 'on', i < st.level)); if (o.u) bar(o.u, st.level / o.d.max);
        cls(o.n, 'can', st.can); cls(o.n, 'max', max); cls(o.n, 'own', st.level > 0);
      }
    }
  }

  function prestige() {
    const s = getState();
    if (!s.canPrestige) return tree();
    modals.open({ id: 'prestige', title: 'Volkanı patlatalım mı?', ic: 'volcano', cls: 'mid erup', build(b, m) {
      b.append(el('div', 'bigwin', `${icon('essence')}<b>+${fmt(s.essenceGain || 0)}</b><span>Magma Özü</span>`));
      b.append(el('div', 'two', `<div class="lose"><h3>${icon('minus')}Lavda kalır</h3><p>Paran, yükseltmelerin ve bulunduğun katman</p></div><div class="keep"><h3>${icon('plus')}Seninle gelir</h3><p>Magma Özü ağacın, müzen, başarımların ve istatistiklerin</p></div>`));
      b.append(el('p', 'note', 'Ardından yeni volkanın için üç özellikten birini seçersin.'));
      const f = el('div', 'md-f'); f.append(btn('Biraz daha kazayım', 'ghost', () => m.close()), btn('Volkanı patlat!', 'go big', () => { modals.closeAll(); actions.prestige?.(); }, true)); b.append(f);
    } });
  }

  function mutators(list, cb) {
    list = (list || []).map((m) => (typeof m === 'string' ? MUTATORS.find((x) => x.id === m) : m)).filter(Boolean);
    modals.open({ id: 'mut', title: 'Yeni volkan, yeni kural', cls: 'wide mutm', closable: false, build(b, m) {
      b.append(el('p', 'lead', 'Bu tur boyunca geçerli olacak özelliği seç.'));
      const g = el('div', 'muts');
      list.forEach((d, i) => {
        const c = el('button', 'mcard mc-' + d.id, `<span class="mc-ic">${icon(d.id)}</span><b>${esc(d.name)}</b><span class="mc-g">${icon('plus')}<span>${esc(d.good)}</span></span><span class="mc-b">${icon('minus')}<span>${esc(d.bad)}</span></span><span class="mc-go">Bunu seç</span>`);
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
    if (has(info.reward)) r.push(['Temizlik ödülü', '+' + v(info.rewardText ?? info.reward)]);
    if (has(info.earned)) r.push(['Bu turdaki kazanç', v(info.earned)]);
    if (has(info.time)) r.push(['Süre', typeof info.time === 'number' ? clock(info.time) : info.time]);
    if (has(info.relic)) r.push(['Hazine', info.relic]);
    if (has(info.best)) r.push(['En hızlı bitirişin', typeof info.best === 'number' ? clock(info.best) : info.best]);
    if (has(info.perfects)) r.push(['Kusursuz kepçe', v(info.perfects)]);
    if (has(info.bestCombo)) r.push(['En yüksek kombo', 'x' + info.bestCombo]);
    if (info.canPrestige && has(info.essenceGain)) r.push(['Şimdi patlatırsan', `+${v(info.essenceGain)} Magma Özü`]);
    return r;
  }

  // Game portals do not allow outgoing links, so their builds (window.PORTAL) get no share button.
  function share(text) {
    if (window.PORTAL) return null;
    const url = 'https://mert-keskin3444444.github.io/lavmadencisi/';
    return btn('Skorunu paylaş', 'ghost', async (b) => {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
      let ok = true; try { await navigator.clipboard.writeText(`${text} ${url}`); } catch { ok = false; }
      txt(b.firstChild, ok ? 'Kopyalandı' : 'Kopyalanamadı'); setTimeout(() => txt(b.firstChild, 'Skorunu paylaş'), 2200);
    });
  }

  // ---------- the festive windows: an emblem in a turning light, the prize counting up, the rest as small tiles
  const crown = (ic, side) => el('div', 'fs-c', `<div class="burst"></div><span class="fs-l">${icon(side)}</span><span class="fs-m">${icon(ic)}</span><span class="fs-l r">${icon(side)}</span>`);
  function prize(amount, shown, label, ic = 'gem') {
    const e = el('div', 'fs-p', `${label ? `<small>${label}</small>` : ''}<div>${icon(ic)}<b></b></div>`), b = e.querySelector('b'), text = '+' + (shown ?? fmt(amount)); txt(b, text);
    if (ctx.reduced || typeof amount !== 'number' || !(amount > 0)) return e;
    const t0 = performance.now() + 260, tick = (now) => { const k = Math.min(1, Math.max(0, (now - t0) / 800)), q = 1 - (1 - k) ** 3; txt(b, k < 1 ? '+' + fmt(amount * q) : text); if (k < 1 && (b.isConnected || now < t0)) requestAnimationFrame(tick); else b.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.22)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' }); };
    requestAnimationFrame(tick); return e;
  }
  const tiles = (list) => { const e = el('dl', 'fs-t', list.map(([a, b]) => `<div class="${String(b).length > 16 ? 'w' : ''}"><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')); if (!ctx.reduced) [...e.children].forEach((x, i) => x.animate?.([{ transform: 'translateY(40%) scale(.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, delay: 220 + i * 70, fill: 'backwards', easing: 'cubic-bezier(.2,1.3,.4,1)' })); return e; };
  const party = () => { if (modals.stack.length) setTimeout(() => ctx.juice?.confetti(), 120); };
  // where the way leads: number, name and colour of the next layer
  const road2 = (i) => { const N = layerAt(i), e = el('div', 'fs-n', `<i>${i + 1}</i><div><b>${esc(N.name)}</b><p></p></div>`); e.style.setProperty('--a', N.colors[0]); e.style.setProperty('--b', N.colors[1]); return e; };

  function layerDone(info, cb, stay) {
    info = info || {};
    const s = getState(), i = info.layer ?? s.layer ?? 0, L = layerAt(i), N = layerAt(i + 1);
    let nb, warn, go;
    const needOf = (st) => (N && (st.upgrades?.armor?.level ?? 0) < N.armor ? N.armor : 0);
    const upd = (st) => {
      const need = needOf(st);
      txt(warn, need ? `${N.name} çok daha sıcak: Isı Zırhı Sv. ${need} olmadan inemeyiz. Zırhın şu an Sv. ${st.upgrades?.armor?.level ?? 0}.` : N ? `Sırada ${N.name} var, ${N.depth} metre derinlikte.` : '');
      cls(warn, 'hotw', need); nb.style.display = need ? 'none' : ''; txt(go, need ? 'Kazmaya devam et' : 'Önce güçleneyim');
      cls(go.parentNode, 'go', need); cls(go.parentNode, 'big', need); cls(go.parentNode, 'ghost', !need);
    };
    const next = () => (cb ? cb() : actions.nextLayer?.());
    modals.open({ id: 'done', title: `${L.name} temizlendi!`, cls: 'mid win fest', onClose: () => (stay || next)(), build(b, m) {
      b.append(crown('trophy', 'gem'));
      if (info.reward) b.append(prize(info.reward, info.rewardText, 'Temizlik ödülü'));
      const r = infoRows({ ...info, reward: 0 }); if (r.length) b.append(tiles(r));
      const way = road2(i + 1); warn = way.querySelector('p'); b.append(way);
      const f = el('div', 'md-f'), g = btn('', '', () => m.close()); go = g.firstChild;
      nb = btn('Aşağı in', 'go big', () => { m.close(true); next(); }, true);
      const sh = share(info.time ? `Lav Madencisi: ${L.name} temizlendi, süre ${typeof info.time === 'number' ? clock(info.time) : info.time}. Sen geçebilir misin?` : `Lav Madencisi: ${L.name} temizlendi. Sen yapabilir misin?`);
      f.append(nb, g, ...(sh ? [sh] : [])); b.append(f);
      upd(s);
    }, update: upd });
    party();
  }

  function offline(amount, cb, seconds) {
    const a = typeof amount === 'object' && amount ? amount : { amount, seconds };
    modals.open({ id: 'offline', title: 'Robotlar boş durmadı', cls: 'small win fest', onClose: () => cb?.(), build(b, m) {
      b.append(crown('robots', 'gem'));
      b.append(el('p', 'lead', a.seconds || a.time ? `Sen yokken ${clock(a.seconds ?? a.time)} boyunca kazdılar.` : 'Sen yokken kazmaya devam ettiler.'));
      b.append(prize(a.amount, typeof a.amount === 'number' ? null : a.amount));
      const f = el('div', 'md-f'); f.append(btn('Topla', 'go big', () => m.close(), true)); b.append(f);
    } });
  }

  // the Heart is the finish line for the speed ranking, and the door to the endless part
  function win(info, cb, stay) {
    info = info || {}; const i = info.layer ?? getState().layer ?? 4, N = layerAt(i + 1); let lead, nb;
    const needOf = (st) => ((st.upgrades?.armor?.level ?? 0) < N.armor ? N.armor : 0);
    const upd = (st) => { const need = needOf(st); txt(lead, `Beş katmanı da temizledin, helal olsun! Ama maden burada bitmiyor: aşağıda ${N.name} ve sonsuz derinlik var.${need ? ` İnmek için Isı Zırhı Sv. ${need} gerekli.` : ''}`); nb.style.display = need ? 'none' : ''; };
    modals.open({ id: 'win', title: 'Volkanın Kalbi artık senin!', cls: 'mid win fest heart', onClose: () => (stay || cb)?.(), build(b, m) {
      b.append(crown('volcano', 'essence'));
      if (info.reward) b.append(prize(info.reward, info.rewardText, 'Temizlik ödülü'));
      const r = infoRows({ ...info, reward: 0 }); if (r.length) b.append(tiles(r));
      lead = el('p', 'lead'); b.append(lead);
      const f = el('div', 'md-f'), pr = info.canPrestige ?? getState().canPrestige, need = needOf(getState());
      nb = btn('Aşağı in', 'go big', () => { m.close(true); cb?.(); }, !need); f.append(nb);
      f.append(btn('Kazmaya devam et', need ? 'go big' : 'ghost', () => m.close(), !!need));
      if (pr) f.append(btn('Volkanı patlat', 'ghost', () => { m.close(); prestige(); }));
      const sh = share(info.time ? `Lav Madencisi: Volkanın Kalbi benim! Bitirme sürem ${typeof info.time === 'number' ? clock(info.time) : info.time}. Sen geçebilir misin?` : 'Lav Madencisi: Volkanın Kalbi benim! Sen yapabilir misin?'); if (sh) f.append(sh);
      b.append(f); upd(getState());
    }, update: upd });
    party();
  }

  return { road, settings, daily, news, feedback, achievements, stats, pause, tree, prestige, mutators, layerDone, offline, win, confirm };
}
