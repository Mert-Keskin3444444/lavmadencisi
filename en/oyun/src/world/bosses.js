import * as T from 'three';
import { U } from './lit.js';
import { clamp, damp, ss, lerp } from './util.js';
import { BOSSES, bossAt } from '../atlas.js';
import { Sculpt } from './bosses/kit.js';
import { CH, CLIPS, sample } from './bosses/moves.js';
import { bodyMaterial, veilMaterial, createSparks, createRays, createPool, createHalo } from './bosses/light.js';
import { BODIES } from './bosses/bodies.js';
import { dress } from './bosses/again.js';

// The guardians. Reads the `boss` part of the view object of events.js: { on, id, def, hp, hurt, act, dead, mode, move }; def = bossAt(layer), below layer 100 it carries stars and another coat.
// One skinned mesh per guardian plus shared light meshes; all of it is invisible outside a fight. The body is built when its layer is entered (prepare).
export const HOME = { x: -2.2, y: 0, z: -7.8 };
const NB = 64, SPOTS = 22, POOL = 120, MAX = SPOTS + POOL, RISE = 2.6, FALL = 2.6, SINK = .8, BREAK = 1.02;
// what comes out of the mouth: core colour, cloud colour, speed, size at the end, kind of the cloud
const BREATH = { freeze: ['#dffaff', '#5cc8ff', 15, 1.5, 3], gas: ['#d2ff5a', '#6a9a2a', 10, 2.1, 3], wind: ['#ffe9b8', '#c89a5a', 16, 1.8, 3], fire: ['#ffe27a', '#ff4a10', 17, 2.1, 0] };

