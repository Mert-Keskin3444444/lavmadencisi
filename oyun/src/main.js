import * as T from 'three';
import { createWorld, litMaterial } from './world.js';
import { createFX } from './fx.js';
import { createField } from './field.js';
import { createAudio } from './audio.js';
import { createUI } from './ui.js';
import { createGame } from './game.js';
import { readSave, writeSave } from './save.js';
import { POS } from './config.js';
import { createRank } from './rank.js';
import { startLive } from './live.js';
import { createAdapter } from './quality.js';
import { NEWS, newsLang, newsSeen, newsUnseen } from './news.js';
import { resumed, startUpdates } from './update.js';

window.__lmStarted = true; // index.html watches for this: without it the files never arrived
const $ = id => document.getElementById(id);
const canvas = $('c'), boot = $('boot');
const stage = k => { $('bootBar').style.transform = `scaleX(${k})`; return new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; requestAnimationFrame(() => c.port2.postMessage(0)); setTimeout(r, 120); }); };
const TIERS = ['low', 'medium', 'high', 'ultra'], DPR = { low: 1, medium: 1.5, high: 1.5, ultra: 2 };
// most pixels a tier may draw, whatever the screen: a 4K panel on an integrated GPU must not cost four times a laptop screen
const MPX = { low: 1.1e6, medium: 1.5e6, high: 2.3e6, ultra: 5e6 };

function firstTier(renderer) {
  const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '');
  if (/nvidia|geforce|quadro|radeon (rx|pro)|apple m\d|arc\W+a\d/i.test(gpu)) MPX.high = 3.9e6;
  if (/swiftshader|llvmpipe|software|basic render/i.test(gpu)) return 'low';
  if (matchMedia('(pointer:coarse)').matches) return 'medium';
  return 'high';
}

// a throwaway canvas, so that a refusal can be told apart from any other failure
function webgl2() { try { const g = document.createElement('canvas').getContext('webgl2'); g?.getExtension('WEBGL_lose_context')?.loseContext(); return !!g; } catch { return false; } }

