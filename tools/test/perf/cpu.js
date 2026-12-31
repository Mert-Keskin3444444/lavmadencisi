// node tools/test/perf/cpu.js <layer> <quality> <seconds> [w h]
const { open } = require('./lib.js'); const [, , layer = 1, q = 'high', sec = 60, w = 480, h = 270] = process.argv;
(async () => {
  const o = await open({ q, w: +w, h: +h }), p = o.p;
  await p.evaluate(l => { const m = window.__lm, s = m.game.getSnapshot(); s.layer = l; Object.assign(s.up, { scoop: 6 + l * 6, crane: 3 + l * 2, armor: 4 + l * 4, robots: 12, belt: 3 + l * 2, refinery: 3 + l * 4 }); s.money = 100; m.game.load(s); }, +layer);
  await p.addScriptTag({ type: 'module', url: '/tools/perf/driver.js' }); await p.waitForFunction(() => window.__pf); await p.waitForTimeout(2500); await p.keyboard.press('Enter');
  await p.evaluate(() => { __gl.skip = true; __gl.tag = 'title'; __pf.play(1, { bots: false }); }); await p.waitForTimeout(2500);
  await p.evaluate(() => { __gl.tag = 'play'; __pf.clear(); window.gc && gc(); window.__h0 = performance.memory.usedJSHeapSize; });
  let s; for (let t = 0; t < +sec; t += 5) { s = await p.evaluate(([t]) => { const a = __lm.game.actions, sk = __lm.game.state.skills; if (t % 20 === 5) for (const k of ['frost', 'magnet', 'dynamite']) { sk[k].unlocked = true; sk[k].cd = 0; a.skill(k); } if (t === 10) __lm.game.state.anger = .97; return __pf.play(5); }, [t]); if (s.blocked) break; }
  console.log(JSON.stringify(s)); console.table(await p.evaluate(() => __pf.stats())); console.table(await p.evaluate(() => __pf.worst(10)));
  console.log(await p.evaluate(() => ({ programs: __pf.programs(), compiles: __gl.compiles.reduce((o, t) => (o[t] = (o[t] || 0) + 1, o), {}), links: __gl.links, listeners: __gl.listeners, dom: document.querySelectorAll('*').length, geos: __lm.renderer.info.memory })));
  console.log(await p.evaluate(() => window.__slow));
  await o.close();
})();
