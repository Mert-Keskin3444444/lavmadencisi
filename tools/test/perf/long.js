// node tools/test/perf/long.js <minutes of play> <layer> [quality] : GC pauses, heap, DOM, listeners and GL objects over long scripted play incl. eruptions, layer changes and prestige
const { open } = require('./lib.js'); const [, , min = 10, layer = 1, q = 'high'] = process.argv;
(async () => {
  const o = await open({ q, w: 480, h: 270 }), p = o.p;
  await p.evaluate(l => { const m = window.__lm, s = m.game.getSnapshot(); s.layer = l; Object.assign(s.up, { scoop: 6 + l * 6, crane: 3 + l * 2, armor: 20, robots: 12, belt: 3 + l * 2, refinery: 3 + l * 4 }); s.money = 100; m.game.load(s); }, +layer);
  await p.addScriptTag({ type: 'module', url: '/tools/perf/driver.js' }); await p.waitForFunction(() => window.__pf); await p.keyboard.press('Enter'); await p.evaluate(() => { __gl.skip = true; __pf.play(4); __gl.tag = 'long'; });
  const c = await o.cx.newCDPSession(p), snap = async () => { const v = await p.evaluate(() => { gc(); gc(); return { dom: document.querySelectorAll('*').length, listeners: __gl.listeners, programs: __lm.renderer.info.programs.length, ...__lm.renderer.info.memory, late: __gl.compiles.filter(c => c === 'long').length }; }); return { heapMB: +((await c.send('Runtime.getHeapUsage')).usedSize / 1e6).toFixed(2), ...v }; };
  console.log('start', JSON.stringify(await snap())); const evs = []; await o.b.startTracing(p, { categories: ['devtools.timeline', 'v8', 'disabled-by-default-v8.gc'] });
  const n = Math.round(+min * 6); for (let i = 0; i < n; i++) {
    const s = await p.evaluate(([i]) => { const S = __lm.game.state, a = __lm.game.actions; if (i % 4 === 1) for (const k of ['frost', 'magnet', 'dynamite']) { S.skills[k].unlocked = true; S.skills[k].cd = 0; a.skill(k); } if (i % 9 === 3) S.anger = .97; const r = __pf.play(10); __pf.T.what.length > 40000 && __pf.clear(); return r; }, [i]);
    if (s.blocked || s.phase === 'done') await p.evaluate(() => { const L = __lm; L.ui.hideAll(); try { L.game.actions.nextLayer(); } catch (e) { console.warn(e.message); } });
    if (i % Math.ceil(n / 4) === Math.ceil(n / 4) - 1) console.log(((i + 1) / 6).toFixed(1) + ' min', JSON.stringify(s), (await p.evaluate(() => { const w = JSON.stringify(__pf.worst(2)); __pf.clear(); return w; })), JSON.stringify(await snap()));
  }
  const tr = JSON.parse((await o.b.stopTracing()).toString()).traceEvents; const g = {}; for (const e of tr) if (e.ph === 'X' && /^(MinorGC|MajorGC|V8.GCScavenger|V8.GCFinalizeMC|V8.GC_MC_INCREMENTAL|V8.GCCompactor)$/.test(e.name)) (g[e.name] ||= []).push(e.dur / 1000);
  for (const k in g) { const a = g[k].sort((x, y) => x - y); console.log(k, 'count', a.length, 'p50', a[a.length >> 1].toFixed(2), 'p99', a[Math.floor(a.length * .99)].toFixed(2), 'max', a.pop().toFixed(2), 'ms'); }
  console.log(JSON.stringify(await p.evaluate(() => __pf.stats().total)), await p.evaluate(() => __pf.worst(5))); await o.close();
})();