async function main() {
  await window.lmKopru; // framed by another site: the save may still be on its way from the old address (tasi.js)
  const saved = readSave(), hot = window.claude?.hot;
  const want = saved?.settings?.quality ?? 'auto';
  await stage(0.15);
  const coarse = matchMedia('(pointer:coarse)').matches;
  if (!canvas.getContext || !webgl2()) throw Object.assign(new Error('WebGL 2 is not available'), { no3d: true });
  const renderer = new T.WebGLRenderer({ canvas, antialias: want === 'low' || coarse, powerPreference: 'high-performance', stencil: false });
  let tier = TIERS.includes(want) ? want : firstTier(renderer), auto = want === 'auto', scale = 1;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(POS.camera.fov, innerWidth / innerHeight, 0.1, 200);
  const world = createWorld({ renderer, scene, camera, quality: tier });
  await stage(0.45);
  const fx = createFX({ scene, camera, quality: tier });
  await stage(0.6);
  const field = createField({ scene, quality: tier, litMaterial, seed: 7 });
  await stage(0.7);
  const audio = createAudio();
  const game = createGame({ world, fx, field, audio });
  const state = game.state;
  world.actors.attach(game.debug.ev.view, (x, z) => Math.max(0, field.heightAt(x, z)));
  world.bosses.attach(game.debug.ev.view, (x, z) => Math.max(0, field.heightAt(x, z)));
  game.loadView = field.createLoad(world.crane.bucket);
  world.attachField?.(field);
  world.regions.onThunder = k => { if (state.phase !== 'title') audio.sfx('bomb', { v: 0.1 + 0.16 * k, pitch: 0.42 + 0.1 * k, pan: -0.3 }); };
  fx.setHeightFn((x, z) => Math.max(field.heightAt(x, z), world.heightAt(x, z)));

  const v = new T.Vector3(), out = { x: 0, y: 0 };
  const project = (x, y, z, o = out) => { v.set(x, y, z).project(camera); o.x = (v.x + 1) * 0.5 * innerWidth; o.y = (1 - v.y) * 0.5 * innerHeight; return o; };
  game.project = (x, y, z) => project(x, y, z); game.aspect = () => innerWidth / innerHeight;
  state.hopperScreen = { x: 0, y: 0 };

  const ratio = () => Math.min(devicePixelRatio || 1, DPR[tier], Math.sqrt(MPX[tier] / (innerWidth * innerHeight))) * scale;
  const resize = () => world.resize(innerWidth, innerHeight, ratio());
  const setTier = (q, k = 1) => { const same = q === tier; if (same && k === scale) return; tier = q; scale = k; if (!same) { world.setQuality(q); fx.setQuality(q); field.setQuality(q); } resize(); };
  const makeAdapter = q => createAdapter({ tier: q, apply: setTier, ready: world.ready, prepare: q => { world.prepare(q); } });
  let adapter = makeAdapter(tier);
  // a tier chosen by hand is compiled first and switched to when ready
  game.onSetting = (k, val) => { if (k !== 'quality') return; auto = val === 'auto'; const q = auto ? firstTier(renderer) : val; adapter = makeAdapter(q); world.prepare(q).then(() => { if ((auto ? firstTier(renderer) : state.settings.quality) === q) setTier(q); adapter.pause(1); }); };

  const rank = createRank({ getScore: () => { const s = game.getSnapshot(); return { earned: s.life.earned, lg: s.life.lgEarned, play: s.life.playTime, best: s.bestWin, layer: s.bestLayer }; } });
  const ui = createUI({ root: $('ui'), actions: game.actions, getState: () => state, rank });
  game.ui = ui;

  const start = data => {
    game.load(data?.save ?? data ?? saved);
    if (data?.save) playing = true;
  };
  let playing = false;
  if (hot?.ready) { hot.snapshot?.(() => ({ save: game.getSnapshot() })); await new Promise(r => { const g = setTimeout(r, 400); hot.ready(d => { clearTimeout(g); start(d?.save ? d : saved); r(); }); }); }
  else start(hot?.data?.save ? hot.data : saved);
  const back = !playing && resumed(); // reopened by a live update, in the middle of a game
  resize();
  await stage(0.75);
  await world.warmup(k => { $('bootBar').style.transform = `scaleX(${0.75 + 0.22 * k})`; });
  if (auto) { // how long does one full frame really take here? (the read-back waits for the GPU)
    const gl = renderer.getContext(), px = new Uint8Array(4), shot = () => { world.render(0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
    shot(); shot(); const a = performance.now(); shot(); const b = performance.now(); shot(); adapter.boot(Math.min(b - a, performance.now() - b));
  }
  await stage(1);

  const ray = new T.Raycaster(), ndc = new T.Vector2();
  let mx = innerWidth / 2, my = innerHeight / 2, holdId = null, lift = 0, planeY = null;
  // distance along the view ray to the mound, else to the lava plane; hitMound tells which
  let hitMound = false;
  const cast = sy => {
    ndc.set(mx / innerWidth * 2 - 1, 1 - sy / innerHeight * 2); ray.setFromCamera(ndc, camera); hitMound = false;
    const o = ray.ray.origin, d = ray.ray.direction; if (d.y > -0.05) return -1;
    let lo = (5 - o.y) / d.y, end = -o.y / d.y, h = end;
    const dt = 0.14 / -d.y, under = k => o.y + d.y * k <= field.heightAt(o.x + d.x * k, o.z + d.z * k);
    for (let k = lo; k < end; k += dt) if (under(k)) { lo = Math.max(lo, k - dt); h = k; for (let i = 0; i < 5; i++) { const m = (lo + h) / 2; if (under(m)) h = m; else lo = m; } hitMound = o.y + d.y * h > 0.25; break; }
    return h;
  };
  // the funnel stands above the lava plane, so aiming at it must count as being over it
  const overHopper = (sy, r) => { cast(sy); const H = POS.hopper, o = ray.ray.origin, d = ray.ray.direction, k = (H.y - o.y) / d.y; return Math.hypot(o.x + d.x * k - H.x, o.z + d.z * k - H.z) < r; };
  let restX = -99, restY = -99;
  const aim = () => {
    if (world.cinematic) return; // the camera is somewhere else, the pointer means nothing now
    if (holdId === null && Math.abs(mx - restX) + Math.abs(my - restY) < 7) return; // after letting go the scoop waits where it was, although the hole under the pointer is deeper now
    restX = -99;
    if (overHopper(my, 2) || (lift && overHopper(my - lift, 2))) { game.pointer.x = POS.hopper.x; game.pointer.z = POS.hopper.z; return; }
    const vn = game.debug.vein;
    if (vn.on && (planeY === null || holdId === null)) { // the beam may stand on the far slope where no ray can land: pointing at its foot is enough
      const p = project(vn.x, vn.y + 0.2, vn.z); if (Math.hypot(p.x - mx, p.y - my + lift) < 30) { game.pointer.x = vn.x; game.pointer.z = vn.z; planeY = vn.y; return; }
    }
    let h = cast(my - lift); if (h < 0) return;
    if (!hitMound && planeY === null) { const k = cast(my - lift + 16); if (hitMound) h = k; else cast(my - lift); } // forgive a near miss over the crest
    const o = ray.ray.origin, d = ray.ray.direction;
    // while the button is held the target stays on one level: digging lowers the ground under the ray and would drag the scoop away
    if (holdId !== null && planeY !== null) h = (planeY - o.y) / d.y; else planeY = hitMound ? o.y + d.y * h : null;
    game.pointer.x = o.x + d.x * h; game.pointer.z = o.z + d.z * h;
  };
  // a finger works a little below the scoop so it does not hide it; less near the crest, so a press on the mound always digs the mound
  const fingerLift = () => { let m = 0; cast(my); if (!hitMound) return 0; while (m < 110) { cast(my - m - 5); if (!hitMound) break; m += 5; } return Math.min(62, m * 0.6); };
  const move = e => { mx = e.clientX; my = e.clientY; game.pointer.moves++; world.setPointer(mx / innerWidth * 2 - 1, my / innerHeight * 2 - 1); };
  let presses = 0; const dig = touch => { if (touch) lift = fingerLift(); planeY = null; restX = -99; const id = holdId; holdId = null; aim(); holdId = id; game.pointer.down = true; game.pointer.active = true; };
  canvas.addEventListener('pointerdown', e => {
    if (holdId !== null && e.pointerId !== holdId && e.pointerType === 'touch') { game.tapScreen(e.clientX, e.clientY, 40); return; } // the second finger may catch the phoenix or the sleeping robot while the first one digs
    if (holdId !== null || e.button > 0 || world.cinematic) return; audio.unlock(); holdId = e.pointerId; try { canvas.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ } lift = 0; move(e); const touch = e.pointerType === 'touch', n = ++presses;
    if (game.tapScreen(mx, my, touch ? 40 : 30)) setTimeout(() => { if (holdId !== null && n === presses && !world.cinematic) dig(touch); }, 260); else dig(touch); }); // a press that hits the phoenix over the hill digs too, if it is held
  addEventListener('pointermove', e => { if (holdId === null ? e.pointerType !== 'touch' : e.pointerId === holdId) move(e); });
  const up = e => { if (e.pointerId === holdId) { holdId = null; restX = mx; restY = my; game.pointer.down = false; } };
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, up);
  const drop = () => { holdId = null; game.pointer.down = false; };
  addEventListener('blur', drop); canvas.addEventListener('lostpointercapture', up);
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('pointerdown', () => audio.unlock(), true); addEventListener('keydown', () => audio.unlock(), true);
  addEventListener('resize', () => { resize(); adapter.pause(0.5); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { drop(); fx.flush?.(); audio.suspend(); } else { if (!inAd) audio.resume(); last = performance.now(); adapter.pause(1); } });
  // the graphics card can drop the picture (long sleep, driver reset, low memory): save, say so, and offer a fresh start
  let fault = null;
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault(); game.actions.pause(true); if (fault) return;
    fault = document.createElement('div'); fault.className = 'fault'; fault.setAttribute('role', 'alert');
    const p = document.createElement('p'), b = document.createElement('button'); p.textContent = 'Ekran kartı takıldı, görüntü gitti. İlerlemen kayıtlı, oyunu yeniden aç, devam et.'; b.type = 'button'; b.textContent = 'Yeniden aç'; b.onclick = () => location.reload();
    fault.append(p, b); document.body.append(fault); b.focus();
  });
  canvas.addEventListener('webglcontextrestored', () => { fault?.remove(); fault = null; resize(); game.actions.pause(false); });

  // Portal builds (tools/gamemonetize.mjs) define window.PORTAL before this module; on our own site it is absent and nothing changes.
  // Ads only at natural breaks: after Play, on reaching a new layer and after a volcano restart.
  const portal = window.PORTAL; let inAd = false, adGuard = 0, place = '';
  const adEnd = () => { clearTimeout(adGuard); if (!inAd) return; inAd = false; audio.resume(); last = performance.now(); adapter.pause(1); };
  portal?.bind({ pause() { inAd = true; drop(); audio.suspend(); clearTimeout(adGuard); adGuard = setTimeout(adEnd, 120000); }, resume: adEnd });
  const adBreak = () => { const p = state.runs + '/' + state.layer; if (!portal || state.phase !== 'play' || p === place) return; place = p; portal.adBreak(); };

  // A new version was published and is already downloaded: reopen the game when nothing would be lost by it.
  let leaving = false;
  startUpdates({
    ready(waited) {
      if (document.hidden || inAd || fault || state.phase === 'cinematic' || ui.isBlocking()) return false;
      if (state.phase === 'title' || waited > 180000) return true;
      return !state.erupting && !state.boss && !state.boost && !state.bird && !state.ult.on && !(state.frost > 0) && (!game.pointer.down || waited > 8000);
    },
    save() { return state.phase === 'title' || writeSave(game.getSnapshot()); },
    playing: () => state.phase !== 'title',
    calm: () => !!state.settings.reducedMotion,
    leaving() { // the volcano blows, then the lava rises over the screen
      leaving = true; drop(); if (state.settings.reducedMotion) return;
      audio.sfx('prestige', { v: 0.9 }); audio.sfx('dynamite', { v: 0.8, pitch: 0.8 });
      const F = POS.field; fx.explode(F.cx, 2.5, F.cz, 4); fx.explode(F.cx + 3.5, 2, F.cz + 2, 3); fx.explode(F.cx - 3.5, 2, F.cz + 2, 3); if (state.settings.shake) world.shake(1);
    },
  });

  startLive(() => state.phase !== 'title', () => state.bestLayer + 1);
  let last = performance.now(), t = 0, invited = false, mark = '';
  setInterval(() => {
    if (document.hidden || state.phase === 'title') return;
    const m = state.layer + '/' + game.getSnapshot().bestWin; if (mark && m !== mark) rank.submit(true); mark = m;
    rank.tick();
    if (!invited && !rank.state.name && state.phase === 'play' && state.layer > 0 && !state.erupting) { invited = true; ui.toast('Sıralamaya girmek ister misin? Üstteki kürsüye bas, ismini yaz', 'info'); }
  }, 5000);
  let calm = null;
  const step = (real, draw = true) => {
    const dt = game.flow(real); // slow motion stretches everything but the panels
    if (calm !== state.settings.reducedMotion) { calm = state.settings.reducedMotion; world.cam.setCalm(calm); world.crane.setCalm(calm); world.regions.setCalm(calm); world.bosses.setCalm(calm); world.space.setCalm(calm); }
    if (world.cinematic && game.pointer.down) drop();
    t += dt; aim();
    adBreak();
    const blocked = ui.isBlocking() || state.paused || inAd || leaving;
    if (blocked) game.hold(); else game.update(dt);
    if (!blocked) field.update(dt);
    if (!blocked || leaving) fx.update(dt, t);
    world.update(blocked ? dt * 0.35 : dt, t);
    const s = game.debug.scoop, r = project(s.x, s.y, s.z, state.scoopScreen); r.visible = state.phase === 'play';
    const cx = r.x, cy = r.y; project(s.x + 1.76, s.y, s.z); r.r = Math.hypot(out.x - cx, out.y - cy);
    project(POS.hopper.x, POS.hopper.y, POS.hopper.z, state.hopperScreen);
    world.hopper?.setReady?.(state.load > 0 && !game.pointer.down ? 1 : 0);
    ui.update(real);
    if (draw) world.render(dt);
  };
  const loop = now => {
    requestAnimationFrame(loop);
    const raw = (now - last) / 1000; last = now; if (raw <= 0) return;
    if (auto) { if (state.phase === 'cinematic' || world.cinematic) adapter.pause(0.5); adapter.frame(raw); state.fps = adapter.fps; }
    step(Math.min(raw, 0.05));
  };
  if (/[?&]test\b/.test(location.search)) window.__lm = { rank, game, world, field, fx, ui, audio, step, setTier, renderer, camera, manual: false, get adapter() { return adapter; }, get tier() { return [tier, scale]; }, pick(x, y) { const a = mx, b = my, l = lift, py = planeY, P = { ...game.pointer }; mx = x; my = y; lift = 0; planeY = null; const R = restX; restX = -99; aim(); restX = R; const r = { x: game.pointer.x, z: game.pointer.z }; mx = a; my = b; lift = l; planeY = py; Object.assign(game.pointer, P); return r; }, liftAt(x, y) { const a = mx, b = my; mx = x; my = y; const l = fingerLift(); mx = a; my = b; return l; } };
  const old = !!saved && (saved.runs > 0 || saved.runTime > 5);
  const tellNews = () => { if (old && newsUnseen() && !game.scene) ui.toast(`Oyun güncellendi: ${NEWS[0][newsLang()][0]}`, 'win'); newsSeen(); };
  // back from a live update: the lava drains away and the mine celebrates
  const arrive = () => {
    const fresh = newsUnseen(); newsSeen(); if (game.scene) return; // 2.0 opens with its own scene
    ui.banner('OYUN GÜNCELLENDİ!', 'Kaldığın yerden devam', 'win', 3.4);
    if (fresh) NEWS[0][newsLang()].slice(0, 3).forEach((s, i) => setTimeout(() => ui.toast(s, 'win'), 3500 + i * 500));
    if (state.settings.reducedMotion) return;
    setTimeout(() => {
      const F = POS.field; audio.sfx('survive'); fx.confetti(); fx.explode(F.cx, 3, F.cz, 3.4); fx.coinBurst({ x: F.cx, y: 3, z: F.cz }, 24); fx.coinBurst({ x: POS.hopper.x, y: POS.hopper.y + 1, z: POS.hopper.z }, 16);
      world.miner.cheer(); if (state.settings.shake) world.shake(0.7);
    }, 350);
  };
  if (playing) game.start();
  else if (back) { game.start(); arrive(); }
  else {
    const go = () => { audio.unlock(); game.start(); tellNews(); };
    if (/[?&]basla\b/.test(location.search)) go(); else ui.start(go); // ?basla: Play was already pressed on the site, a second Play only loses people
  }
  if (!/[?&]manual\b/.test(location.search)) requestAnimationFrame(loop);
  // the shaders of the lowest tier are compiled in the background, so a later drop never hitches
  if (auto && tier !== 'low') setTimeout(() => world.prepare('low'), 2500);
  boot.classList.add('off'); setTimeout(() => boot.remove(), 1000);
}

main().catch(e => {
  console.error(e);
  window.__lmFail?.(e?.no3d || /webgl/i.test(e?.message || '') ? '3d' : 'other');
});
