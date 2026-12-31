// node tools/test/perf/gecis.js : kalite değişirken geç derlenen program ve takılma var mı? Her satırda 0 program ve kısa süre beklenir.
const { open } = require('./lib.js'); (async () => {
  let bad = 0;
  await Promise.all([['low', 'high'], ['high', 'low'], ['low', 'medium', 'ultra']].map(async (path) => {
    const o = await open({ q: null, w: 480, h: 270 }), p = o.p; await p.waitForTimeout(400);
    const r = await p.evaluate(async (path) => {
      const m = __lm, out = []; __gl.skip = true; await m.world.prepare(path[0]); m.setTier(path[0]); for (let i = 0; i < 6; i++) m.step(1 / 60);
      for (let k = 1; k < path.length; k++) {
        await m.world.prepare(path[k]); const old = new Set(m.renderer.info.programs.map((x) => x.id)); let t = performance.now(); m.setTier(path[k]); const sw = performance.now() - t; t = performance.now(); m.step(1 / 60); const first = performance.now() - t; for (let i = 0; i < 20; i++) m.step(1 / 60);
        out.push({ yol: path[k - 1] + ' -> ' + path[k], gecis: +sw.toFixed(1), ilkKare: +first.toFixed(1), gec: m.renderer.info.programs.filter((x) => !old.has(x.id)).map((x) => x.type) });
      } return out;
    }, path);
    for (const x of r) { const ok = !x.gec.length && x.gecis < 60; if (!ok) bad++; console.log(ok ? '  ok  ' : 'FAIL  ', x.yol, `geçiş ${x.gecis} ms, ilk kare ${x.ilkKare} ms, geç derlenen ${x.gec.length} ${x.gec.join(',')}`); }
    await o.close();
  }));
  process.exit(bad ? 1 : 0);
})();
