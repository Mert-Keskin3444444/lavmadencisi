// Shared harness: serves the game cross-origin isolated (5 us timers), wraps WebGL to count compiles and uploads, and drives a bot through real pointer events.
const { chromium } = require('playwright'), { serve, root } = require('../sunucu.js');
const init = () => {
  const G = window.__gl = { compiles: [], links: 0, up: 0, tex: 0, calls: 0, sync: 0, listeners: 0, tag: 'boot' }, P = WebGL2RenderingContext.prototype;
  const wrap = (n, f) => { const o = P[n]; P[n] = function (...a) { f(a); return o.apply(this, a); }; };
  wrap('compileShader', () => G.compiles.push(G.tag)); wrap('linkProgram', () => { G.links++; });
  const len = x => (x && x.byteLength) || 0;
  wrap('bufferData', a => { G.up += typeof a[1] === 'number' ? a[1] : len(a[1]); }); wrap('bufferSubData', a => { G.up += a[4] ? a[4] * a[2].BYTES_PER_ELEMENT : len(a[2]); });
  for (const n of ['texImage2D', 'texSubImage2D']) wrap(n, a => { G.tex += len(a[a.length - 1]) || len(a[a.length - 2]); });
  // G.skip drops the draws themselves, so JS cost can be sampled over minutes of play on a software renderer
  for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const o = P[n]; P[n] = function (...a) { G.calls++; if (!G.skip) return o.apply(this, a); }; }
  for (const n of ['readPixels', 'getError', 'getProgramParameter', 'getShaderParameter', 'getParameter', 'finish']) wrap(n, () => { G.sync++; });
  const ae = EventTarget.prototype.addEventListener, re = EventTarget.prototype.removeEventListener; EventTarget.prototype.addEventListener = function (...a) { G.listeners++; return ae.apply(this, a); }; EventTarget.prototype.removeEventListener = function (...a) { G.listeners--; return re.apply(this, a); };
  window.__long = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true }); } catch {}
};
async function open({ w = 480, h = 270, q = 'high', manual = true, save, dpr = 1, touch = false, query = '' } = {}) {
  const sv = await serve({ 'cross-origin-opener-policy': 'same-origin', 'cross-origin-embedder-policy': 'require-corp' });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc'] });
  const cx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: touch, isMobile: touch }), p = await cx.newPage(), errs = [];
  p.on('pageerror', e => { errs.push(e.message); console.log('PAGEERROR', e.stack); }); p.on('console', m => ['error', 'warning'].includes(m.type()) && !/ReadPixels|GPU stall/.test(m.text()) && console.log(m.type(), m.text().slice(0, 400)));
  await p.addInitScript(init); if (q) await p.addInitScript(q => { try { localStorage.setItem('lav-madencisi-3d', JSON.stringify({ v: 1, settings: { quality: q } })); } catch {} }, q); if (save) await p.addInitScript(s => { try { localStorage.setItem(s[0], s[1]); } catch {} }, save);
  await p.goto(`http://127.0.0.1:${sv.address().port}/index.html?test${manual ? '&manual' : ''}${query}`);
  await p.waitForFunction(() => window.__lm, null, { timeout: 60000 });
  if (q) await p.evaluate(q => { const m = window.__lm, s = m.game.getSnapshot(); s.settings.quality = q; m.game.load(s); if (m.tier ? m.tier[0] !== q : true) m.setTier(q); }, q);
  return { p, b, cx, errs, close: async () => { await b.close(); sv.close(); } };
}
module.exports = { open, root };
