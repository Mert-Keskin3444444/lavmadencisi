import * as T from 'three';
import { layerAt, POS } from './config.js';
import './world/shadow.js';
import { U, litMaterial } from './world/lit.js';
import { noiseTexture, damp, clamp } from './world/util.js';
import { createThemes, forget } from './world/themes.js';
import { setUniverse } from './deep.js';
import { createTerrain, SUN } from './world/terrain.js';
import { createLava } from './world/lava.js';
import { createProps, deckHeight } from './world/props.js';
import { createCrane } from './world/crane.js';
import { createRobots, createMiner } from './world/crew.js';
import { createSignature } from './world/signature.js';
import { createChest } from './world/chest.js';
import { createActors } from './world/actors.js';
import { createBosses } from './world/bosses.js';
import { createPhoenix } from './world/phoenix.js';
import { createRegions } from './world/regions.js';
import { createAtmos } from './world/atmos.js';
import { createPost } from './world/post.js';
import { createRig } from './world/rig.js';
import { createWarmer } from './world/warm.js';
import { createNova } from './world/nova.js';
import { createEruption } from './world/eruption.js';
export { litMaterial };

function envMap(renderer) {
  const s = new T.Scene(), box = new T.BoxGeometry(1, 1, 1), put = (c, k, x, y, z, a, b, d) => { const m = new T.Mesh(box, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide, toneMapped: false })); m.position.set(x, y, z); m.scale.set(a, b, d); s.add(m); };
  put('#5a3a68', .55, 0, 0, 0, 40, 24, 40); put('#ff5a18', 2.4, 0, -11, 0, 34, .5, 34); put('#fff0d8', 11, -9, 10, 10, 11, .4, 7); put('#9fc4ff', 5, 14, 5, -12, .4, 8, 12); put('#ffb878', 4.5, 6, 2, 19, 13, 4, .3); put('#d08aff', 3, -19, 3, -4, .3, 7, 9);
  const g = new T.PMREMGenerator(renderer), t = g.fromScene(s, .03).texture; g.dispose(); s.traverse((o) => o.material?.dispose()); box.dispose(); return t;
}

