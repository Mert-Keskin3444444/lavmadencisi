// Denge denemesi: oyunun gerçek mantığını grafiksiz çalıştırır, bir bot kazar, boşaltır ve yükseltme alır. Her katmanın kaç dakika sürdüğünü yazar.
// Kullanım: node tools/denge.mjs [saat] [hangi katmanda volkan patlatılsın]     örnek: node tools/denge.mjs 6     node tools/denge.mjs 10 6
const src = (process.env.SRC || new URL('../oyun/src', import.meta.url).href), hours = +(process.argv[2] || 5), pr = +(process.argv[3] || 0), pilot = process.argv[4] === 'otopilot';
// üçüncü değer 'otopilot': ilk robottan sonra kimse dokunmaz, oyun kendi kendine oynar     örnek: node tools/denge.mjs 6 0 otopilot
const { createGame } = await import(src + '/game.js'); const { createSim } = await import(src + '/field/sim.js'); const C = await import(src + '/config.js');
let sd = 5; const rng = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }; Math.random = rng;
const nop = () => {}, N = () => new Proxy({}, { get: (t, k) => t[k] ?? (t[k] = nop) });
const world = { crane: N(), refinery: N(), belt: N(), hopper: N(), robots: N(), miner: N(), chest: N(), setTheme: nop, setAnger: nop, setFrost: nop, setLavaLevel: nop, shake: nop, descend: cb => cb(), eruptFinale: cb => cb() };
const fx = new Proxy({ stream: (a, b, c, n, o) => { for (let i = 0; i < n; i++) o.onEach?.(); return 0; }, vein: N(), chest: N(), magnet: N() }, { get: (t, k) => t[k] ?? nop });
const s = createSim(7), field = { setLayer: (i, r = 1) => s.rebuild((C.hillOf || C.lookOf)(i), r), dig: s.dig, suck: s.suck, blast: s.blast, takeAnywhere: s.takeAnywhere, heightAt: s.heightAt, topPoint: s.topPoint, randomPoint: s.randomPoint, edgePoint: s.edgePoint, get remaining() { return s.remaining; }, pickColor: () => '#fff' };
const audio = new Proxy({}, { get: () => nop });
let T = Date.now(), ults = 0;
const g = createGame({ world, fx, field, audio, rng, headless: true, now: () => T }); g.start(); const st = g.state, dt = 1 / 20, F = C.POS.field;
let tx = 0, tz = 0, mode = 'dig', skill = 0.85, target = 1, t = 0, lastL = -1, tL = 0;
function log() {
  if (st.layer !== lastL) { console.log(`t=${(t / 60).toFixed(0)}m run${st.runs} -> L${st.layer + 1} ${C.layerAt?.(st.layer).name ?? ''} prev ${((t - tL) / 60).toFixed(1)}m earned ${g.debug.L.earned.toExponential(2)} cap ${st.cap.toFixed(0)} up ${Object.values(st.upgrades).map(u => u.level).join('/')} rate ${st.moneyPerSec.toExponential(1)} hand ${(g.debug.by.hand / g.debug.L.earned * 100).toFixed(0)}% ess ${st.essence}+${st.essenceGain} might ${st.tree.might.level} chests ${g.debug.L.chests ?? '-'} daily ${g.debug.L.dailies ?? '-'}`); lastL = st.layer; tL = t; }
}
while (t < hours * 3600) {
  t += dt; T += dt * 1000;
  if (st.ult?.ready && st.phase === 'play' && g.debug.field?.remaining !== 0) { g.actions.ult(); ults++; }
  if (pilot && st.autoReady) { st.settings.auto = true; g.pointer.down = false; if (st.phase === 'done' && g.debug.L.wins === 1 && st.layer === C.HEART) g.actions.nextLayer(); g.update(dt); log(); continue; }
  if (t % 0.5 < dt) { for (const id of ['armor', 'scoop', 'refinery', 'robots', 'belt', 'crane']) { const u = st.upgrades[id]; if (!u.can) continue; const best = Math.min(...Object.values(st.upgrades).filter(x => x.level < x.max).map(x => x.cost)); if (id === 'armor' ? (st.armorNeed || u.cost < best * 1.5) : u.cost < best * 3) g.actions.buy(id, 1); } for (const k in st.tree) if (st.tree[k].can && (k === 'might' || rng() < .3)) g.actions.buyTree(k); if (st.erupting) g.actions.skill('frost'); if (st.fill < .1) g.actions.skill('magnet'); g.actions.skill('dynamite'); }
  if (st.phase === 'done' || (st.cleared && st.phase === 'play' && !st.armorNeed)) g.actions.nextLayer();
  const p = g.pointer;
  if (mode === 'dig') { if (st.fill < 0.02 && !p.down) { const v = g.debug.chest?.on ? g.debug.chest : g.debug.vein.on ? g.debug.vein : field.randomPoint(.3); tx = v.x; tz = v.z; target = rng() < skill * .5 ? .95 : .85 + rng() * .1; }
    p.x = tx; p.z = tz; p.down = true; if (st.fill >= target || st.heat > .85 || st.danger) { mode = 'go'; p.down = false; } if (st.fill < .05 && st.digging === false && rng() < dt * .4) { const v = field.topPoint(); tx = v.x; tz = v.z; } }
  else { p.down = false; p.x = C.POS.hopper.x; p.z = C.POS.hopper.z; if (st.load <= 0) { mode = 'dig'; } }
  g.update(dt);
  log();
  if (pr && st.layer + 1 >= pr && st.phase === 'play') g.actions.prestige();
}
console.log("hortum", ults, "en iyi", g.debug.L.ultBest, "son", st.ult.n); console.log('end layer', st.layer + 1, 'progress', st.progress.toFixed(2), 'since', ((t - tL) / 60).toFixed(0), 'min', JSON.stringify(st.daily));
