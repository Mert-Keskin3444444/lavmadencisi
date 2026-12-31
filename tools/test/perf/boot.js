// node tools/test/perf/boot.js [cpu slowdown] : load timeline, long tasks, program compiles by phase incl. prepare('low') and every tier switch
const { open } = require('./lib.js'); (async () => {
  const o = await open({ q: null, w: 480, h: 270 }), p = o.p; await p.waitForTimeout(600);
  console.log(await p.evaluate(() => ({ tier: __lm.tier, programs: __lm.renderer.info.programs.length, compiles: __gl.compiles.length, long: __long, load: Math.round(performance.now()), res: performance.getEntriesByType('resource').length })));
  for (const [a, b] of [['low', 'high'], ['high', 'low'], ['low', 'medium'], ['medium', 'ultra'], ['ultra', 'low']]) console.log(a, '->', b, await p.evaluate(async ([a, b]) => {
    const m = __lm; __gl.skip = true; await m.world.prepare(a); m.setTier(a); for (let i = 0; i < 6; i++) m.step(1 / 60);
    let worst = 0, stop = false, last = performance.now(); const gaps = []; const c = __gl.compiles.length, t0 = performance.now(); const mc = new MessageChannel(); mc.port1.onmessage = () => { const n = performance.now(); gaps.push(n - last); last = n; if (!stop) mc.port2.postMessage(0); }; mc.port2.postMessage(0);
    await m.world.prepare(b); stop = true; const prep = performance.now() - t0; const c1 = __gl.compiles.length; const t = performance.now(); m.setTier(b); const sw = performance.now() - t; const f = []; for (let i = 0; i < 4; i++) { const t = performance.now(); m.step(1 / 60); f.push(+(performance.now() - t).toFixed(1)); }
    return { prepareMs: Math.round(prep), worstSlice: +gaps.reduce((a, b) => Math.max(a, b), 0).toFixed(1), compiledInPrepare: c1 - c, compiledAtSwitch: __gl.compiles.length - c1, switchMs: +sw.toFixed(1), nextFrames: f.join(' ') };
  }, [a, b]));
  await o.close();
})();
