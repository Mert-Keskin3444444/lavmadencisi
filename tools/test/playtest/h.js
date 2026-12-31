// helper for scenario scripts: opens the real page on a manual clock with an in-page player that sends real PointerEvents
const { chromium } = require('playwright'), { serve } = require('../sunucu.js');
exports.open = async ({ w = 1366, h = 768, touch = false, save = null, reduced = false, opening = false } = {}) => {
  const sv = await serve();
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const cx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, reducedMotion: reduced ? 'reduce' : 'no-preference' }), p = await cx.newPage(), errs = [];
  p.on('pageerror', e => { errs.push(e.message); console.log('PAGEERROR', e.stack); });
  p.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && console.log('ERR', m.text().slice(0, 500)));
  const url = `http://127.0.0.1:${sv.address().port}/index.html?test&manual`;
  await p.addInitScript(([s, touch]) => {
    if (s && !sessionStorage.seeded) { sessionStorage.seeded = 1; localStorage['lav-madencisi-3d'] = JSON.stringify(s); }
    window.bot = {
      type: touch ? 'touch' : 'mouse', x: 0, y: 0, held: false, log: [], tuts: [], lastTut: undefined,
      get m() { return window.__lm; }, get S() { return this.m.game.state; }, get G() { return this.m.game.debug; },
      ev(t, x, y, id = 1) { const el = document.elementFromPoint(x, y) || document.body; el.dispatchEvent(new PointerEvent(t, { clientX: x, clientY: y, pointerId: id, pointerType: this.type, bubbles: true, isPrimary: id === 1 })); return el.className || el.id; },
      move(x, y) { this.x = x; this.y = y; if (this.type === 'mouse' || this.held) this.ev('pointermove', x, y); },
      down() { this.held = true; return this.ev('pointerdown', this.x, this.y); }, up() { this.held = false; this.ev('pointerup', this.x, this.y); },
      proj(x, y, z) { const o = this.m.game.project(x, y, z); return [o.x, o.y]; },
      at(x, z) { return this.proj(x, Math.max(0, this.m.field.heightAt(x, z)), z); },
      step(sec, until) { const n = Math.round(sec * 60); for (let i = 0; i < n; i++) { this.m.step(1 / 60, false); const t = document.querySelector('.tut.on b')?.textContent || null; if (t !== this.lastTut) { this.lastTut = t; this.tuts.push([+(this.t = (this.t || 0)).toFixed(1), t]); } this.t = (this.t || 0) + 1 / 60; if (until && until(this.S)) return true; } return false; },
      touchY(x, y) { let b = y, e = 1e9; for (let Y = y; Y < y + 80; Y += 3) { const d = Math.abs(Y - this.m.liftAt(x, Y) - y); if (d < e) { e = d; b = Y; } } return b; },
      dig(x, z, f = 0.95, wait = 0.6) { const [a, b] = this.at(x, z); this.move(a, this.type === 'touch' ? this.touchY(a, b) : b); if (this.type === 'mouse') this.step(wait); this.down(); const ok = this.step(5, s => s.fill >= f || s.stunned); this.up(); this.step(0.05); return ok; },
      unload() { const [a, b] = this.proj(8.6, 2.5, 3.4); this.move(a, b); if (this.type === 'touch') this.down(); const ok = this.step(4, s => s.load === 0); if (this.type === 'touch') this.up(); return ok; },
      cycle(f) { const p = this.m.field.topPoint(); this.dig(p.x, p.z, f); return this.unload(); },
      tap(sel) { const e = typeof sel === 'string' ? document.querySelector(sel) : sel; if (!e) return 'none'; const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, t = document.elementFromPoint(x, y); if (!t || !(e === t || e.contains(t))) return 'covered by ' + (t && (t.className?.baseVal ?? t.className)); e.dispatchEvent(new PointerEvent('pointerdown', { clientX: x, clientY: y, pointerId: 7, pointerType: this.type, bubbles: true })); dispatchEvent(new PointerEvent('pointerup', { pointerId: 7 })); e.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7, bubbles: true })); e.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1, clientX: x, clientY: y })); return 'ok'; },
      btn(t) { const l = [...document.querySelectorAll('button')].filter(b => b.offsetParent && b.textContent.trim().includes(t)); return l.length ? this.tap(l[l.length - 1]) : 'none'; },
      info() { const S = this.S; return { t: +(this.t || 0).toFixed(1), ph: S.phase, L: S.layer, money: Math.round(S.money), load: +S.load.toFixed(1), fill: +S.fill.toFixed(3), heat: +S.heat.toFixed(2), combo: S.combo, prog: +S.progress.toFixed(3), anger: +S.anger.toFixed(2), er: S.erupting, tut: this.lastTut, modal: [...document.querySelectorAll('.modal h2')].map(e => e.textContent), toasts: [...document.querySelectorAll('.toast')].map(e => e.textContent), banner: document.querySelector('.banner.on')?.textContent || null }; },
    };
  }, [save, touch]);
  const api = { p, cx, b, errs, async goto() { await p.goto(url); await p.waitForFunction(() => window.__lm, null, { timeout: 60000 }); await p.waitForTimeout(300); await p.evaluate(opening => { const m = window.__lm; if (!opening) m.game.debug.pw?.skip(); m.setTier('low'); m.step(1 / 60, false); }, opening); }, // the opening scene of 2.0 is left out unless a flow asks for it
    ev: (f, a) => p.evaluate(f, a), info: () => p.evaluate(() => bot.info()), async shot(n) { await p.evaluate(() => window.__lm.step(1 / 60, true)); await p.waitForTimeout(350); await p.screenshot({ path: n, timeout: 90000 }); }, async close() { await b.close(); sv.close(); } };
  await api.goto(); return api;
};
// inside the page: the simulated player of tools/sim/bot.js, but its wishes become pointer events and button taps
exports.autoplay = g => g.ev(async () => {
  const { makeBot } = await import('/tools/sim/bot.js'), { mulberry } = await import('/tools/sim/stubs.js');
  const real = bot.m.game, P = { x: 0, z: 0, down: false }, acts = { ...real.actions, buy: id => { const r = bot.tap(document.querySelectorAll('.card')[['scoop', 'crane', 'armor', 'robots', 'belt', 'refinery'].indexOf(id)]); bot.taps = bot.taps || {}; bot.taps[r] = (bot.taps[r] || 0) + 1; }, clickAt: (x, z) => { const [a, b] = bot.proj(x, 0.7, z); if (bot.held) bot.up(); bot.move(a, b); bot.down(); bot.up(); bot.fixes = (bot.fixes || 0) + 1; }, skill: id => { bot.tap('.sk-' + id); } };
  const F = bot.m.field, see = p => { if (!p) return p; const [a, b] = bot.at(p.x, p.z), q = bot.m.pick(a, b); return { x: q.x, z: q.z, y: F.heightAt(q.x, q.z) }; };
  const fld = { topPoint: () => see(F.topPoint()), randomPoint: m => see(F.randomPoint(m)), get remaining() { return F.remaining; } };
  const fake = { state: real.state, pointer: P, debug: Object.create(real.debug, { scoop: { get() { return bot.type === 'touch' && !bot.held && !real.debug.hazards.some(h => h.on) ? P : real.debug.scoop; } }, robots: { get() { return real.debug.robots; } } }), actions: acts }, B = makeBot(fake, fld, mulberry(5), window.botKind || 'attentive');
  window.auto = (sec, until) => { const n = Math.round(sec * 60); for (let i = 0; i < n; i++) {
    if (!bot.m.ui.isBlocking()) { B.update(1 / 60); const hop = P.x > 8 && !P.down, [a, b] = hop ? bot.proj(8.6, 2.5, 3.4) : bot.at(P.x, P.z);
      if (bot.type === 'touch') { if (P.down && !bot.held) { bot.x = a; bot.y = bot.touchY(a, b); bot.down(); } else if (!P.down && bot.held && !(hop && bot.hopping)) { bot.up(); bot.hopping = false; } if (hop && !bot.held) { bot.x = a; bot.y = b; bot.down(); bot.hopping = true; } }
      else { bot.move(a, b); if (P.down && !bot.held) bot.down(); if (!P.down && bot.held) bot.up(); } }
    bot.step(1 / 60); if (until && until(bot.S)) return true; } return false; };
});
