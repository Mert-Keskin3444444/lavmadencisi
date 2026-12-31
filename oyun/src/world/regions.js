import * as T from 'three';
import { ss, lerp } from './util.js';
import { placeOf } from './themes.js';
import { ST } from './regions/stage.js';
import { Kit, sceneryMaterial, veilMaterial, uVeil } from './regions/kit.js';
import { createSky, uSky } from './regions/sky.js';
import { createWeather } from './regions/weather.js';
import { LOOKS } from './regions/looks.js';
import { SCENES } from './regions/scenes.js';
import { deepScene, deepLook, forget, Patch } from './regions/deep.js';
import { coated } from '../deep.js';

// Every place of the mine: scenery, sky behind the broken wall, kind of lake, weather and moving light.
// Below layer 100 the places are put together from the number of the layer, see regions/deep.js.
// Scenery is built in idle slices before it is needed, shaders of the next place are compiled in the background; at any time only one place is drawn.
export function createRegions(scene, { terrain, lava, atmos, themes }) {
  const mat = sceneryMaterial(), vm = veilMaterial(), sky = createSky(scene), wx = createWeather(scene), empty = new T.BufferGeometry(); empty.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0], 3)); empty.setDrawRange(0, 0);
  const add = (m, order) => { const o = new T.Mesh(empty, m); o.frustumCulled = false; o.matrixAutoUpdate = false; o.renderOrder = order; o.visible = false; scene.add(o); return o; };
  const land = add(mat, 3.5), veil = add(vm, 5.5), falls = add(lava.fallMat, 3.6), next = [add(mat, 3.5), add(vm, 5.5), add(lava.fallMat, 3.6)]; land.receiveShadow = next[0].receiveShadow = true; next.forEach((o) => { o.userData.noWarm = true; });
  const plain = add(lava.lakeMat(0), 2); // keeps the lava shader compiled whatever fills the lake
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let q = 'high', layer = -1, look = LOOKS[0], lit = false, R = null, cam = null, rt = null, calm = reduced, narrow = -1, grow = 1, open = 0, wait = 0, flashT = 3, flashK = 0, flashA = 9, clock = 0, upload = 0;

  // ---------- geometry ----------
  const made = new Map(), jobs = []; let newer = false; // layer -> { land, veil, falls }
  const finish = (n, K) => { const o = { land: K.mesh(), veil: K.veil(), falls: K.fallMesh(), fresh: true }; made.set(n, o); newer = true; if (made.size > 5) for (const [k, v] of made) if (k !== layer && k !== n && k !== layer + 1 && k) { v.land?.dispose(); v.veil?.dispose(); v.falls?.dispose(); made.delete(k); break; } return o; };
  const job = (n) => { let j = jobs.find((k) => k.n === n); if (!j) { const K = coated(n) ? new Patch(terrain.gridH, n) : new Kit(terrain.gridH, n); j = { n, K, it: coated(n) ? deepScene(K, n) : SCENES[placeOf(n)]?.(K, K.r, K.v, n) }; jobs.push(j); } return j; };
  const end = (j) => { jobs.splice(jobs.indexOf(j), 1); return finish(j.n, j.K); };
  const now = (n) => { if (made.has(n)) return made.get(n); const j = job(n); if (j.it) while (!j.it.next().done); return end(j); };
  const idle = globalThis.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 900 }) : (f) => setTimeout(() => f({ timeRemaining: () => 5 }), 40); let busy = false;
  const work = (d) => { busy = false; const j = jobs[0]; if (!j) return; const t = performance.now(); do { if (!j.it || j.it.next().done) { end(j); break; } } while (d.timeRemaining() > 4 && performance.now() - t < 6); pump(); };
  const pump = () => { if (!busy && jobs.length) { busy = true; idle(work); } };

  // ---------- shaders of a sky or a lake, compiled without stopping the picture ----------
  const ready = new Set(), pending = [], dummy = new T.Mesh(empty, null), mode = () => (rt ? 'hdr' : 'direct'); dummy.frustumCulled = false; let boot = true;
  const stages = {}, stage = (k) => (stages[k] ||= (() => { const s = new T.Scene(), l = new T.DirectionalLight('#fff', 1); l.castShadow = k === 'hdr'; s.add(l, new T.HemisphereLight('#fff', '#fff', 1)); return s; })());
  const compile = (m, k = mode()) => {
    const key = m.uuid + k; if (ready.has(key) || pending.some((p) => p.key === key)) return; if (!R || (k === 'hdr' && !rt)) return; const old = new Set(R.info.programs), t = R.getRenderTarget(), sh = R.shadowMap.enabled;
    const s = stage(k); s.background = scene.background; s.fog = scene.fog; s.environment = scene.environment; R.setRenderTarget(k === 'hdr' ? rt : null); R.shadowMap.enabled = k === 'hdr'; dummy.material = m; R.compile(dummy, cam, s); R.setRenderTarget(t); R.shadowMap.enabled = sh;
    pending.push({ key, list: R.info.programs.filter((p) => !old.has(p)), t: 0 });
  };
  const has = (m) => boot || ready.has(m.uuid + mode());
  lava.lake.onBeforeRender = (r, s, c) => { R = r; cam = c; rt = r.getRenderTarget(); };

  const lookAt = (n) => (coated(n) ? deepLook(n) : LOOKS[placeOf(n)]);
  const skyMat = (l) => (l.sky ? sky.of(l.sky) : null), lakeMat = (l) => lava.lakeMat(l.lake || 0);
  const range = () => { const g = land.geometry, v = veil.geometry, low = q === 'low'; if (g !== empty) g.setDrawRange(0, low ? g.userData.core : Infinity); if (v !== empty) { const n = v.index.count, s = v.userData.small; v.setDrawRange(0, low ? s : q === 'medium' ? s + Math.floor((n - s) / 6 * .6) * 6 : Infinity); } };
  const show = () => { land.visible = land.geometry !== empty; veil.visible = veil.geometry !== empty && (q !== 'low' || veil.geometry.userData.small > 0); falls.visible = falls.geometry !== empty; };
  function dress() { // sky and lake wait for their shaders
    const s = skyMat(look), l = lakeMat(look); let w = 0;
    if (s) { if (has(s)) { sky.mesh.material = s; sky.mesh.visible = true; } else { compile(s); w = 1; sky.mesh.visible = false; } } else sky.mesh.visible = false;
    if (has(l)) lava.lake.material = l; else { compile(l); w = 1; lava.lake.material = lava.lakeMat(0); }
    wait = w;
  }
  const api = {
    setTheme(n, instant) {
      const same = n === layer; layer = n; look = lookAt(n); const L = look, o = now(n);
      land.geometry = o.land || empty; veil.geometry = o.veil || empty; falls.geometry = o.falls || empty; o.fresh = false; next.forEach((m) => { m.visible = false; m.geometry = empty; }); upload = 0; range(); show();
      if (L.open) ST.uOpen.value.set(...L.open); ST.uRockS.value.set(...(L.rocks || [1, 1, 1])); ST.uCryS.value.set(...(L.cry || [1, 1, 1])); ST.uSurf.value.set(...(L.surf || [0, 0, 0, 1])); ST.uFallIce.value = L.ice ? 1 : 0; ST.uVar.value = n % 10; ST.uSeed.value = n % 97;
      const f = L.falls || [1, 1, 1]; lava.falls.forEach((m, i) => { m.visible = !!f[i]; }); ST.uFallG.value = f[0] || f[1] ? 1 : 0;
      atmos.set(L.bank ?? .5, L.ray ?? .5, !!instant); wx.set(typeof L.wx === 'function' ? L.wx(n % 10) : L.wx, !!instant); narrow = -1;
      if (!(same && open >= 1)) { grow = instant ? 1.2 : 0; open = instant ? 1 : 0; } ST.uGrow.value = grow; ST.uOpenK.value = L.open ? open : 0; themes.fx.beat = themes.fx.flash = ST.uBeat.value = ST.uFlash.value = 0; flashT = 2.2; flashA = 9;
      dress(); if (!boot) lit = false;
    },
    // builds the scenery of a layer in idle time and compiles its shaders; call it any time before setTheme(layer)
    prepare(n) { if (!(n >= 0)) return; const L = lookAt(n); if (!made.has(n)) { job(n); pump(); } if (L.sky) compile(skyMat(L)); compile(lakeMat(L)); },
    // everything that was built belongs to the old universe; call setTheme afterwards
    renew() { forget(); jobs.length = 0; for (const [k, v] of made) { if (k !== layer) { v.land?.dispose(); v.veil?.dispose(); v.falls?.dispose(); } made.delete(k); } layer = -1; },
    setQuality(n) { q = n; wx.setQuality(n); range(); show(); },
    setCalm(on) { calm = on || reduced; wx.setCalm(calm); },
    warm(on) { if (on) { land.visible = veil.visible = falls.visible = sky.mesh.visible = wx.mesh.visible = plain.visible = true; } else { boot = false; ready.add(lava.lakeMat(0).uuid + mode()); ready.add(lava.lake.material.uuid + mode()); if (look.sky) ready.add(sky.mesh.material.uuid + mode()); wx.mesh.visible = !!look.wx; plain.visible = false; sky.mesh.visible = !!look.sky; show(); } },
    onThunder: null, // called with 0..1 at every flash of lightning
    get place() { return placeOf(Math.max(0, layer)); },
    update(dt, t) {
      clock += dt; if (layer < 0) return;
      if (R && !lit && clock > 1.2) { lit = true; api.prepare(layer + 1); if (layer > 1) api.prepare(0); }
      for (let i = pending.length - 1; i >= 0; i--) { const p = pending[i]; p.t += dt; if (p.t > .05 && (p.t > 12 || p.list.every((k) => k.isReady()))) { for (const k of p.list) { k.getUniforms(); k.getAttributes(); } ready.add(p.key); pending.splice(i, 1); } }
      if (wait) dress();
      // one frame with nothing drawn sends the buffers of the next place to the graphics card
      if (upload === 1) { next.forEach((m) => { m.visible = false; m.geometry = empty; }); upload = 0; } else if (newer) { newer = false; for (const [n, o] of made) if (o.fresh && n !== layer) { newer = true; o.fresh = false; [o.land, o.veil, o.falls].forEach((g, i) => { if (g) { g.setDrawRange(0, 0); next[i].geometry = g; next[i].visible = true; } }); upload = 1; break; } }
      if (grow < 1.2) { grow = Math.min(1.2, grow + dt / 1.5); ST.uGrow.value = grow; } uVeil.value = ss(.35, 1.1, grow);
      if (open < 1 && !(wait && look.sky)) { open = Math.min(1, open + dt / 1.7); ST.uOpenK.value = look.open ? open : 0; }
      const a = cam?.aspect || 1.6; if (a !== narrow) { narrow = a; const n = 1 - ss(.55, 1.75, a), h = look.hero || [6.5, 0, 1.5]; ST.uHero.value.set(h[0] * n, h[1] * n, h[2] * n); uSky.uHx.value = (look.px || 0) + (look.hx ?? 13) * n; ST.uHor.value = lerp(look.hor ?? -6, look.horN ?? -13, n); wx.aspect(a); }
      if (look.beat) { const k = (t * .82) % 1, l = k < .16 ? Math.sin(k / .16 * Math.PI) : k > .22 && k < .42 ? Math.sin((k - .22) / .2 * Math.PI) * .62 : 0; ST.uBeat.value = l * look.beat * (calm ? .4 : 1); themes.fx.beat = ST.uBeat.value * .55; }
      if (look.storm) { flashT -= dt; if (flashT <= 0) { flashT = 3.4 + 4.6 * Math.random(); flashK = .6 + .4 * Math.random(); flashA = 0; ST.uSeed.value = (ST.uSeed.value + 1) % 97; api.onThunder?.(flashK); } flashA += dt; const e = flashA < .06 ? flashA / .06 : Math.exp(-(flashA - .06) * 5) * (flashA > .2 && flashA < .5 && !calm ? 1 + .9 * Math.sin((flashA - .2) / .3 * Math.PI) : 1); ST.uFlash.value = flashA > 2 ? 0 : e * flashK * (calm ? .3 : 1) * look.storm; themes.fx.flash = ST.uFlash.value * .8; }
      wx.update(dt); atmos.update(dt);
    },
  };
  return api;
}
