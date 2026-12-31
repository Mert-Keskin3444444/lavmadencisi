// Denge denemesi: oyunun gerçek mantığını grafiksiz çalıştırır, bir bot kazar, boşaltır ve yükseltme alır. Her katmanın kaç dakika sürdüğünü yazar.
// Kullanım: node tools/denge.mjs [saat] [hangi katmanda volkan patlatılsın, b10 = basınç 10 olunca]     örnek: node tools/denge.mjs 6     node tools/denge.mjs 10 6
// uzun denemeyi parçalara bölmek için: KAYIT=a.json kaldığı yerden başlar, YAZ=b.json sonunda yazar.   NOVA=1: süpernova açılınca yapar, evreni sırayla seçer
import fs from 'node:fs';
const src = (process.env.SRC || new URL('../oyun/src', import.meta.url).href), hours = +(process.argv[2] || 5), wall = /^b\d+$/.test(process.argv[3] || '') ? +process.argv[3].slice(1) : 0, pr = +(process.argv[3] || 0) || 0, pilot = process.argv[4] === 'otopilot';
// üçüncü değer 'otopilot': ilk robottan sonra kimse dokunmaz, oyun kendi kendine oynar     örnek: node tools/denge.mjs 6 0 otopilot
const { createGame } = await import(src + '/game.js'); const { createSim } = await import(src + '/field/sim.js'); const C = await import(src + '/config.js'); const { unit, fmtLg } = await import(src + '/numbers.js').then(m => m, () => ({})), lg = Math.log10;
let sd = 5; const rng = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }; Math.random = rng;
const nop = () => {}, N = () => new Proxy({}, { get: (t, k) => t[k] ?? (t[k] = nop) });
const world = { crane: N(), refinery: N(), belt: N(), hopper: N(), robots: N(), miner: N(), chest: N(), setTheme: nop, setAnger: nop, setFrost: nop, setLavaLevel: nop, shake: nop, descend: cb => cb(), eruptFinale: cb => cb() };
const fx = new Proxy({ stream: (a, b, c, n, o) => { for (let i = 0; i < n; i++) o.onEach?.(); return 0; }, vein: N(), chest: N(), magnet: N() }, { get: (t, k) => t[k] ?? nop });
const s = createSim(7), field = { setLayer: (i, r = 1) => s.rebuild((C.hillOf || C.lookOf)(i), r), dig: s.dig, suck: s.suck, blast: s.blast, takeAnywhere: s.takeAnywhere, heightAt: s.heightAt, topPoint: s.topPoint, randomPoint: s.randomPoint, edgePoint: s.edgePoint, get remaining() { return s.remaining; }, pickColor: () => '#fff' };
const audio = new Proxy({}, { get: () => nop });
let T = Date.now(), ults = 0, ultR = 0; const took = []; // the share of the mound that every tornado took
const g = createGame({ world, fx, field, audio, rng, headless: true, now: () => T }); if (process.env.KAYIT) { const k = JSON.parse(fs.readFileSync(process.env.KAYIT, 'utf8')); T = k.t; g.load(k); } g.start(); const st = g.state, dt = 1 / 20, F = C.POS.field;
let tx = 0, tz = 0, mode = 'dig', skill = 0.85, target = 1, t = 0, lastL = -1, tL = 0;
function log() {
  if (st.layer !== lastL) { console.log(`t=${(t / 60).toFixed(0)}m run${st.runs} -> L${st.layer + 1} ${C.layerAt?.(st.layer).name ?? ''} prev ${((t - tL) / 60).toFixed(1)}m earned 1e${(g.debug.L.lgEarned ?? lg(g.debug.L.earned)).toFixed(1)} basınç ${st.pressure ?? '-'} drop ${st.drop ?? 1} up ${Object.values(st.upgrades).map(u => u.level).join('/')} ess ${st.essence.toExponential(1)}+${st.essenceGain.toExponential(1)} might ${st.tree.might.level} chests ${g.debug.L.chests ?? '-'} daily ${g.debug.L.dailies ?? '-'}`); lastL = st.layer; tL = t; }
}
// the tree: always the cheapest node, a little keener on plain money
function grow() { for (let k = 0; k < 400; k++) { let id = null, bc = Infinity; for (const q in st.tree) if (st.tree[q].can) { const c = st.tree[q].lgCost - (q === 'might' ? .5 : 0); if (c < bc) { bc = c; id = q; } } if (!id || !g.actions.buyTree(id, 1)) break; } }
while (t < hours * 3600) {
  t += dt; T += dt * 1000;
  if (st.ult?.ready && st.phase === 'play' && g.debug.field?.remaining !== 0) { g.actions.ult(); ults++; ultR = field.remaining; took.push([st.layer + 1, 0]); }
  if (st.ult?.on && took.length && st.layer + 1 === took[took.length - 1][0]) took[took.length - 1][1] = Math.max(0, ultR - field.remaining);
  if (pilot && st.autoReady) { st.settings.auto = true; g.pointer.down = false; if (st.phase === 'done' && g.debug.L.wins === 1 && st.layer === C.HEART) g.actions.nextLayer(); g.update(dt); log(); continue; }
  if (t % 0.5 < dt) {
    const U = st.upgrades, purse = lg(Math.max(st.money, 1e-9)) + (unit?.U || 0), open = Object.values(U).filter(x => x.open !== false), low = Math.min(...open.map(x => x.lgCost ?? lg(x.cost)));
    for (const id of ['armor', 'scoop', 'refinery', 'robots', 'belt', 'crane', 'storm', 'vein', 'focus', 'luck']) { const u = U[id]; if (!u?.can || u.open === false) continue; const c = u.lgCost ?? lg(u.cost); if (purse - c > 3 && C.levelsFor) { const n = C.levelsFor(C.UPGRADES.find(q => q.id === id), u.level, purse - 1.5); if (n > 1) { g.actions.buy(id, n); continue; } } if (id === 'armor' ? (st.armorNeed || c < low + .18) : c < low + (u.open && C.UPGRADES.find(q => q.id === id).opens ? .1 : .48)) g.actions.buy(id, 1); }
    grow(); if (st.erupting) g.actions.skill('frost'); if (st.fill < .1) g.actions.skill('magnet'); g.actions.skill('dynamite');
  }
  if (st.phase === 'done' || (st.cleared && st.phase === 'play' && !st.armorNeed)) g.actions.nextLayer();
  const p = g.pointer;
  if (mode === 'dig') { if (st.fill < 0.02 && !p.down) { const v = g.debug.chest?.on ? g.debug.chest : g.debug.vein.on ? g.debug.vein : field.randomPoint(.3); tx = v.x; tz = v.z; target = rng() < skill * .5 ? .95 : .85 + rng() * .1; }
    p.x = tx; p.z = tz; p.down = true; if (st.fill >= target || st.heat > .85 || st.danger) { mode = 'go'; p.down = false; } if (st.fill < .05 && st.digging === false && rng() < dt * .4) { const v = field.topPoint(); tx = v.x; tz = v.z; } }
  else { p.down = false; p.x = C.POS.hopper.x; p.z = C.POS.hopper.z; if (st.load <= 0) { mode = 'dig'; } }
  g.update(dt);
  log();
  if (process.env.NOVA && st.phase === 'play' && st.nova.open && st.pressure >= (wall || 12)) { const was = st.nova; console.log(`SÜPERNOVA t=${(t / 60).toFixed(0)}m rekor ${st.bestLayer + 1} kazanç x10^${was.gain.toFixed(2)}`); g.actions.supernova(); while (st.phase !== 'play') { g.update(dt); t += dt; T += dt * 1000; } console.log(`  ${st.nova.name}: ${st.nova.laws.map(l => l.id).join(' + ')} toz x10^${st.nova.dust.toFixed(2)} sıradaki ${st.nova.at}`); lastL = -1; tL = t; continue; }
  if (st.phase === 'play' && (wall ? st.pressure >= wall && st.layer >= st.bestLayer && st.progress > .02 : pr && st.layer + 1 >= pr)) { grow(); g.actions.prestige(); grow(); }
}
if (took.length) { const a = took.map(q => q[1]).sort((x, y) => x - y), pc = v => "%" + (v * 100).toFixed(0); console.log("hortumun yığından aldığı pay: orta", pc(a[a.length >> 1]), "en çok", pc(a[a.length - 1]), process.env.PAY ? took.map(q => q[0] + ":" + pc(q[1])).join(" ") : ""); }
if (g.debug.by) { const sum = Object.values(g.debug.by).reduce((a, b) => a + b, 0); console.log("kazancın payları:", Object.entries(g.debug.by).map(([k, v]) => k + " %" + (v / sum * 100).toFixed(1)).join(", ")); }
console.log("hortum", ults, "en iyi", g.debug.L.ultBest, "son", st.ult.n); console.log('end layer', st.layer + 1, 'progress', st.progress.toFixed(2), 'since', ((t - tL) / 60).toFixed(0), 'min', JSON.stringify(st.daily));
if (process.env.YAZ) fs.writeFileSync(process.env.YAZ, JSON.stringify(g.getSnapshot()));
