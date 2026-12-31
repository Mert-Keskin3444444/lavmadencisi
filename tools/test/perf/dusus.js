// node tools/test/perf/dusus.js : birçok katman birden düşüş, gerçek oyunla; en uzun kare, geç derlenen program, durduğu yer
const { open } = require('./lib.js');
(async () => { const o = await open({ q: 'high', w: 480, h: 270 }), p = o.p;
  const rows = await p.evaluate(async () => { const m = __lm, D = await import('/src/deep.js'), out = [], dt = 1 / 60, nap = ms => new Promise(r => setTimeout(r, ms)), R = m.renderer;
    for (const [from, best, gone] of [[150, 2400, 0], [612, 5000, 0], [150, 2400, 159], [99, 100, 0]]) {
      const s = m.game.getSnapshot(), set = new Set(); for (let i = 100; i < best; i++) if (i !== gone) set.add(i); Object.assign(s, { seen: true, layer: from, bestLayer: best, tut: 99, runs: 2, remaining: .45, relics: [...Array(100).keys()], deep: D.packDeep(set), form: 9 }); Object.assign(s.settings, { auto: false }); Object.assign(s.up, { scoop: 1500, crane: 40, armor: 6000, robots: 40, belt: 60, refinery: 60 }); m.game.load(s); m.game.start(); __gl.skip = true;
      const calm = async (n) => { for (let i = 0, k = 0; i < 1500 && k < n; i++) { m.step(dt); if (m.game.state.phase === 'play') k++; if (i % 4 === 0) await nap(4); } }; await calm(150);
      const S = m.game.state, drop = S.drop, old = new Set(R.info.programs.map(x => x.id)); S.cleared = true; m.world.regions.prepare(S.layer + drop); await calm(90);
      let a = performance.now(); const phase = S.phase, ok = m.game.actions.nextLayer(), st = performance.now() - a, t = [];
      for (let i = 0; i < 300; i++) { a = performance.now(); m.step(dt); t.push(performance.now() - a); if (i % 2 === 0) await nap(1); if (i % 30 === 0) await nap(12); }
      const w = Math.max(...t), mid = t.slice(50, 90); out.push({ from, drop, ok, to: S.layer, start: +st.toFixed(1), median: +[...t].sort((x, y) => x - y)[150].toFixed(1), longest: +w.toFixed(1), frame: t.indexOf(w), mid: +Math.max(...mid).toFixed(1), programs: R.info.programs.filter(x => !old.has(x.id)).length, phase });
    } return out; }); console.table(rows); console.log(o.errs.slice(0, 3)); await o.close(); })();
