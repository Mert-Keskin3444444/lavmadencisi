// node tools/test/perf/anlar.js [kalite] [parça] : büyük anlarda (bekçi, Anka, hortum, dönüşüm, kamera, bölge geçişi) en uzun kare, geç derlenen program, çizim ve üçgen sayısı
const { open } = require('./lib.js'); const [, , q = 'high', only = ''] = process.argv;
(async () => {
  const o = await open({ q, w: 480, h: 270 }), p = o.p;
  await p.evaluate(() => { const m = __lm, s = m.game.getSnapshot(); s.layer = 1; s.bestLayer = 99; s.tut = 9; s.runs = 2; s.remaining = 1; Object.assign(s.up, { scoop: 60, crane: 40, armor: 600, robots: 40, belt: 60, refinery: 60 }); m.game.load(s); m.game.start(); __gl.skip = true; for (let i = 0; i < 240; i++) m.step(1 / 60); });
  await p.waitForFunction(() => __lm.world.settled !== false, null, { timeout: 30000 });
  const rows = await p.evaluate(async (only) => {
    const m = __lm, W = m.world, F = m.fx, R = m.renderer, out = [], V = m.game.debug.ev.view, dt = 1 / 60, nap = (ms) => new Promise((r) => setTimeout(r, ms));
    const T = async (name, sec, start, each, end) => {
      if (only && !name.includes(only)) return; for (let i = 0; i < 20; i++) m.step(dt); await nap(30); window.gc?.();
      const c0 = __gl.compiles.length, t = []; let calls = 0, tri = 0, wi = 0, w = 0; const old = new Set(R.info.programs.map((x) => x.id)); let a = performance.now(); start?.(); const s = performance.now() - a;
      for (let i = 0; i < sec * 60; i++) { a = performance.now(); each?.(i * dt, i); m.step(dt); const d = performance.now() - a; t.push(d); if (d > w) { w = d; wi = i; } calls = Math.max(calls, R.info.render.calls); tri = Math.max(tri, R.info.render.triangles); if (i % 60 === 0) await nap(1); }
      end?.(); t.sort((x, y) => x - y); out.push({ an: name, 'başlatma ms': +s.toFixed(1), 'tipik ms': +t[t.length >> 1].toFixed(1), 'en uzun ms': +w.toFixed(1), kare: wi, derlenen: R.info.programs.filter((x) => !old.has(x.id)).length, 'çizim': calls, 'üçgen k': Math.round(tri / 1000), geo: R.info.memory.geometries });
    };
    await T('olağan', 3);
    for (let b = 0; b < 10; b++) {
      await T('bekçi ' + (b + 1) + ' hazırlık', 1.5, () => W.bosses.prepare?.(b));
      await T('bekçi ' + (b + 1), 9, () => { }, (t) => { const B = V.boss; B.on = true; B.id = b; B.dead = t > 6.2; B.mode = t < 2.6 ? 'rise' : t > 6.2 ? 'fall' : ''; B.hp = Math.max(0, 1 - t / 6.2); B.hurt = t > 3 && (t % 1) < .1 ? 1 : 0; B.act = t % 2 < .8 ? 1 : 0; B.move = ['throwR', 'slam', 'sky', 'fire'][Math.floor(t / 2) % 4]; }, () => { V.boss.on = false; V.boss.dead = false; V.boss.mode = ''; });
    }
    await T('Anka', 6, null, (t) => { W.phoenix.set({ on: true, x: -14 + t * 5, y: 7, z: -4, ry: 1.2, roll: .2, hurt: t % 1 < .1 ? 1 : 0, k: Math.min(1, t) }); if (Math.abs(t - 3) < .01) F.feathers?.(0, 7, -3, 20); }, () => W.phoenix.set({ on: false }));
    await T('hortum', 6, null, (t) => { const k = Math.min(1, t / .7) * Math.min(1, Math.max(0, (5.6 - t) / .4)); F.tornado?.set({ on: k > 0, x: -2 + Math.sin(t) * 3, y: 2, z: Math.cos(t) * 2, top: 7.6, k, color: '#ffc83a' }); W.crane.spin?.(k); W.fever?.(k); });
    await T('nova', 2, () => F.nova?.(-2, 1, 0, '#ffc83a', 1.6)); await T('aura', 2, null, (t) => F.aura?.set({ x: -2, y: 4, z: 0, r: 1.8, k: Math.min(1, t), color: '#ffc83a' }), () => F.aura?.set({ x: 0, y: 0, z: 0, r: 1, k: 0, color: '#fff' }));
    for (let f = 1; f < 10; f++) await T('vinç ' + (f + 1), 2.4, () => { W.crane.setForm?.(f); F.evolve?.(-2, 4.7, 0, '#ff7a1a', '#ffe27a'); }); W.crane.setForm?.(0, true);
    for (let r = 1; r < 6; r++) await T('robot ' + r, 1, () => W.robots.setModel?.(r)); for (let r = 1; r < 5; r++) await T('rafineri ' + r, 1, () => W.refinery.setLevel?.(r));
    for (const [n, s] of [['evolve', 3], ['bossIn', 2.8], ['bossDown', 2.6], ['ult', 1.2], ['arrive', 3.4]]) await T('kamera ' + n, s, () => W.cam?.play(n, { x: -2, y: 4, z: 0 }, undefined, () => { }));
    for (let l = 9; l < 100; l += 10) { W.regions?.prepare?.(l + 1); for (let i = 0; i < 90; i++) { m.step(dt); if (i % 6 === 0) await nap(8); } await nap(400); for (let i = 0; i < 30; i++) m.step(dt); await T('bölge ' + ((l + 1) / 10 % 10 + 1), 2.5, () => W.setTheme(l + 1, false)); }
    for (const n of [0, 1, 2, 4, 40]) await T('patlama ' + n, 5, () => { W.eruptFinale(() => { }, n); F.erupt?.(n); });
    // below layer 100: places made from the number, guardians that came back
    if (!only || 'derin yıldızlı'.includes(only.split(' ')[0])) {
      const { bossAt } = await import('/src/atlas.js');
      for (const l of [109, 129, 149, 169, 339, 1009]) { W.setTheme(l, true); for (let i = 0; i < 60; i++) m.step(dt); W.regions?.prepare?.(l + 1); for (let i = 0; i < 90; i++) { m.step(dt); if (i % 6 === 0) await nap(8); } await nap(400); for (let i = 0; i < 30; i++) m.step(dt); await T('derin ' + (l + 2), 2.5, () => W.setTheme(l + 1)); }
      for (const l of [109, 209, 1219]) { const D = bossAt(l); await T('yıldızlı ' + (l + 1) + ' hazırlık', 1.5, () => W.bosses.prepare?.(D)); await T('yıldızlı ' + (l + 1), 9, () => { }, (t) => { const B = V.boss; B.on = true; B.id = D.id; B.def = D; B.dead = t > 6.2; B.mode = t < 2.6 ? 'rise' : t > 6.2 ? 'fall' : ''; B.hp = Math.max(0, 1 - t / 6.2); B.hurt = t > 3 && (t % 1) < .1 ? 1 : 0; B.act = t % 2 < .8 ? 1 : 0; B.move = D.moves[0]; }, () => { V.boss.on = false; V.boss.def = null; V.boss.dead = false; V.boss.mode = ''; }); }
    }
    return out;
  }, only);
  console.table(rows); if (o.errs.length) console.log('HATA', o.errs.slice(0, 3)); await o.close();
})();
