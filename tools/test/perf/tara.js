// node tools/test/perf/tara.js [ilk] [son] [adım] [saniye] : katmanları tek tek gezer; kare başına betik süresi, en kötü kare ve sorumlusu, oyun sırasında derlenen program, sızan nesne
const { open } = require('./lib.js'); const [, , a = 0, b = 99, adim = 1, sn = 5] = process.argv;
(async () => {
  const o = await open({ q: 'high' }), p = o.p, out = [];
  await p.evaluate(() => { const m = window.__lm, s = m.game.getSnapshot(); s.money = 100; s.bestLayer = 99; s.runs = 3; s.tut = 9; Object.assign(s.up, { scoop: 60, crane: 40, armor: 600, robots: 40, belt: 60, refinery: 60 }); m.game.load(s); });
  await p.addScriptTag({ type: 'module', url: '/tools/perf/driver.js' }); await p.waitForFunction(() => window.__pf); await p.waitForTimeout(1500); await p.keyboard.press('Enter'); await p.evaluate(() => { __gl.skip = true; __pf.play(1, { bots: false }); });
  for (let l = +a; l <= +b; l += +adim) {
    const r = await p.evaluate(async ([l, sn]) => {
      const m = __lm, s = m.game.getSnapshot(); s.layer = l; s.remaining = 1; s.cleared = false; s.anger = l % 3 ? 0.2 : 0.96; m.game.load(s); m.game.start?.(); m.ui.hideAll?.(); __pf.play(1); __pf.clear(); const c = __gl.compiles.length;
      const q = __pf.play(sn), st = __pf.stats(), w = __pf.worst(1); return { q, st, w, c: __gl.compiles.length - c, geo: m.renderer.info.memory.geometries, tex: m.renderer.info.memory.textures, prog: m.renderer.info.programs.length, calls: m.renderer.info.render.calls };
    }, [l, +sn]); out.push([l, r]); if (l === +a) console.log(JSON.stringify(r).slice(0, 900));
  }
  const fs = require('fs'); fs.writeFileSync(`/tmp/tara-${a}.json`, JSON.stringify(out)); await o.close();
})();
