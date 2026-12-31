// node tools/test/perf/prof.js <layer> <quality> <seconds> : V8 CPU profile (self time) + allocation sampling per frame
const { open } = require('./lib.js'); const [, , layer = 1, q = 'high', sec = 30] = process.argv;
(async () => {
  const o = await open({ q, w: 480, h: 270 }), p = o.p, c = await o.cx.newCDPSession(p);
  await p.evaluate(l => { const m = window.__lm, s = m.game.getSnapshot(); s.layer = l; Object.assign(s.up, { scoop: 6 + l * 6, crane: 3 + l * 2, armor: 4 + l * 4, robots: 12, belt: 3 + l * 2, refinery: 3 + l * 4 }); s.money = 100; m.game.load(s); }, +layer);
  await p.addScriptTag({ type: 'module', url: '/tools/perf/driver.js' }); await p.waitForFunction(() => window.__pf); await p.keyboard.press('Enter');
  await p.evaluate(() => { __gl.skip = true; __pf.play(8); __lm.game.state.anger = .8; gc(); });
  const fr = +sec * 60, name = n => `${n.functionName || '(anon)'} ${n.url.split('/').slice(-2).join('/')}:${n.lineNumber + 1}`;
  await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 200 }); await c.send('Profiler.start'); await p.evaluate(s => __pf.play(s, { bots: true }), +sec); const { profile } = await c.send('Profiler.stop');
  const self = {}, by = new Map(profile.nodes.map(n => [n.id, n])); profile.samples.forEach((s, i) => { const k = name(by.get(s).callFrame); self[k] = (self[k] || 0) + profile.timeDeltas[i] / 1000; });
  console.log('self ms per frame'); console.log(Object.entries(self).sort((a, b) => b[1] - a[1]).slice(0, 28).map(([k, v]) => `${(v / fr).toFixed(4)}  ${k}`).join('\n'));
  await c.send('HeapProfiler.enable'); await c.send('HeapProfiler.startSampling', { samplingInterval: 4096, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true }); await p.evaluate(s => __pf.play(s, { bots: true }), +sec); const { profile: h } = await c.send('HeapProfiler.stopSampling');
  const al = {}; let tot = 0; (function walk(n) { if (n.selfSize && !/driver.js|sim\/bot/.test(n.callFrame.url)) { const k = name(n.callFrame); al[k] = (al[k] || 0) + n.selfSize; tot += n.selfSize; } n.children.forEach(walk); })(h.head);
  console.log('alloc bytes per frame', Math.round(tot / fr)); console.log(Object.entries(al).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => `${Math.round(v / fr)}  ${k}`).join('\n'));
  await o.close();
})();
