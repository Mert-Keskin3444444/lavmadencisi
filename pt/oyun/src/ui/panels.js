import { ruleArt } from './ruleart.js';
import { layerAt } from '../config.js';
import { el, txt, cls, bar, esc } from './dom.js';
import { icon } from './icons.js';
import { openTree } from './tree.js';
import { fmt, clock } from './format.js';
import { decodeSave } from '../save.js';
import { ROAD, coin, essence, count, digitsLg, fmtLg, lg, longNameLg, roadNeed, zeroName, zerosLg } from '../numbers.js';
import { NEWS, newsLang, newsSeen, VERSION } from '../news.js';
import { canWrite, sendNote, NOTE_MAX } from '../gorus.js';
import { openAchievements, openDaily } from './goals.js';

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
    if (closable) { const x = el('button', 'ibtn md-x', icon('close')); x.setAttribute('aria-label', 'Fechar'); x.addEventListener('click', () => { ctx.click(); close(m); }); head.append(x); }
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

  function confirm({ title, text, yes, no = 'Cancelar', danger, onYes }) {
    modals.open({ id: 'confirm', title, cls: 'small', ic: danger ? 'flame' : null, build(b, m) {
      b.append(el('p', 'lead', text));
      const f = el('div', 'md-f'); f.append(btn(no, 'ghost', () => m.close(), true), btn(yes, danger ? 'bad' : 'go', () => { m.close(); onYes(); })); b.append(f);
    } });
  }

  function settings() {
    const S = getState().settings || {};
    modals.open({ id: 'settings', title: 'Ajustes', ic: 'gear', cls: 'mid', build(b) {
      const row = (label, node, note) => { const r = el('div', 'set', `<div class="set-l"><b>${label}</b>${note ? `<small>${note}</small>` : ''}</div>`); r.append(node); b.append(r); };
      const set = (k, v) => { actions.setSetting?.(k, v); ctx.onSetting(k, v); };
      const seg = el('div', 'seg'); seg.setAttribute('role', 'radiogroup'); seg.setAttribute('aria-label', 'Qualidade gráfica');
      const Q = [['auto', 'Auto'], ['low', 'Baixa'], ['medium', 'Média'], ['high', 'Alta'], ['ultra', 'Ultra']];
      const qb = Q.map(([v, l]) => { const x = el('button', '', l); x.setAttribute('role', 'radio'); x.addEventListener('click', () => { ctx.click(); mark(v); set('quality', v); }); seg.append(x); return x; });
      const mark = (v) => qb.forEach((x, i) => { cls(x, 'on', Q[i][0] === v); x.setAttribute('aria-checked', Q[i][0] === v); });
      mark(S.quality || 'auto');
      row('Qualidade gráfica', seg, 'Se o jogo travar, baixe um nível');
      const slide = (k, label) => {
        const w = el('div', 'slide'), i = el('input'), o = el('output');
        i.type = 'range'; i.min = 0; i.max = 100; i.step = 5; i.value = Math.round((S[k] ?? 0.7) * 100); i.setAttribute('aria-label', label);
        const show = () => { i.style.setProperty('--p', i.value + '%'); o.textContent = +i.value ? i.value + '%' : 'Desligado'; };
        i.addEventListener('input', () => { show(); set(k, i.value / 100); }); i.addEventListener('change', () => ctx.click());
        show(); w.append(i, o); row(label, w);
      };
      slide('music', 'Música'); slide('sfx', 'Efeitos sonoros');
      const tog = (k, label, def, note) => {
        const x = el('button', 'tog', '<i></i>'); let v = S[k] ?? def;
        x.setAttribute('role', 'switch'); x.setAttribute('aria-label', label);
        const show = () => { cls(x, 'on', v); x.setAttribute('aria-checked', v); };
        x.addEventListener('click', () => { v = !v; show(); ctx.click(); set(k, v); }); show(); row(label, x, note);
      };
      tog('shake', 'Tremor da câmera', true); tog('reducedMotion', 'Reduzir movimento', false, 'Deixa as animações mais calmas');
      if (getState().autoReady) tog('autoBuy', 'Automático compra melhorias', true, 'Gasta seu dinheiro na melhor opção enquanto o piloto automático está ligado');
      const f = el('div', 'md-f left');
      f.append(btn('Levar seu progresso', 'ghost', saveCode), btn('Apagar progresso', 'ghost dangerish', () => confirm({ title: 'Apagar tudo?', text: 'Seu dinheiro, melhorias, árvore de Essência de Magma, museu e conquistas serão apagados. Não dá para desfazer.', yes: 'Sim, apagar', danger: true, onYes: () => { modals.closeAll(); actions.resetSave?.(); ctx.afterReset?.(); } })));
      b.append(f);
    } });
  }

  // ---- save code
  function saveCode() {
    modals.open({ id: 'code', title: 'Levar seu progresso', ic: 'move', cls: 'mid', build(b, m) {
      b.append(el('p', 'lead', 'Todo o seu progresso está neste código. Abra esta tela em outro navegador ou site e cole o código lá.'));
      const area = (label, ro) => { const t = el('textarea', 'code'), l = el('label', 'code-l', label); t.id = l.htmlFor = 'code-' + (ro ? 'out' : 'in'); t.rows = 3; t.readOnly = !!ro; t.spellcheck = false; t.autocomplete = 'off'; b.append(l, t); return t; };
      const out = area('Seu código', true); out.value = actions.exportCode?.() ?? ''; out.addEventListener('focus', () => out.select());
      const f1 = el('div', 'md-f'); f1.append(btn('Copiar código', 'go', async (x) => { let ok = true; try { await navigator.clipboard.writeText(out.value); } catch { out.focus(); out.select(); try { ok = document.execCommand('copy'); } catch { ok = false; } } txt(x.firstChild, ok ? 'Copiado' : 'Selecione e copie à mão'); setTimeout(() => txt(x.firstChild, 'Copiar código'), 2200); })); b.append(f1);
      const inp = area('Código copiado de outro lugar'), msg = el('p', 'rk-msg'); msg.setAttribute('role', 'alert'); inp.placeholder = 'LM1.';
      const f2 = el('div', 'md-f'); f2.append(btn('Carregar código', 'ghost', () => {
        const s = decodeSave(inp.value); if (!s) { txt(msg, 'Este código está incompleto ou com defeito. Confira se copiou tudo.'); return; }
        txt(msg, ''); const st = getState();
        const theirs = fmtLg(s.big?.u ? lg(s.big.m) + s.big.u : lg(s.money));
        confirm({ title: 'Carregar este progresso?', text: `No código: Camada ${s.layer + 1}, ${theirs} de dinheiro, ${s.runs} vulcões explodidos. Ele substitui o progresso daqui (Camada ${(st.layer || 0) + 1}, ${coin(st.money || 0)} de dinheiro), que será apagado.`, yes: 'Sim, carregar', danger: true, onYes: () => {
          const title = st.phase === 'title'; modals.closeAll(); if (actions.loadCode?.(s)) { if (title) ctx.afterReset?.(); else actions.start?.(); ctx.toast('Progresso carregado', 'win'); } } });
      })); b.append(msg, f2);
    } });
  }

  const daily = () => openDaily(ctx, modals), achievements = () => openAchievements(ctx, modals);

  // ---- what's new
  function news() {
    newsSeen(); const lang = newsLang(), day = (d) => new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
    modals.open({ id: 'news', title: 'Novidades', ic: 'news', cls: 'mid', build(b) {
      for (const n of NEWS) b.append(el('section', 'nw', `<h3>${esc('Versão ' + n.v)}<small>${esc(day(n.d))}</small></h3><ul>${n[lang].map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`));
    } });
  }

  // ---- feedback
  function feedback() {
    modals.open({ id: 'note', title: 'Enviar opinião', ic: 'chat', cls: 'mid', build(b, m) {
      const l = el('label', 'code-l', 'Do que você gostou, o que falta, onde você travou?'), t = el('textarea', 'code note-t'), n = el('span', 'nt-n'), msg = el('p', 'rk-msg'); msg.setAttribute('role', 'status');
      t.id = l.htmlFor = 'note-in'; t.rows = 5; t.maxLength = NOTE_MAX; const count = () => txt(n, `${t.value.length} / ${NOTE_MAX}`); t.addEventListener('input', count); count();
      const go = btn('Enviar', 'go', async () => {
        if (go.disabled) return; go.disabled = true; t.readOnly = true; txt(go.firstChild, 'Enviando'); txt(msg, '');
        const why = await sendNote(t.value, { v: VERSION, l: (getState().bestLayer || 0) + 1, k: newsLang(), c: ctx.touch ? 1 : 0 });
        t.readOnly = false; go.disabled = false; txt(go.firstChild, 'Enviar');
        if (!why) { m.close(); ctx.toast('Sua opinião foi enviada, obrigado!', 'win'); return; }
        txt(msg, why === 'short' ? 'Escreva algumas palavras.' : why === 'wait' ? 'Você acabou de escrever. Dá para enviar de novo em um minuto.' : 'Não foi possível enviar. Confira sua conexão e tente de novo, seu texto continua aqui.');
      });
      const f = el('div', 'md-f'); f.append(btn('Cancelar', 'ghost', () => m.close()), go);
      b.append(l, t, n, msg, el('p', 'note', 'A mensagem vai criptografada e só quem fez o jogo pode ler. Vão junto a versão do jogo, sua camada mais funda, o idioma e se a tela é de toque. Não temos como responder, então não escreva dados pessoais.'), f);
    } });
  }

  function stats() {
    let last = '', dl;
    const html = () => rows(Object.entries(getState().stats || {}));
    modals.open({ id: 'stats', title: 'Estatísticas', ic: 'stats', cls: 'mid', build(b) { dl = el('div'); b.append(dl); dl.innerHTML = last = html(); }, update() { const h = html(); if (h !== last) dl.innerHTML = last = h; } });
  }

  // ---- the road of zeros: to 100 first, then on for ever
  function road() {
    let big, name, line, zn, list, key = '';
    const upd = (s) => {
      const v = s.lgEarned || 0, z = zerosLg(v), at = s.road || 0, k = longNameLg(v) + '/' + at; if (k === key || !big) return; key = k;
      const d = digitsLg(v); txt(big, d.text.replace(/[.,]/g, '$&\u200b') + (d.more ? ` … ${count(d.more)} algarismos a mais` : '')); // may break only after a separator
      const last = z < 100 ? 0 : roadNeed(at - 1), next = z < 100 ? 100 : roadNeed(at);
      txt(name, longNameLg(v)); txt(zn, `${count(z)} / ${count(next)}`); bar(line, Math.min(1, (z < 100 ? z : v - last) / (next - last)));
      if (list._r === at) return; list._r = at;
      const from = at < ROAD.length ? 0 : at - 4, n = at < ROAD.length ? ROAD.length : 16; // the whole way to 100 zeros, later the steps around you
      list.innerHTML = Array.from({ length: n }, (_, j) => { const i = from + j, r = roadNeed(i); return `<li class="${i < at ? 'done' : i === at ? 'next' : ''}"><b>${count(r)}</b><span>${r > 303 ? fmtLg(r) : esc(zeroName(r)).replace(/(?=ginti)|(?<!l)(?=l+[iy]on)/g, '&shy;')}</span></li>`; }).join('') + `<li class="end"><b>∞</b><span>Sem fim</span></li>`;
    };
    modals.open({ id: 'road', title: (getState().lgEarned || 0) < 100 ? 'Rumo aos 100 zeros' : 'O caminho sem fim', ic: 'gem', cls: 'mid roadm', build(b) {
      b.append(el('div', 'rd-top', '<small>Seu total ganho</small><b class="rd-name"></b><p class="rd-big"></p><div class="rd-bar"><div class="track"><div class="fillb"></div></div><span></span></div>'));
      name = b.querySelector('.rd-name'); big = b.querySelector('.rd-big'); line = b.querySelector('.rd-bar .fillb'); zn = b.querySelector('.rd-bar span');
      list = el('ul', 'rd'); b.append(el('p', 'note', 'Cada etapa dobra todos os seus ganhos para sempre, mesmo depois de explodir o vulcão.'), list); upd(getState());
    }, update: upd });
  }

  function pause() {
    if (modals.stack.some((m) => m.id === 'pause')) return;
    actions.pause?.(true);
    modals.open({ id: 'pause', title: 'Pausa', ic: 'pause', cls: 'small', onGone: () => actions.pause?.(false), build(b, m) {
      const s = getState(), L = layerAt(s.layer);
      b.append(el('p', 'lead', `O vulcão espera por você. ${esc(L.name)}: ${Math.floor((s.progress || 0) * 100)}% limpo.`));
      const un = ctx.universe?.(s.nova); if (un) b.append(un);
      const c = el('div', 'menu');
      c.append(btn('Continuar', 'go big', () => m.close(), true));
      const g = el('div', 'menu-g');
      for (const [ic, l, fn] of [['gear', 'Ajustes', settings], ['map', 'Museu', () => open.atlas()], ...(getState().forms?.length ? [['evolve', 'Evolução', () => open.forms()]] : []), ['arcane', 'Habilidades', () => open.mastery()], ['daily', 'Missões', daily], ['trophy', 'Conquistas', achievements], ['stats', 'Estatísticas', stats], ['essence', 'Essência de Magma', tree], ...(getState().nova && (getState().nova.n || getState().bestLayer >= 24) ? [['nova', 'Supernova', () => open.nova()]] : []), ['news', 'Novidades', news], ...(canWrite() ? [['chat', 'Enviar opinião', feedback]] : [])]) { const x = el('button', 'tile', `${icon(ic)}<span>${l}</span>`); x.addEventListener('click', () => { ctx.click(); fn(); }); g.append(x); }
      c.append(g); const exit = ctx.exit?.(); if (exit) c.append(btn('Sair do jogo', 'ghost', exit)); b.append(c);
    } });
  }

  function tree() { openTree(ctx, modals, prestige); }

  function prestige() {
    const s = getState();
    if (!s.canPrestige) return tree();
    modals.open({ id: 'prestige', title: 'Explodir o vulcão?', ic: 'volcano', cls: 'mid erup', build(b, m) {
      b.append(el('div', 'bigwin', `${icon('essence')}<b>+${essence(s.essenceGain || 0)}</b><span>Essência de Magma</span>`));
      b.append(el('div', 'two', `<div class="lose"><h3>${icon('minus')}Fica na lava</h3><p>Seu dinheiro, suas melhorias e a camada atual</p></div><div class="keep"><h3>${icon('plus')}Vai com você</h3><p>Sua árvore de Essência de Magma, museu, conquistas e estatísticas</p></div>`));
      b.append(el('p', 'note', 'Depois você escolhe uma de três regras para o novo vulcão.'));
      const f = el('div', 'md-f'); f.append(btn('Cavar mais um pouco', 'ghost', () => m.close()), btn('Explodir o vulcão!', 'go big', () => { modals.closeAll(); actions.prestige?.(); }, true)); b.append(f);
    } });
  }

  function mutators(list, cb) {
    list = (list || []).filter(Boolean);
    modals.open({ id: 'mut', title: 'Novo vulcão, nova regra', cls: 'wide mutm', closable: false, build(b, m) {
      b.append(el('p', 'lead', 'Escolha uma. Ela vale durante todo este vulcão.'));
      const g = el('div', 'muts');
      list.forEach((d, i) => {
        // the six old rules look as ever until they have grown; all others have a picture of their own from the start (ruleart.js)
        const rank = d.rank | 0, art = rank || String(d.id).includes('_'), c = el('button', 'mcard mc-' + d.id + (art ? ' rk' : ''), `${art ? '<canvas class="mc-cv" aria-hidden="true"></canvas>' : ''}${rank ? `<span class="mc-rk">${icon('star')}${rank}</span>` : ''}${d.isNew ? '<span class="mc-new">NOVO</span>' : ''}<span class="mc-ic">${icon(d.ic || d.id)}</span><b>${esc(d.name)}</b><span class="mc-g">${icon('plus')}<span>${esc(d.good)}</span></span><span class="mc-b">${icon('minus')}<span>${esc(d.bad)}</span></span><span class="mc-go">Escolher</span>`);
        if (art) { const o = ruleArt(c.querySelector('.mc-cv'), d.id, rank, ctx.reduced); c.style.setProperty('--c1', o.c1, 'important'); c.style.setProperty('--c2', o.c2, 'important'); }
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
    if (has(info.reward)) r.push(['Bônus de limpeza', '+' + v(info.rewardText ?? info.reward)]);
    if (has(info.earned)) r.push(['Ganhos nesta rodada', v(info.earned)]);
    if (has(info.time)) r.push(['Tempo', typeof info.time === 'number' ? clock(info.time) : info.time]);
    if (has(info.relic)) r.push(['Relíquia', info.relic]);
    if (has(info.best)) r.push(['Seu final mais rápido', typeof info.best === 'number' ? clock(info.best) : info.best]);
    if (has(info.perfects)) r.push(['Cargas perfeitas', v(info.perfects)]);
    if (has(info.bestCombo)) r.push(['Maior combo', 'x' + info.bestCombo]);
    if (info.canPrestige && has(info.essenceGain)) r.push(['Se explodir agora', `+${essence(info.essenceGain)} Essência de Magma`]);
    return r;
  }

  // Game portals do not allow outgoing links, so their builds (window.PORTAL) get no share button.
  function share(text) {
    if (window.PORTAL) return null;
    const url = 'https://lavaminer.com.tr/pt/';
    return btn('Compartilhar resultado', 'ghost', async (b) => {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
      let ok = true; try { await navigator.clipboard.writeText(`${text} ${url}`); } catch { ok = false; }
      txt(b.firstChild, ok ? 'Copiado' : 'Não deu para copiar'); setTimeout(() => txt(b.firstChild, 'Compartilhar resultado'), 2200);
    });
  }

  // ---------- the festive windows: an emblem in a turning light, the prize counting up, the rest as small tiles
  const crown = (ic, side) => el('div', 'fs-c', `<div class="burst"></div><span class="fs-l">${icon(side)}</span><span class="fs-m">${icon(ic)}</span><span class="fs-l r">${icon(side)}</span>`);
  function prize(amount, shown, label, ic = 'gem') {
    const e = el('div', 'fs-p', `${label ? `<small>${label}</small>` : ''}<div>${icon(ic)}<b></b></div>`), b = e.querySelector('b'), text = '+' + (shown ?? coin(amount)); txt(b, text);
    if (ctx.reduced || typeof amount !== 'number' || !(amount > 0)) return e;
    const t0 = performance.now() + 260, tick = (now) => { const k = Math.min(1, Math.max(0, (now - t0) / 800)), q = 1 - (1 - k) ** 3; txt(b, k < 1 ? '+' + coin(amount * q) : text); if (k < 1 && (b.isConnected || now < t0)) requestAnimationFrame(tick); else b.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.22)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' }); };
    requestAnimationFrame(tick); return e;
  }
  const tiles = (list) => { const e = el('dl', 'fs-t', list.map(([a, b]) => `<div class="${String(b).length > 16 ? 'w' : ''}"><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')); if (!ctx.reduced) [...e.children].forEach((x, i) => x.animate?.([{ transform: 'translateY(40%) scale(.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, delay: 220 + i * 70, fill: 'backwards', easing: 'cubic-bezier(.2,1.3,.4,1)' })); return e; };
  const party = () => { if (modals.stack.length) setTimeout(() => ctx.juice?.confetti(), 120); };
  // where the way leads: number, name and colour of the next layer
  const road2 = (i) => { const N = layerAt(i), e = el('div', 'fs-n', `<i>${i + 1}</i><div><b>${esc(N.name)}</b><p></p></div>`); e.style.setProperty('--a', N.colors[0]); e.style.setProperty('--b', N.colors[1]); return e; };

  function layerDone(info, cb, stay) {
    info = info || {};
    const s = getState(), i = info.layer ?? s.layer ?? 0, L = layerAt(i), N = layerAt(i + (s.drop || 1));
    let nb, warn, go;
    const needOf = (st) => (N && !(st.layer < st.bestLayer) && (st.upgrades?.armor?.level ?? 0) < N.armor ? N.armor : 0);
    const upd = (st) => {
      const need = needOf(st);
      txt(warn, need ? `${N.name} é muito mais quente: sem Armadura Térmica Nv. ${need} não dá para descer. A sua é Nv. ${st.upgrades?.armor?.level ?? 0}.` : N ? `A seguir: ${N.name}, a ${N.depth} metros de profundidade.` : '');
      cls(warn, 'hotw', need); nb.style.display = need ? 'none' : ''; txt(go, need ? 'Continuar cavando' : 'Melhorar antes');
      cls(go.parentNode, 'go', need); cls(go.parentNode, 'big', need); cls(go.parentNode, 'ghost', !need);
    };
    const next = () => (cb ? cb() : actions.nextLayer?.());
    modals.open({ id: 'done', title: `Camada limpa: ${L.name}!`, cls: 'mid win fest', onClose: () => (stay || next)(), build(b, m) {
      b.append(crown('trophy', 'gem'));
      if (info.reward) b.append(prize(info.reward, info.rewardText, 'Bônus de limpeza'));
      const r = infoRows({ ...info, reward: 0 }); if (r.length) b.append(tiles(r));
      const way = road2(i + 1); warn = way.querySelector('p'); b.append(way);
      const f = el('div', 'md-f'), g = btn('', '', () => m.close()); go = g.firstChild;
      nb = btn('Descer', 'go big', () => { m.close(true); next(); }, true);
      const sh = share(info.time ? `Lava Miner: limpei ${L.name} em ${typeof info.time === 'number' ? clock(info.time) : info.time}. Consegue me superar?` : `Lava Miner: limpei ${L.name}. E você, consegue?`);
      f.append(nb, g, ...(sh ? [sh] : [])); b.append(f);
      upd(s);
    }, update: upd });
    party();
  }

  function offline(amount, cb, seconds) {
    const a = typeof amount === 'object' && amount ? amount : { amount, seconds };
    modals.open({ id: 'offline', title: 'Os robôs não pararam', cls: 'small win fest', onClose: () => cb?.(), build(b, m) {
      b.append(crown('robots', 'gem'));
      b.append(el('p', 'lead', a.seconds || a.time ? `Eles cavaram por ${clock(a.seconds ?? a.time)} enquanto você estava fora.` : 'Eles continuaram cavando enquanto você estava fora.'));
      b.append(prize(a.amount, typeof a.amount === 'number' ? null : a.amount));
      const f = el('div', 'md-f'); f.append(btn('Coletar', 'go big', () => m.close(), true)); b.append(f);
    } });
  }

  // the Heart is the finish line for the speed ranking, and the door to the endless part
  function win(info, cb, stay) {
    info = info || {}; const i = info.layer ?? getState().layer ?? 4, N = layerAt(i + 1); let lead, nb;
    const needOf = (st) => ((st.upgrades?.armor?.level ?? 0) < N.armor ? N.armor : 0);
    const upd = (st) => { const need = needOf(st); txt(lead, `Você limpou as cinco camadas, parabéns! Mas a mina não acaba aqui: lá embaixo há ${N.name} e profundezas sem fim.${need ? ` Para descer, precisa de Armadura Térmica Nv. ${need}.` : ''}`); nb.style.display = need ? 'none' : ''; };
    modals.open({ id: 'win', title: 'O Coração do Vulcão é seu!', cls: 'mid win fest heart', onClose: () => (stay || cb)?.(), build(b, m) {
      b.append(crown('volcano', 'essence'));
      if (info.reward) b.append(prize(info.reward, info.rewardText, 'Bônus de limpeza'));
      const r = infoRows({ ...info, reward: 0 }); if (r.length) b.append(tiles(r));
      lead = el('p', 'lead'); b.append(lead);
      const f = el('div', 'md-f'), pr = info.canPrestige ?? getState().canPrestige, need = needOf(getState());
      nb = btn('Descer', 'go big', () => { m.close(true); cb?.(); }, !need); f.append(nb);
      f.append(btn('Continuar cavando', need ? 'go big' : 'ghost', () => m.close(), !!need));
      if (pr) f.append(btn('Explodir o vulcão', 'ghost', () => { m.close(); prestige(); }));
      const sh = share(info.time ? `Lava Miner: o Coração do Vulcão é meu! Meu tempo: ${typeof info.time === 'number' ? clock(info.time) : info.time}. Consegue me superar?` : 'Lava Miner: o Coração do Vulcão é meu! E você, consegue?'); if (sh) f.append(sh);
      b.append(f); upd(getState());
    }, update: upd });
    party();
  }

  return { road, settings, daily, news, feedback, achievements, stats, pause, tree, prestige, mutators, layerDone, offline, win, confirm };
}
