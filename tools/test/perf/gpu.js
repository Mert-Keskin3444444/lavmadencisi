// node tools/test/perf/gpu.js <quality> <w> <h> <layer> <filter>: relative cost of every scene object, as CPU time of the software-GL process alone (robust against other load)
const { open } = require('./lib.js'); const [, , q = 'high', w = 640, h = 360, layer = 1, only = '', N = 6] = process.argv;
(async () => {
  const o = await open({ q, w: +w, h: +h }), p = o.p, cdp = await o.b.newBrowserCDPSession();
  const cpu = async () => (await cdp.send('SystemInfo.getProcessInfo')).processInfo.find(x => x.type === 'GPU').cpuTime * 1000;
  await p.evaluate(l => { const m = window.__lm, s = m.game.getSnapshot(); s.layer = l; Object.assign(s.up, { scoop: 6, crane: 3, armor: 4, robots: 12, belt: 5, refinery: 3 }); m.game.load(s); }, +layer);
  await p.addScriptTag({ type: 'module', url: '/tools/perf/driver.js' }); await p.waitForFunction(() => window.__pf); await p.keyboard.press('Enter');
  const names = await p.evaluate(() => {
    __gl.skip = true; __pf.play(6); __gl.skip = false;
    const L = __lm, R = L.renderer, gl = R.getContext(), px = new Uint8Array(4), root = L.world.crane.bucket.parent, list = window.__list = [];
    window.__draw = (n, sh) => { for (let i = 0; i < n; i++) { R.shadowMap.needsUpdate = !!sh; L.world.render(0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return [R.info.render.calls, R.info.render.triangles]; };
    root.children.forEach((c, i) => { if (c.isLight || !c.visible) return; if (c.name === 'fx' || c.name === 'field') c.children.forEach(k => k.visible && list.push([c.name + '/' + (k.name || k.renderOrder + ' ' + Object.keys(k.geometry.attributes).join()), k])); else list.push([i + ' ' + (c.name || c.type) + ' ' + (c.material?.customProgramCacheKey?.().slice(0, 14).replace(/\s+/g, ' ') || '') + ' ' + c.renderOrder, c]); });
    window.__vis = (i, v) => { if (i < 0) list.forEach(l => { l[1].visible = v; }); else list[i][1].visible = v; }; return list.map(l => l[0]);
  });
  const run = async (n, sh = false) => { const a = await cpu(), i = await p.evaluate(([n, s]) => __draw(n, s), [n, sh]); return [((await cpu()) - a) / n, ...i]; };
  await run(4, true); const out = [], n = +N, base = await run(n * 3); out.push(['ALL (no shadow update)', ...base]); const sh = await run(n, true); out.push(['shadow pass', sh[0] - base[0], sh[1] - base[1], sh[2] - base[2]]);
  // each object alone over an empty frame: far less noise than leaving one out (upper bound, nothing occludes it)
  await p.evaluate(() => __vis(-1, false)); await run(2); const e = await run(n * 4); out.push(['EMPTY scene + post', ...e]);
  for (let i = 0; i < names.length; i++) { if (only && !new RegExp(only).test(names[i])) continue; await p.evaluate(i => __vis(i, true), i); await run(1); const x = await run(n); await p.evaluate(i => __vis(i, false), i); out.push([names[i], x[0] - e[0], x[1] - e[1], x[2] - e[2]]); }
  console.log(out.map(a => `${a[1].toFixed(1).padStart(7)} ms ${String(a[2]).padStart(4)} calls ${String(a[3]).padStart(7)} tri  ${a[0]}`).join('\n'));
  await o.close();
})();
