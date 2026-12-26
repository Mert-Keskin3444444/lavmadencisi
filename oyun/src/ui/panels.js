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

export function createPanels(ctx, modals) {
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
      const f = el('div', 'md-f left');
      f.append(btn('İlerlemeyi sıfırla', 'ghost dangerish', () => confirm({ title: 'Her şey silinsin mi?', text: 'Paran, yükseltmelerin, Magma Özü ağacın ve başarımların tamamen silinir. Bunu geri alamazsın.', yes: 'Evet, sil', danger: true, onYes: () => { modals.closeAll(); actions.resetSave?.(); ctx.afterReset?.(); } })));
      b.append(f);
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

  function pause() {
    if (modals.stack.some((m) => m.id === 'pause')) return;
    actions.pause?.(true);
    modals.open({ id: 'pause', title: 'Mola', ic: 'pause', cls: 'small', onGone: () => actions.pause?.(false), build(b, m) {
      const s = getState(), L = LAYERS[s.layer] || LAYERS[0];
      b.append(el('p', 'lead', `Volkan seni bekliyor. ${esc(L.name)} %${Math.floor((s.progress || 0) * 100)} temizlendi.`));
      const c = el('div', 'menu');
      c.append(btn('Devam et', 'go big', () => m.close(), true));
      const g = el('div', 'menu-g');
      for (const [ic, l, fn] of [['gear', 'Ayarlar', settings], ['trophy', 'Başarımlar', achievements], ['stats', 'İstatistikler', stats], ['essence', 'Magma Özü', tree]]) { const x = el('button', 'tile', `${icon(ic)}<span>${l}</span>`); x.addEventListener('click', () => { ctx.click(); fn(); }); g.append(x); }
      c.append(g); b.append(c);
    } });
  }

  function tree() {
    const nodes = {}; let ess, gain, pb;
    modals.open({ id: 'tree', title: 'Magma Özü Ağacı', ic: 'essence', cls: 'wide treem', build(b) {
      const h = el('div', 'tr-h', `<div class="tr-e">${icon('essence')}<b></b><span>Magma Özü</span></div>`); ess = h.querySelector('b');
      const p = el('div', 'tr-p'); gain = el('span', 'tr-g'); pb = btn('Volkanı patlat', 'go', () => prestige()); p.append(gain, pb); h.append(p);
      const t = el('div', 'tree-g');
      TREE.forEach((d, i) => {
        const pips = d.max <= 8 ? `<span class="pips">${'<i></i>'.repeat(d.max)}</span>` : '<span class="pips bar"><u class="fillb"></u></span>';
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
        txt(o.l, max ? 'En üst' : `${st.level} / ${st.max ?? o.d.max}`); txt(o.c, max ? 'Tamam' : fmt(st.cost));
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
      b.append(el('div', 'two', `<div class="lose"><h3>${icon('minus')}Lavda kalır</h3><p>Paran, yükseltmelerin ve bulunduğun katman</p></div><div class="keep"><h3>${icon('plus')}Seninle gelir</h3><p>Magma Özü ağacın, başarımların ve istatistiklerin</p></div>`));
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

  function layerDone(info, cb, stay) {
    info = info || {};
    const s = getState(), i = info.layer ?? s.layer ?? 0, L = LAYERS[i] || LAYERS[0], N = LAYERS[i + 1];
    let nb, warn, go;
    const needOf = (st) => (N && (st.upgrades?.armor?.level ?? 0) < N.armor ? N.armor : 0);
    const upd = (st) => {
      const need = needOf(st);
      txt(warn, need ? `${N.name} çok daha sıcak: Isı Zırhı Sv. ${need} olmadan inemeyiz. Zırhın şu an Sv. ${st.upgrades?.armor?.level ?? 0}.` : N ? `Sırada ${N.name} var, ${N.depth} metre derinlikte.` : '');
      cls(warn, 'hotw', need); nb.style.display = need ? 'none' : ''; txt(go, need ? 'Kazmaya devam et' : 'Önce güçleneyim');
      cls(go.parentNode, 'go', need); cls(go.parentNode, 'ghost', !need);
    };
    const next = () => (cb ? cb() : actions.nextLayer?.());
    modals.open({ id: 'done', title: `${L.name} temizlendi!`, ic: 'trophy', cls: 'mid win', onClose: () => (stay || next)(), build(b, m) {
      b.append(el('div', 'gems', `<div class="burst"></div>${icon('gem')}${icon('trophy')}${icon('gem')}`));
      const r = infoRows(info); if (r.length) b.append(el('div', '', rows(r)));
      warn = el('p', 'lead'); b.append(warn);
      const f = el('div', 'md-f'), g = btn('', '', () => m.close()); go = g.firstChild;
      nb = btn('Aşağı in', 'go big', () => { m.close(true); next(); }, true);
      const sh = share(info.time ? `Lav Madencisi: ${L.name} temizlendi, süre ${typeof info.time === 'number' ? clock(info.time) : info.time}. Sen geçebilir misin?` : `Lav Madencisi: ${L.name} temizlendi. Sen yapabilir misin?`);
      f.append(g, ...(sh ? [sh] : []), nb); b.append(f);
      upd(s);
    }, update: upd });
  }

  function offline(amount, cb, seconds) {
    const a = typeof amount === 'object' && amount ? amount : { amount, seconds };
    modals.open({ id: 'offline', title: 'Robotlar boş durmadı', ic: 'robots', cls: 'small win', onClose: () => cb?.(), build(b, m) {
      b.append(el('p', 'lead', a.seconds || a.time ? `Sen yokken ${clock(a.seconds ?? a.time)} boyunca kazdılar.` : 'Sen yokken kazmaya devam ettiler.'));
      b.append(el('div', 'bigwin', `${icon('gem')}<b>+${typeof a.amount === 'number' ? fmt(a.amount) : esc(a.amount)}</b>`));
      const f = el('div', 'md-f'); f.append(btn('Topla', 'go big', () => m.close(), true)); b.append(f);
    } });
  }

  function win(info, cb) {
    info = info || {};
    modals.open({ id: 'win', title: 'Volkanın Kalbi artık senin!', ic: 'trophy', cls: 'mid win', onClose: () => cb?.(), build(b, m) {
      b.append(el('div', 'gems huge', `<div class="burst"></div>${icon('essence')}${icon('volcano')}${icon('essence')}`));
      b.append(el('p', 'lead', 'Beş katmanı da temizledin, helal olsun. Volkanı patlatıp Magma Özü ile çok daha güçlü başlayabilirsin.'));
      const r = infoRows(info); if (r.length) b.append(el('div', '', rows(r)));
      const f = el('div', 'md-f'); const pr = info.canPrestige ?? getState().canPrestige;
      f.append(btn('Kazmaya devam et', pr ? 'ghost' : 'go big', () => m.close(), !pr));
      const sh = share(info.time ? `Lav Madencisi: Volkanın Kalbi benim! Bitirme sürem ${typeof info.time === 'number' ? clock(info.time) : info.time}. Sen geçebilir misin?` : 'Lav Madencisi: Volkanın Kalbi benim! Sen yapabilir misin?'); if (sh) f.append(sh);
      if (pr) f.append(btn('Volkanı patlat', 'go big', () => { m.close(); prestige(); }, true));
      b.append(f);
    } });
  }

  return { settings, achievements, stats, pause, tree, prestige, mutators, layerDone, offline, win, confirm };
}