export function createWorld({ renderer, scene, camera, quality = 'high' }) {
  renderer.info.autoReset = false; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.type = T.PCFShadowMap;
  U.uNoise.value = noiseTexture(512);
  const MN = 48, md = new Uint8Array(MN * MN * 4), mt = new T.DataTexture(md, MN, MN, T.RGBAFormat); mt.magFilter = mt.minFilter = T.LinearFilter; mt.needsUpdate = true; U.uMound.value = mt;
  const post = createPost(renderer, scene, camera);
  scene.background = new T.Color('#2a1238'); scene.fog = new T.Fog('#4a1d3c', 46, 110);
  scene.environment = envMap(renderer); scene.environmentIntensity = .55;
  const sun = new T.DirectionalLight('#ffe6cc', 2.4); sun.position.copy(SUN).multiplyScalar(34); sun.target.position.set(1.5, 0, -.5); scene.add(sun, sun.target); sun.castShadow = quality !== 'low';
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 15, bottom: -15, near: 6, far: 66 }); sun.shadow.bias = -.0012; sun.shadow.normalBias = .075; sun.shadow.radius = 2.2; sun.shadow.mapSize.set(2048, 2048);
  const hemi = new T.HemisphereLight('#8a7cff', '#a0301a', .6); scene.add(hemi);
  const nova = post.over = createNova(renderer);
  const themes = createThemes({ sun, hemi, scene, post });
  const terrain = createTerrain(scene), lava = createLava(scene), props = createProps(scene, terrain), crane = createCrane(scene, terrain), robots = createRobots(scene), miner = createMiner(scene), atmos = createAtmos(scene, terrain), sig = createSignature(scene, terrain), chest = createChest(scene), actors = createActors(scene), rig = createRig(camera, post, lava);
  const eruption = createEruption(U, lava.col);
  const bosses = createBosses(scene), phoenix = createPhoenix(scene), regions = createRegions(scene, { terrain, lava, atmos, themes }), extras = [bosses, phoenix, regions]; // each one: update(dt, t), warm(on), setQuality(q), setTheme(layer, instant)
  let q = quality, every = 2, frame = 0, anger = 0, angerT = 0, frost = 0, frostT = 0, lvl = 0, lvlT = 0, pool = 0, time = 0, field = null, row = 0, wide = 1.6;

  const setColors = (i) => { const L = layerAt(i), c = [...L.colors, L.gem]; props.setColors(c); robots.setColors(c); sig.set(i); };
  const each = (f, ...a) => { for (const e of extras) e[f]?.(...a); };
  const applyQ = () => {
    terrain.setQuality(q); atmos.setQuality(q); post.setQuality(q); each('setQuality', q);
    const sh = q !== 'low', size = q === 'medium' ? 1024 : q === 'ultra' ? 3072 : 2048; every = q === 'ultra' ? 1 : q === 'high' ? 2 : 3;
    renderer.shadowMap.enabled = sh; sun.castShadow = sh;
    if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); sun.shadow.map?.dispose(); sun.shadow.map = null; }
    renderer.shadowMap.needsUpdate = sh;
  };
  const warmer = createWarmer({ renderer, scene, camera, sun, hemi, target: post.anyTarget, supported: post.supported, passes: post.passes, terrain });
  // compile() here also sets up the light state, without it the first shadow pass would build its programs for zero lights and again a frame later
  const warm = () => { renderer.setRenderTarget(post.target()); renderer.compile(scene, camera); renderer.shadowMap.needsUpdate = q !== 'low'; const vis = lava.col.visible; lava.col.visible = true; sig.warmAll(true); chest.mesh.visible = true; actors.warm(true); each('warm', true); lava.col.scale.setScalar(.01); renderer.render(scene, camera); lava.col.visible = vis; sig.warmAll(false); chest.mesh.visible = false; actors.warm(false); each('warm', false); renderer.setRenderTarget(null); post.warm(); };
  const none = new T.Object3D();
  // Quick start: only what is on the screen is compiled before the game opens. The hidden parts follow in the background, and each of them is drawn once, a pixel wide, in a frame of its own: a graphics card finishes a program only at its first draw.
  const parts = [(on) => { lava.col.visible = on; lava.col.scale.setScalar(.01); }, (on) => sig.warmAll(on), (on) => { chest.mesh.visible = on; }, (on) => actors.warm(on), (on) => bosses.warm(on), (on) => phoenix.warm(on)]; let later = null, place = 0;
  const quick = async (onProgress) => {
    const early = [(on) => regions.warm(on), ...(place > 0 ? [parts[3]] : []), ...(place % 10 === 9 ? [parts[4]] : [])], seen = keep(), rare = []; scene.traverse((o) => { if (o.userData.later) rare.push(o); }); early.forEach((p) => p(true)); rare.forEach((o) => { o.visible = false; });
    await warmer.start(q, 30, onProgress); renderer.setRenderTarget(post.target()); renderer.compile(none, camera, scene); renderer.shadowMap.needsUpdate = q !== 'low'; renderer.render(scene, camera); early.reverse().forEach((p) => p(false)); seen(); rare.forEach((o) => { o.visible = false; }); regions.warm(false); renderer.setRenderTarget(null); post.warm(true);
    warmer.prepare(q).then(() => { later = [...parts.filter((p) => !early.includes(p)), post.warm]; rare.forEach((o) => { o.visible = true; o.userData.later(); }); });
  };
  const keep = () => { const l = []; scene.traverse((o) => l.push(o, o.visible)); return () => { for (let i = 0; i < l.length; i += 2) l[i].visible = l[i + 1]; }; };
  const glimpse = () => {
    if (bosses.busy || rig.busy) return; const p = later.shift(); if (p === post.warm) { later = null; post.warm(); return; } const back = keep(), rt = post.target() && post.anyTarget(), sh = renderer.shadowMap.needsUpdate; p(true);
    if (rt) { rt.scissor.set(0, 0, 1, 1); rt.scissorTest = true; } else { renderer.setScissor(0, 0, 1, 1); renderer.setScissorTest(true); } renderer.setRenderTarget(rt); renderer.shadowMap.needsUpdate = q !== 'low'; renderer.render(scene, camera); renderer.setRenderTarget(null);
    if (rt) { rt.scissorTest = false; rt.scissor.set(0, 0, rt.width, rt.height); } else renderer.setScissorTest(false); p(false); back(); renderer.shadowMap.needsUpdate = sh || q !== 'low'; // the shadows of the hidden parts must not stay
  };
  const sampleMound = () => { // one row per frame: lets the lava glow hug the mineral mound
    const F = POS.field, z = F.cz + ((row + .5) / MN - .5) * F.size, o = row * MN * 4; for (let i = 0; i < MN; i++) md[o + i * 4] = clamp((field.heightAt(F.cx + ((i + .5) / MN - .5) * F.size, z) + .35) / 1.4) * 255; if (++row >= MN) { row = 0; } if (row % 12 === 0) mt.needsUpdate = true;
  };
  // own depth material for instanced casters: sharing one with plain meshes makes three look up its program again on every switch
  const instDepth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); scene.traverse((o) => { if (o.isInstancedMesh && o.castShadow) o.customDepthMaterial = instDepth; });
  themes.set(1, true); setColors(1); applyQ();

  const world = {
    update(dt, t) {
      time += dt; const a = Math.max(angerT, rig.angerBoost); anger = damp(anger, a, 2.5, dt); frost = damp(frost, frostT, 3.2, dt); if (frostT === 0 && frost < .004) frost = 0; lvl = damp(lvl, lvlT, 1.6, dt);
      U.uTime.value = time % 3600; U.uFlow.value += dt * (1 + anger * 1.9) * (1 - frost * .97); U.uAnger.value = anger * (1 - frost * .8); U.uFrost.value = frost; const y = POS.lavaY + lvl + rig.lavaBoost + Math.sin(time * .8) * .025 * (1 - frost); U.uLavaY.value = y; lava.lake.position.y = y;
      post.frost.value = frost; post.anger.value = U.uAnger.value;
      const flick = 1 + Math.sin(time * 3.1) * .03 + Math.sin(time * 7.7) * .02 * (1 + anger * 2); themes.update(dt, U.uAnger.value, frost, flick); eruption.paint(rig.eruptK);
      const Sc = U.uScoop.value; Sc.w = damp(Sc.w, pool, 8, dt);
      crane.update(dt, time); props.update(dt, time); robots.update(dt, time); sig.update(time); chest.update(dt, time); actors.update(dt, time); each('update', dt, time); miner.update(dt, time, crane.pos, anger); rig.update(dt, time, anger > .55 ? (anger - .55) * 2.2 : 0); nova.update(dt); if (rig.inPit) scene.background.setRGB(.02, .004, .012); // falling down the shaft one can look past the edge of the place
      if (field) sampleMound();
      if (sun.castShadow && ++frame % every === 0) renderer.shadowMap.needsUpdate = true;
    },
    render() { if (later) glimpse(); post.render(time); },
    resize(w, h, pr = 1) { renderer.setPixelRatio(pr); renderer.setSize(w, h, false); post.resize(w, h, pr); rig.aspect(w / h, h); nova.aspect(w / h); scene.fog.near = rig.dist + 9; scene.fog.far = rig.dist + 75; },
    // hitch-free once prepare(n) has finished. The first shadow pass still sees the lights of the frame before, so they are set up here; otherwise its programs would be built twice
    setQuality(n) { if (n === q) return; q = n; applyQ(); if (!warmer.begun(n)) warm(); else renderer.compile(none, camera, scene); },
    setTheme(i, now) { place = i; themes.set(i, now); setColors(i); each('setTheme', i, !!now); },
    // the look of all places changes with the universe; the next setTheme shows it, prepare(layer) builds it ahead
    setUniverse(n) { if (!setUniverse(n)) return false; forget(); regions.renew(); return true; },
    heightAt(x, z) { const d = deckHeight(x, z); return d === null ? terrain.gridH(x, z) : d; },
    crane: { __proto__: crane, set(s) { pool = 1; crane.set(s); } }, robots, miner,
    chest, actors, bosses, phoenix, regions, cam: rig.cam, fever: post.fever, flash: post.hit, refinery: props.refinery, belt: props.belt, hopper: props.hopper,
    setAnger(a) { angerT = clamp(a); }, setFrost(f) { frostT = clamp(f); }, setLavaLevel(v) { lvlT = clamp(v, 0, .9); },
    shake: rig.shake, setShake: rig.setShake, setPointer: rig.pointer, setAspect: rig.aspect, descend: rig.descend, eruptFinale(cb, n) { rig.finale(cb, eruption.set(n)); }, // n: eruptions so far, each looks different (world/eruption.js)
    get cinematic() { return rig.busy || nova.on; }, space: nova,
    // the eruption that does not stop: when the light fades we are out in space (world/nova.js)
    nova(boom, n, white, runs) { nova.warm(); rig.finale(() => { white?.(); nova.play(boom, null, n); }, eruption.set(runs)); },
    // optional extras: attachField(field) adds the lava rim around the mound, warmup() pre-compiles everything in the scene
    attachField(f) { field = f; U.uMoundOn.value = f ? 1 : 0; if (f) { for (row = 0; ;) { sampleMound(); if (row === 0) break; } mt.needsUpdate = true; } }, uniforms: U,
    async warmup(onProgress) { if (warmer.parallel) return quick(onProgress); await warmer.prepare(q, 30, onProgress); warm(); }, get settled() { return !later && warmer.ready(q); }, prepare: warmer.prepare, ready: warmer.ready,
  };
  const sz = renderer.getSize(new T.Vector2()); world.resize(sz.x || 1280, sz.y || 720, renderer.getPixelRatio()); world.update(.0001, 0);
  return world;
}