export function createBosses(scene) {
  const u = { uBreak: { value: 0 }, uCrack: { value: .04 }, uDmg: { value: 0 }, uBlaze: { value: 0 }, uMelt: { value: -9 }, uHurt: { value: 0 }, uRimK: { value: 1 }, uVs: { value: .13 }, uK: { value: new Float32Array(12).fill(1) }, uGlow: { value: new T.Color('#ffb02e') }, uRim: { value: new T.Color('#88bbff') },
    uVeil: { value: 1 }, uRay: { value: 0 }, uHeart: { value: new T.Vector3() }, uBulge: { value: 0 }, uWave: { value: 0 }, uWaveK: { value: 1 }, uPool: { value: 0 }, uHalo: { value: 0 }, uRageK: { value: 0 } }, K = u.uK.value, heart = u.uHeart.value;
  const seedling = () => { const s = new Sculpt(1); s.bone('root', null, 0, 0, 0).on('root').box(.1, .1, .1, { c: '#000000' }, 0, 0, 0).veil(new T.PlaneGeometry(.1, .1), { c: '#000000' }); return s.build(4); };
  const nil = seedling(), { mat, depth } = bodyMaterial(u), bones = Array.from({ length: NB }, () => new T.Bone()), inv = bones.map(() => new T.Matrix4()), skel = new T.Skeleton(bones, inv), rig = new T.Object3D(); skel.computeBoneTexture();
  const skinned = (g, m) => { const o = new T.SkinnedMesh(g, m); o.bindMode = 'detached'; o.bind(skel, new T.Matrix4()); o.frustumCulled = false; o.boundingSphere = new T.Sphere(new T.Vector3(HOME.x, 4, HOME.z), 9); o.matrixAutoUpdate = false; o.visible = false; scene.add(o); return o; };
  const body = skinned(nil.body, mat), veil = skinned(nil.veil, veilMaterial(u)); body.castShadow = body.receiveShadow = true; body.customDepthMaterial = depth; veil.renderOrder = 4;
  const sp = createSparks(MAX), rays = createRays(22, u), pool = createPool(u), halo = createHalo(u); scene.add(sp.mesh, rays, pool, halo); pool.position.set(HOME.x, 0, HOME.z); pool.matrixAutoUpdate = halo.matrixAutoUpdate = false; pool.updateMatrix(); halo.position.set(HOME.x - .3, 5.6, HOME.z - 3.4); halo.scale.set(9.6, 7.6, 1); halo.rotation.set(-.42, .2, 0, 'YXZ'); halo.updateMatrix();
  const all = [body, veil, sp.mesh, rays, pool, halo];

  // ---------- the cast ----------
  const cache = new Map(); let id = '', cast = null,  soak = 0, q = 'high', calm = 1;
  // bones by name for the poses: armL is b.armL and b.L.arm, neck2 is b.neck[2], leg1L0 is b.L.leg[1][0], t13 is b.t[1][3]: nobody has to build a name during a frame
  function names(c) { const h = { L: {}, R: {} }; for (const b of c.bones) { const o = bones[c.idx[b.name]], m = /^([a-z]+?)(\d*)([LR]?)(\d*)$/.exec(b.name); h[b.name] = o; if (!m) continue; const t = m[3] ? h[m[3]] : h, [, n, i, S, j] = m; if (S && i && !j) t[n + i] = o; else if (S && i) ((t[n] ||= [])[i] ||= [])[j] = o; else if (S && j) (t[n] ||= [])[j] = o; else if (S) t[n] = o; else if (n === 't' && i.length === 2) ((t.t ||= [])[i[0]] ||= [])[i[1]] = o; else if (i) (t[n] ||= [])[+i] = o; } return h; }
  // which body: the guardian and, when it has come back, its coat and its stars
  const defOf = (B) => (typeof B === 'number' ? { ...BOSSES[((B % 10) + 10) % 10], id: ((B % 10) + 10) % 10, star: 0 } : B), keyOf = (B) => (B.star ? `${B.id}|${B.look}|${B.star}` : `${B.id}`);
  function* cook(B, i) {
    const D = BODIES[B.id], s = new Sculpt(77 + B.id * 131 + (B.star || 0) * 977), more = B.star ? dress(s, B) : null, slow = [], bake = s.bake.bind(s);
    // shaping writes the parts down, baking them is the heavy half: one part at a time, a few in every frame
    s.bake = (...a) => { slow.push([s.M[s.M.length - 1], s.soft, s.cur, a]); return s; }; const oven = function* () { const now = [s.M, s.soft, s.cur]; for (const [m, soft, cur, a] of slow) { s.M = [m]; s.soft = soft; s.cur = cur; bake(...a); yield; } slow.length = 0; [s.M, s.soft, s.cur] = now; };
    D.make(s, { rock: B.rock, dark: B.dark, glow: B.glow }); yield; yield* oven(); if (more) { more(D); yield; yield* oven(); } const c = yield* s.pack(D.cells || 60); Object.assign(c, { def: D, glow: new T.Color(B.star ? B.glow : D.glow || B.glow), rim: B.star ? new T.Color(B.rock).lerp(new T.Color(D.rim || '#88bbff'), .35) : new T.Color(D.rim || '#88bbff'), size: 1 + Math.min(.12, (B.star || 0) * .02), ring: s.idx.xring, crest: s.idx.xcrest, h: names(c) });
    for (const [k, o] of cache) if (k !== id && k !== i) { o.body.dispose(); o.veil?.dispose(); cache.delete(k); } cache.set(i, c); return c;
  }
  // a body takes many frames' worth of work: it grows in slices of idle frames before its layer, and in one go only when it is called early
  let brew = null;
  function make(B) { const i = keyOf(B); if (cache.has(i)) return cache.get(i); const it = brew?.i === i ? brew.it : cook(B, i); let s; do s = it.next(); while (!s.done); if (brew?.i === i) brew = null; return cache.get(i); }
  function simmer() { const t = performance.now(), b = brew; do if (b.it.next().done) { brew = null; use(b.B); break; } while (performance.now() - t < .8); }
  function use(B) {
    const i = keyOf(B); if (id === i) return; cast = make(B); id = i; rig.clear(); for (let k = 0; k < NB; k++) { bones[k].clear(); const b = cast.bones[k]; inv[k].identity(); if (!b) continue; inv[k].makeTranslation(-b.x, -b.y, -b.z); }
    cast.bones.forEach((b, k) => { (b.p < 0 ? rig : bones[b.p]).add(bones[k]); }); rest();
    body.geometry = cast.body; veil.geometry = cast.veil || nil.veil; u.uGlow.value.copy(cast.glow); u.uRim.value.copy(cast.rim).multiplyScalar(cast.def.rimK ?? 1.5); soak = 2;
  }
  const rest = () => { const L = cast.bones; for (let k = 0; k < L.length; k++) { const b = L[k], o = bones[k], p = b.p < 0 ? null : L[b.p]; o.position.set(b.x - (p ? p.x : 0), b.y - (p ? p.y : 0), b.z - (p ? p.z : 0)); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); } };
  const v = new T.Vector3(), w = new T.Vector3(), at = (p, o) => { const b = cast.bones[p.b]; return o.set(p.x - b.x, p.y - b.y, p.z - b.z).applyMatrix4(bones[p.b].matrixWorld); };

  // ---------- sparks: a ring buffer of particles after the fixed glows ----------
  const P = new Float32Array(POOL * 16), D = sp.data; let head = 0, alive = 0, lim = POOL; const col = new T.Color(), pal = new Map(), tint = (c) => { let o = pal.get(c); if (!o) pal.set(c, o = new T.Color(c)); return o; }, rnd = (a, b) => a + (b - a) * Math.random();
  function emit(x, y, z, vx, vy, vz, life, s0, s1, c, kind = 0, k = 1, g = 0, drag = 0) { const o = head * 16; head = (head + 1) % lim; P[o] = x; P[o + 1] = y; P[o + 2] = z; P[o + 3] = vx; P[o + 4] = vy; P[o + 5] = vz; P[o + 6] = P[o + 7] = life; P[o + 8] = s0; P[o + 9] = s1; P[o + 10] = c.r * k; P[o + 11] = c.g * k; P[o + 12] = c.b * k; P[o + 13] = kind; P[o + 14] = g; P[o + 15] = drag; alive = Math.max(alive, life); }
  function sparks(dt, dim) {
    let n = 0; const L = cast.spots, soft = q === 'low' ? .7 : 1; for (let i = 0; i < L.length && n < SPOTS; i++) { const s = L[i], k = K[s.ch] * dim; if (k < .02) continue; at(s, v); const o = n++ * 12, z = s.size * (.72 + .28 * Math.min(2.2, k)); D[o] = v.x; D[o + 1] = v.y; D[o + 2] = v.z; D[o + 3] = z; D[o + 4] = s.c.r; D[o + 5] = s.c.g; D[o + 6] = s.c.b; D[o + 7] = Math.min(1, (s.ch === 1 || s.ch === 2 ? .3 : .45) * k) * soft; D[o + 8] = s.kind; D[o + 9] = s.kind === 1 ? .2 : 0; D[o + 10] = 0; D[o + 11] = s.size * .45; }
    if (alive > 0) { alive -= dt; for (let i = 0; i < lim; i++) { const p = i * 16; if (!(P[p + 6] > 0)) continue; P[p + 6] -= dt; const l = P[p + 6]; if (l <= 0) continue; const f = Math.exp(-P[p + 15] * dt); P[p + 3] *= f; P[p + 5] *= f; P[p + 4] = P[p + 4] * f - P[p + 14] * dt; P[p] += P[p + 3] * dt; P[p + 1] += P[p + 4] * dt; P[p + 2] += P[p + 5] * dt; const e = 1 - l / P[p + 7], o = n++ * 12, kd = P[p + 13]; D[o] = P[p]; D[o + 1] = P[p + 1]; D[o + 2] = P[p + 2]; D[o + 3] = lerp(P[p + 8], P[p + 9], 1 - (1 - e) * (1 - e)); D[o + 4] = P[p + 10]; D[o + 5] = P[p + 11]; D[o + 6] = P[p + 12]; D[o + 7] = kd === 3 ? .7 * Math.min(1, e * 6) * (1 - e) : Math.min(1, 1.6 * (1 - e)) * soft; D[o + 8] = kd; D[o + 9] = i * 1.7 + (kd === 5 ? e * 9 : kd === 3 ? e : 0); D[o + 10] = 0; D[o + 11] = .3; } }
    sp.quad.instanceCount = n; sp.mesh.visible = n > 0; if (n) { sp.buf.clearUpdateRanges(); sp.buf.addUpdateRange(0, n * 12); sp.buf.needsUpdate = true; }
  }
  const few = () => (q === 'low' ? .5 : 1);
  function splash(n, pw) { const a = U.uLavaA.value, b = U.uLavaB.value; for (let i = 0; i < n * few(); i++) { const g = rnd(0, 6.283), r = rnd(1, 3); emit(HOME.x + Math.cos(g) * r, .4, HOME.z + Math.sin(g) * r * .8, Math.cos(g) * rnd(1, 5) * pw, rnd(6, 13) * pw, Math.sin(g) * rnd(1, 4) * pw, rnd(.8, 1.4), rnd(.22, .5), .08, i % 3 ? b : a, 2, 1.4, 15); } }
  function dust(x, y, z, n, c, r = 1.2, k = 1) { for (let i = 0; i < n * few(); i++) { const g = rnd(0, 6.283); emit(x + Math.cos(g) * r * .4, y, z + Math.sin(g) * r * .4, Math.cos(g) * rnd(1, 3.5), rnd(.5, 2.4), Math.sin(g) * rnd(1, 3), rnd(.7, 1.3), .5 * r, 1.6 * r, c, 3, k, 0, 1.5); } }
  function burst(x, y, z, n, c, pw = 1, kind = 2) { emit(x, y, z, 0, 0, 0, .35, .8 * pw, 2.6 * pw, c, 0, 1.1); emit(x, y, z, 0, 0, 0, .42, .5 * pw, 3 * pw, c, 4, .9); for (let i = 0; i < n * few(); i++) emit(x, y, z, rnd(-6, 6) * pw, rnd(-2, 7) * pw, rnd(-3, 7) * pw, rnd(.35, .8), rnd(.14, .34) * pw, .03, c, kind, 1.3, 9, 1); }
  const aim = (from, sp2, up, o) => { const s = U.uScoop.value; o.set(s.x - from.x, .8 - from.y, s.y - from.z); const l = o.length() || 1; o.multiplyScalar(sp2 / l); o.y += up; return o; };
  function cue(c) {
    const p = cast.pts, G = cast.glow, W = tint('#fff4dc');
    if (c === 'throwR' || c === 'throwL') { const h = c === 'throwR' ? p.handR : p.handL; if (!h) return; at(h, v); burst(v.x, v.y, v.z, 5, G, .8); aim(v, 21, 3, w); for (let i = 0; i < 6; i++) emit(v.x, v.y, v.z, w.x * (1 - i * .05), w.y * (1 - i * .05) + i * .1, w.z * (1 - i * .05), .55 + i * .03, .62 - i * .08, .1, i ? G : W, 2, 1.3, 5); }
    else if (c === 'slam') { for (const h of [p.handL, p.handR]) if (h) { at(h, v); burst(v.x, .6, v.z, 7, G, 1.1); dust(v.x, .5, v.z, 3, U.uRockC.value, 1.2, .7); } if (st === 2) u.uWaveK.value = .4; wave = .0001; splash(8, .75); }
    else if (c === 'sky') { for (const h of [p.handL, p.handR]) if (h) { at(h, v); burst(v.x, v.y, v.z, 2, G, .7); for (let i = 0; i < 4; i++) emit(v.x, v.y, v.z, rnd(-1.5, 1.5), rnd(13, 20), rnd(-1, 3), rnd(.5, .8), .42, .12, i & 1 ? G : W, 2, 1.3); } }
    else if (c === 'bolt') { const h = p.handR || p.horn; at(h, v); emit(v.x, v.y, v.z, 0, 0, 0, .3, 2.6, 3.4, W, 1, 1.3); emit(v.x, v.y, v.z, 0, 0, 0, .3, 1, 3.4, G, 4, 1); for (let i = 0; i < 7; i++) emit(v.x, v.y, v.z, rnd(-8, 8), rnd(-3, 9), rnd(-4, 8), rnd(.2, .45), .3, .05, G, 5, 1.5); }
    else if (c === 'wisp') { for (let i = 0; i < 7 * few(); i++) { const g = rnd(0, 6.283), r = rnd(2, 5); emit(HOME.x + Math.cos(g) * r, rnd(.3, 2), HOME.z + Math.sin(g) * r * .5 + 1, -Math.sin(g) * 3.5, rnd(2.5, 5), Math.cos(g) * 1.5, rnd(.9, 1.4), .5, 1.2, G, 0, 1.2); } }
    else if (c === 'surge') { u.uWaveK.value = .7; wave = .0001; splash(12, 1); }
    else if (c === 'burst') { at(p.heart, v); burst(v.x, v.y, v.z + .4, 6, G, 1.1); }
    else if (c === 'roar') { at(p.mouth || p.heart, v); emit(v.x, v.y, v.z + .5, 0, 0, 1, .5, .8, 6.5, G, 4, .5); emit(v.x, v.y, v.z + .5, 0, 0, 1, .7, .4, 9, W, 4, .25); shakeT = .5; }
  }

  // ---------- life ----------
  let view = null, st = 0, age = 0, wave = 0, prevHurt = 0, prevAct = 0, clipNow = null, ct = 0, idleT = 6, idleN = 0, puff = 0, shakeT = 0, mv = 0, tick = 0, hu = 0;
  const raw = new Float32Array(CH.length), cur = new Float32Array(CH.length), spring = { x: 0, v: 0 };
  const a = { t: 0, br: 0, rise: 1, fall: 0, hurt: 0, rage: 0, lx: 0, ly: 0, blink: 1, rec: 0, roll: 0, heart: 0, act: 0, walk: 0, dt: 0 }; for (const c of CH) a[c] = 0;
  const play = (name) => { clipNow = CLIPS[name]; ct = 0; tick = 0; };
  const quiet = () => { for (const m of all) m.visible = false; };
  const called = (B) => B.def || defOf(B.id);
  function wake(B) { use(called(B)); st = 1; age = 0; wave = 0; u.uBreak.value = u.uBlaze.value = u.uRay.value = u.uHurt.value = 0; spring.x = spring.v = 0; a.rage = 0; prevHurt = hu = 0; prevAct = 1; idleT = 6; soak = 0; body.castShadow = true; cur.fill(0); P.fill(0); alive = 0; for (const m of all) m.visible = m !== rays; veil.visible = !!cast.veil; play('rise'); }

  const api = {
    HOME, heart, attach(vw, heightAt) { view = vw; vw.boss.x = HOME.x; vw.boss.z = HOME.z; vw.boss.y = 4; },
    // starts to grow a body, a slice in every frame; the first slice is the longest (some milliseconds)
    prepare(B) { B = defOf(B); const i = keyOf(B); if (cache.has(i)) { if (!st) use(B); } else if (brew?.i !== i) { brew = { i, B, it: cook(B, i) }; brew.it.next(); } }, setCalm(b) { calm = b ? .35 : 1; },
    // world height of the heart at rest (it breathes by about .1; the live place is `heart`)
    heartOf(i) { return BODIES[((i % 10) + 10) % 10].heart; },
    setQuality(n) { q = n; lim = n === 'low' ? 40 : POOL; head = 0; P.fill(0); },
    setTheme(n) { if (n % 10 > 7) api.prepare(bossAt(n - n % 10 + 9)); }, // the guardian lives on every tenth layer, its body is ready one layer earlier
    warm(on) { if (on) { if (!cast) { u.uK.value.fill(1); } for (const m of all) m.visible = true; sp.quad.instanceCount = 1; sp.data[3] = .01; pool.position.y = -30; pool.updateMatrix(); u.uPool.value = u.uHalo.value = .001; } else { pool.position.y = 0; pool.updateMatrix(); if (!st) quiet(); } },
    get busy() { return st > 0 && st < 5; }, get stats() { return cast && { id, tris: cast.tris, veil: cast.veil ? cast.veil.attributes.position.count / 3 : 0, bones: cast.bones.length, spots: cast.spots.length }; },
    update(dt, t) {
      if (!view) return; const B = view.boss, gone = B.dead || B.mode === 'fall';
      if (!st) {
        if (B.on && !gone) wake(B);
        else { if (brew) simmer(); if (soak > 0) { soak--; const on = soak > 0; body.visible = on; veil.visible = on && !!cast?.veil; body.geometry.setDrawRange(0, on ? 3 : Infinity); veil.geometry.setDrawRange(0, on ? 3 : Infinity); if (on) { rig.position.set(0, -60, 0); rig.updateMatrixWorld(true); } } return; } // first draw uploads the new body while nobody looks
        body.geometry.setDrawRange(0, Infinity); veil.geometry.setDrawRange(0, Infinity);
      }
      if (st === 5) { if (!B.on || !gone) { st = 0; if (B.on && !gone) wake(B); } if (st !== 1) return; }
      if (st < 3) { if (gone) { st = 3; age = 0; play('fall'); } else if (!B.on) { st = 4; age = 0; } else if (B.on && keyOf(called(B)) !== id) wake(B); }
      dt = Math.min(dt, .05); age += dt; if (st === 1 && age > RISE) st = 2;
      const D = cast.def, low = B.hp < .35 && st < 3; a.rage = damp(a.rage, low ? 1 : 0, 2.5, dt); a.dt = dt; mv += dt * (1 + a.rage * .75); a.t = mv; hu = B.hurt > prevHurt + .01 ? B.hurt : Math.min(B.hurt, Math.max(0, hu - 3 * dt)); a.hurt = hu; a.br = Math.sin(mv * 1.7);

      // which clip: an attack, small talk or none
      if (st === 2) {
        if (B.act > prevAct + .25) play(CLIPS[B.move] ? B.move : 'grid'); else if (!clipNow && (idleT -= dt) < 0) { idleT = 7 + (idleN * 37 % 5); play((D.talk || ['roar', 'laugh', 'beckon'])[idleN++ % (D.talk?.length || 3)]); }
        prevAct = B.act; if (B.hurt > prevHurt + .3) { spring.v += 7 * calm; a.roll = (a.roll > 0 ? -1 : 1) * calm; at(cast.pts.heart, v); burst(v.x, v.y, v.z + .5, 8, cast.glow, 1.2, 5); }
      } prevHurt = B.hurt;
      if (clipNow) { const c0 = ct; ct += dt; sample(clipNow, ct, raw); while (tick < clipNow.cues.length && clipNow.cues[tick][0] <= ct) cue(clipNow.cues[tick++][1]); if (clipNow.breath && ct > clipNow.breath[0] && ct < clipNow.breath[1] && c0 >= 0) puffing(dt, B); if (ct >= clipNow.len && st !== 3) { clipNow = null; idleT = Math.max(idleT, 2.5); } } else raw.fill(0);
      const sm = 1 - Math.exp(-26 * dt); for (let i = 0; i < CH.length; i++) { cur[i] += (raw[i] - cur[i]) * sm; a[CH[i]] = cur[i]; }
      a.mouth = clamp(a.mouth + .1 + .05 * a.br + a.rage * .22 + hu * .5, 0, 1); a.shake = (a.shake + a.rage * .12 + hu * .7) * calm; a.act = clipNow ? 1 : 0; a.spin = cur[12];
      spring.v += (-90 * spring.x - 11 * spring.v) * dt; spring.x += spring.v * dt; a.rec = spring.x; const bl = (mv * .31) % 1; a.blink = bl > .965 || (bl > .9 && bl < .925 && (mv * .31 | 0) % 3 === 0) ? .12 : 1; if (hu > .4) a.blink = .35; if (st === 3) a.blink = 1;

      // the whole figure: entrance, fight, end
      let y = 0, melt = -9, blaze = 0, ray = 0, bulge = 0, eye = 1 + a.rage * .5 + a.charge * .5, halo = 1, dim = 1; if (wave > 0) wave += dt; u.uPool.value = 1; const H = D.h || 9;
      if (st === 1) {
        const c = age, e = clamp((c - .45) / .8), f = 1 - (1 - e) ** 3; y = -(H + 1.4) * (1 - f) + Math.sin(clamp((c - .45) / .85) * Math.PI) * 1.4; melt = lerp(H + 3, -2.2, ss(.7, 1.85, c)); bulge = ss(0, .42, c) * (1 - ss(.5, .85, c)); halo = ss(.3, 1.4, c); eye = ss(1, 1.12, c) * (1 + 1.6 * (1 - ss(1.2, 2.2, c))); u.uPool.value = ss(0, .3, c); ray = ss(1.3, 1.5, c) * (1 - ss(1.6, 2.2, c)) * .5;
        if (c - dt < .5 && c >= .5) { u.uWaveK.value = 1; wave = .0001; splash(34, 1.25); } if (c > .5 && c < 1.3 && (puff -= dt) < 0) { puff = .07; splash(3, 1); } if (c < .42 && (puff -= dt) < 0) { puff = .06; splash(2, .5); }
      } else if (st === 3) {
        const c = age; blaze = ss(.1, BREAK, c) * .17 * (1 - .8 * ss(BREAK + .1, BREAK + .9, c)); ray = ss(.3, BREAK, c) * (1 - ss(BREAK + .05, BREAK + .55, c)); u.uBreak.value = Math.max(0, c - BREAK); y = .5 * ss(.5, BREAK, c); eye = 1 + 2 * ss(.4, BREAK, c); halo = 1 - ss(BREAK + .3, 2.3, c); dim = c > BREAK ? 0 : 1; u.uPool.value = 1 - ss(1.9, FALL, c); a.fall = c;
        if (c < BREAK && (puff -= dt) < 0) { puff = .09; v.set(HOME.x + rnd(-2.4, 2.4), rnd(1.5, 7), HOME.z + 1.6); burst(v.x, v.y, v.z, 4, cast.glow, .7, 5); }
        if (c - dt < BREAK && c >= BREAK) { body.castShadow = false; const W = tint('#fff6e0'); emit(heart.x, heart.y, heart.z, 0, 0, 0, .5, 3, 11, W, 0, 1.15); emit(heart.x, heart.y, heart.z, 0, 0, 0, .7, 1, 13, cast.glow, 4, 1.4); emit(heart.x, heart.y, heart.z, 0, 0, 0, .5, 5, 9, W, 1, 1.5); burst(heart.x, heart.y, heart.z, 26, cast.glow, 1.7, 5); splash(16, 1); u.uWaveK.value = 1; wave = .0001; }
        if (c > FALL) { st = 5; quiet(); return; }
      } else if (st === 4) { const e = age / SINK; if (e >= 1) { st = 0; quiet(); return; } y = -(H + 1) * e * e; halo = 1 - e; u.uPool.value = 1 - e; }
      if (st === 2 || st === 1 && age > 2.2) { if (a.rage > .5 && (puff -= dt) < 0) { puff = .16; emit(HOME.x + rnd(-2.6, 2.6), rnd(3, 6), HOME.z + rnd(0, 1.5), rnd(-.4, .4), rnd(2, 4), rnd(0, .8), rnd(.8, 1.3), .2, .04, cast.glow, 2, 1.2); } }

      // look toward the scoop
      const S = U.uScoop.value, ry = D.ry ?? .2; a.lx = damp(a.lx, clamp(Math.atan2(S.x - HOME.x, S.y - HOME.z + 4) - ry, -.7, .7) * (st === 2 ? 1 : .2), 4, dt); a.ly = damp(a.ly, st === 2 ? .1 : -.15, 4, dt); a.roll = damp(a.roll, 0, 6, dt); shakeT = Math.max(0, shakeT - dt);
      const j = a.shake * .055; rig.position.set(HOME.x + Math.sin(t * 57) * j, HOME.y + y, HOME.z + Math.sin(t * 43 + 1) * j - a.rec * .7); rig.scale.setScalar((D.k || 1) * cast.size); rig.rotation.set(-a.rec * .34 - (D.tilt ?? .06), ry + Math.sin(t * 49) * j * .3, a.roll * a.rec * .28, 'YXZ');

      // light channels
      const beat = Math.max(0, Math.sin(mv * 3.6)) ** 6 + .6 * Math.max(0, Math.sin(mv * 3.6 - .9)) ** 8; a.heart = beat; K[1] = eye * (st === 3 ? 1 : .95 + .05 * Math.sin(mv * 9)); K[2] = (.8 + .45 * beat + a.rage * .3 + hu * 1.6 + a.charge * .25) * (st === 1 ? ss(1, 1.5, age) + .1 : 1) + blaze * 6; K[3] = .35 + .9 * a.mouth + a.charge * .5; K[4] = .22 + a.charge * 1.5 + a.rage * .2; K[5] = K[6] = 1; K[7] = 1 + a.rage * .35 + a.charge * .3; K[8] = 1; K[9] = 1 + a.charge * .4 + a.rage * .25; K[10] = .75 + .35 * Math.sin(mv * 2.4) + a.charge * .5;
      u.uCrack.value = .055 + (1 - B.hp) * .06 + a.rage * (.052 + .022 * Math.sin(mv * 5)) + a.charge * .03; u.uDmg.value = (1 - B.hp) * .32 + a.rage * .2; u.uBlaze.value = blaze; u.uMelt.value = Math.max(melt, -2.2) + U.uLavaY.value; u.uHurt.value = hu * .8 * lerp(.5, 1, calm) + (st === 3 ? ss(.75, BREAK, age) * 1.1 * (1 - ss(BREAK, BREAK + .5, age)) : 0); u.uRay.value = ray; u.uBulge.value = bulge; u.uWave.value = wave > 2.5 ? (wave = 0) : wave; u.uHalo.value = halo * (cast.def.halo ?? 1); u.uRageK.value = a.rage; u.uVeil.value = st === 3 ? 1 - ss(BREAK - .05, BREAK + .2, age) : st === 1 ? ss(.5, 1.6, age) : 1; u.uRimK.value = 1 + a.rage * .2;
      rest(); D.pose(cast.h, a, K); if (cast.ring !== undefined) { const o = bones[cast.ring], w1 = bones[cast.crest]; o.rotation.set(Math.sin(mv * .7) * .12, mv * (.55 + a.rage * .8) + a.spin * 3, 0); o.scale.setScalar(1 + a.charge * .22 + hu * .1); w1.position.y += Math.sin(mv * 1.4) * .12 + a.charge * .2; w1.rotation.z = Math.sin(mv * .9) * .05; w1.scale.setScalar(1 + a.heart * .08 + a.charge * .15); } rig.updateMatrixWorld(true); at(cast.pts.heart, heart); B.x = heart.x; B.y = heart.y; B.z = heart.z + .2; // where loads fly to
      rays.visible = ray > .01; halo_(q); veil.visible = !!cast.veil && u.uVeil.value > .01; body.visible = !(st === 3 && u.uBreak.value > 1.75); sparks(dt, dim); if (D.live && st < 3 && st > 0) D.live(emit, cast, a, K, at, rnd, st === 2 || age > 1.3);
    },
  };
  const halo_ = (n) => { halo.visible = n !== 'low' && u.uHalo.value > .01; };
  let bk = 0; function puffing(dt, B) {
    const kind = cast.def.breath || (B.move in BREATH ? B.move : null); if (!kind || !cast.pts.mouth) return; const c = BREATH[kind]; bk -= dt; if (bk > 0) return; bk = q === 'low' ? .05 : .024; at(cast.pts.mouth, v); aim(v, c[2], 1.2, w); const sp1 = .09 * c[2];
    emit(v.x, v.y, v.z, w.x + rnd(-.5, .5), w.y + rnd(-.4, .4), w.z, rnd(.4, .6), .5, 1.15, tint(c[0]), 2, 1.3, 0, .4); for (let i = 0; i < 2; i++) emit(v.x, v.y, v.z, w.x + rnd(-sp1, sp1), w.y + rnd(-.8, .8), w.z + rnd(-1, 1), rnd(.6, .85), .4, c[3], tint(c[1]), i ? 3 : c[4], i ? 1 : 1.5, kind === 'fire' ? -2 : 0, .6);
  }
  return api;
}
