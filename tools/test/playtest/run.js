// NODE_PATH=$(npm root -g) node tools/test/playtest/run.js [t]  : ten minutes of a new player through the real page
const { open, autoplay } = require('./h.js');
(async () => { const T = process.argv[2] === 't', g = await open(T ? { w: 390, h: 844, touch: true } : {}), o = '/tmp/pt/r' + (T ? 'm' : 'd'), L = async n => console.log(n, JSON.stringify(await g.info()));
  await autoplay(g); await g.ev(() => bot.btn('Oyna')); await g.p.waitForTimeout(600);
  const until = async (n, sec, f) => { const ok = await g.p.evaluate(`auto(${sec}, ${f})`); await g.shot(`${o}-${n}.png`); await L(n + (ok ? '' : ' (not reached)')); };
  await until('vein', 60, 's => bot.lastTut === "Parlayan damar"');
  await until('anger', 140, 's => bot.lastTut === "Volkan kızıyor"');
  await until('erupt', 40, 's => s.erupting && s.eruptLeft < 11.5');
  await until('bombs', 6, 's => bot.G.hazards.filter(h => h.on).length >= 2');
  await until('after', 20, 's => !s.erupting');
  await until('half', 200, 's => s.progress > 0.5');
  await until('robot', 120, 's => bot.G.robots.some(r => r.down)');
  await until('late', 200, 's => s.progress > 0.9');
  await until('last', 200, 's => s.progress > 0.975');
  await until('done', 200, 's => s.phase === "done"');
  await g.ev(() => bot.step(1.7)); await g.p.waitForTimeout(400); await g.shot(o + '-dialog.png'); await L('dialog');
  console.log(JSON.stringify(await g.ev(() => ({ tuts: bot.tuts, taps: bot.taps, fixes: bot.fixes, rf: bot.G.L.robotFixes, L: bot.G.L }))));
  await g.close(); })();
