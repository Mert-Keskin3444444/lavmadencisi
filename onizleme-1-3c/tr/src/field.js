// Mineral mound: CPU sand heightfield (field/sim.js) drawn by instanced grains that read the surface from a small texture.
import * as THREE from 'three';
import { ConvexHull } from 'three/addons/math/ConvexHull.js';
import { layerAt, lookOf, hillOf, HILLS, NAMED, POS } from './config.js';
import { createSim, makeRng, N, CELL, OX, OZ, SINK, RX, RZ } from './field/sim.js';
import { VERT_PARS, GRAIN_MAIN, LOAD_MAIN, BASE_MAIN, FRAG_PARS, FRAG } from './field/shaders.js';

// n grains, grow = size factor that keeps the hill covered, cast = share of grains drawn into the shadow map
const TIERS = {
  low: { n: 4000, grow: 1.5, cast: 0, stars: 26, load: 170, loadGrow: 1.42 },
  medium: { n: 8000, grow: 1.16, cast: 0, stars: 44, load: 280, loadGrow: 1.14 },
  high: { n: 14000, grow: .93, cast: .3, stars: 64, load: 420, loadGrow: .96 },
  ultra: { n: 22000, grow: .78, cast: .45, stars: 90, load: 560, loadGrow: .86 },
};
const NMAX = 22000, LMAX = 560, SHARE = [.83, .145, .025];
// metal, rough, emissive, sparkle
const STYLE = [[.55, .26, .42, 1.2], [.6, .24, .36, 1.2], [.1, .07, .5, 1.5], [.22, .1, .75, 1.6], [.32, .17, .28, 1.3]];
// look-only tweaks on top of LAYERS colours: patina tint + share, and richer grain colours where the shared palette reads dull in bulk
const PATINA = [['#2fd9b4', .85], ['#fff', 0], ['#fff', 0], ['#fff', 0], ['#fff', 0]];
// layers below the Heart: polished metal, leaf-like glass, wet stone, soft glow, hot gold
const DEEP_STYLE = [[.3, .12, .55, 1.4], [.15, .1, .5, 1.4], [.35, .16, .5, 1.6], [.2, .12, .55, 1.6], [.55, .2, .5, 1.4]];
const LOOKS = { 0: ['#ff9250', '#d9602c', '#ffd9ae'], 3: ['#7a4ae0', '#3a2486', '#d2a4ff'] };

function hull(points) {
  const h = new ConvexHull().setFromPoints(points), idx = [], id = new Map(points.map((p, i) => [p, i]));
  for (const f of h.faces) { let e = f.edge; const a = id.get(e.head().point); e = e.next; let b = id.get(e.head().point); e = e.next; while (e !== f.edge) { const c = id.get(e.head().point); idx.push(a, b, c); b = c; e = e.next; } }
  return { pos: new Float32Array(points.flatMap(p => [p.x, p.y, p.z])), idx };
}
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
function shapes() {
  const nug = [v3(.62, .72, .2), v3(-.5, .8, .42), v3(-.42, .7, -.62), v3(.9, -.1, -.5), v3(.72, -.35, .72), v3(-.35, -.15, 1.02), v3(-1.02, -.2, .02), v3(-.1, -.3, -1.02), v3(.1, -.95, .08)];
  const oct = [v3(0, 1.3, 0), v3(0, -1.05, 0), v3(.86, .05, .1), v3(-.86, 0, .05), v3(.05, .1, .86), v3(0, -.05, -.86)];
  const cut = []; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; cut.push(v3(Math.cos(a) * .62, .56, Math.sin(a) * .62), v3(Math.cos(a + .52) * 1.02, .1, Math.sin(a + .52) * 1.02)); } cut.push(v3(0, -.95, 0));
  return [nug, oct, cut].map(hull);
}

function instanced(shape, count) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(shape.pos, 3)); g.setIndex(shape.idx);
  const G = new Float32Array(count * 4), Q = new Int16Array(count * 4);
  g.setAttribute('aG', new THREE.InstancedBufferAttribute(G, 4)); g.setAttribute('aQ', new THREE.InstancedBufferAttribute(Q, 4, true));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(POS.field.cx, 1, POS.field.cz), 12);
  return { g, G, Q };
}
function putQuat(Q, i, R) {
  const a = R(), b = R() * 6.283, c = R() * 6.283, p = Math.sqrt(1 - a), q = Math.sqrt(a);
  Q[i * 4] = p * Math.sin(b) * 32767; Q[i * 4 + 1] = p * Math.cos(b) * 32767; Q[i * 4 + 2] = q * Math.sin(c) * 32767; Q[i * 4 + 3] = q * Math.cos(c) * 32767;
}
const sizeOf = (kind, R) => kind === 2 ? .21 + R() * .13 : kind === 1 ? .12 + R() ** 3 * .16 : .118 + R() ** 3 * .13;

// chained shader patch; safe whether or not litMaterial calls the previous onBeforeCompile
function patch(mat, main, uniforms, lit) {
  const mine = sh => {
    if (sh.vertexShader.includes('FIELD_PARS')) return;
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_PARS).replace('#include <uv_vertex>', '#include <uv_vertex>\n' + main);
    if (mat.isMeshDepthMaterial) return;
    let f = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_PARS);
    for (const k in FRAG) f = f.replace(k, k + '\n' + FRAG[k]);
    sh.fragmentShader = f;
  };
  mat.onBeforeCompile = mine;
  if (lit) {
    lit(mat); const theirs = mat.onBeforeCompile;
    if (theirs !== mine) mat.onBeforeCompile = (sh, r) => { mine(sh); theirs.call(mat, sh, r); };
  }
  return mat;
}

export function createField({ scene, quality = 'high', litMaterial = null, seed = 1 }) {
  const sim = createSim(seed), root = new THREE.Group(); root.name = 'field'; scene.add(root);
  let tier = TIERS[quality] || TIERS.high, layer = 0, time = 0;

  // surface data is composed as floats and stored as half floats; indices only, so nothing gets boxed on the heap
  const fA = new Float32Array(N * N * 4).fill(1), uA = new Uint32Array(fA.buffer), ONE = 0x3c00;
  const half = o => { const b = uA[o], e = b & 0x7fffffff; dataA[o] = e < 0x38800000 ? 0 : ((b >>> 16) & 0x8000) | ((e - 0x38000000) >> 13); };
  const dataA = new Uint16Array(N * N * 4).fill(ONE), dataB = new Float32Array(N * N * 4);
  const tA = new THREE.DataTexture(dataA, N, N, THREE.RGBAFormat, THREE.HalfFloatType); tA.magFilter = tA.minFilter = THREE.LinearFilter;
  const tB = new THREE.DataTexture(dataB, N, N, THREE.RGBAFormat, THREE.FloatType);
  tA.generateMipmaps = tB.generateMipmaps = false;

  const U = {
    tA: { value: tA }, tB: { value: tB }, uMap: { value: new THREE.Vector4(OX, OZ, POS.field.size, N) }, uT: { value: 0 }, uLava: { value: 0 },
    uGrow: { value: tier.grow }, uCol: { value: [0, 1, 2, 3].map(() => new THREE.Color()) }, uStyle: { value: new THREE.Vector4() }, uPatina: { value: new THREE.Vector4() },
  };
  const pc = new THREE.Color(), setPalette = (u, i) => { const L = layerAt(i), P = PATINA[i] || PATINA[1]; pc.set(P[0]); u.uPatina.value.set(pc.r, pc.g, pc.b, P[1]); (LOOKS[i] || L.colors).forEach((c, k) => u.uCol.value[k].set(c)); u.uCol.value[3].set(L.gem); u.uStyle.value.fromArray(STYLE[i] || DEEP_STYLE[lookOf(i) % 5]); };
  const surfMat = (defines, main, u) => { const m = new THREE.MeshStandardMaterial({ color: '#fff', flatShading: !('FIELD_BASE' in defines) }); m.defines = { ...m.defines, ...defines }; return patch(m, main, u, litMaterial); };
  const depthMat = (defines, main, u) => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.defines = { ...defines }; return patch(m, main, u); };

  // grains: every bucket is a low-discrepancy sequence, so any prefix of it covers the hill evenly
  const forms = shapes(), R = makeRng(seed + 9), kinds = [];
  for (let k = 0; k < 3; k++) {
    const max = Math.ceil(NMAX * SHARE[k]), { g, G, Q } = instanced(forms[k], max), o1 = R(), o2 = R(); let i = 0;
    for (let j = 1; i < max; j++) {
      const u = (o1 + j * .7548776662466927) % 1, v = (o2 + j * .5698402909980532) % 1;
      const x = POS.field.cx + (u * 2 - 1) * (RX + 1.1), z = POS.field.cz + (v * 2 - 1) * (RZ + 1.1) ;
      const d = Math.hypot((x - POS.field.cx) / (RX + .75), (z - POS.field.cz) / (RZ + .75));
      if (d > 1 && (R() > .22 || k === 2)) continue;
      const jit = .11;
      G[i * 4] = Math.min(OX + POS.field.size - .1, Math.max(OX + .1, x + (R() - .5) * jit)); G[i * 4 + 1] = Math.min(OZ + POS.field.size - .1, Math.max(OZ + .1, z + (R() - .5) * jit));
      G[i * 4 + 2] = sizeOf(k, R); G[i * 4 + 3] = R(); putQuat(Q, i, R); i++;
    }
    const defs = { FIELD_KIND: k }, m = new THREE.Mesh(g, surfMat(defs, GRAIN_MAIN, U));
    m.customDepthMaterial = depthMat(defs, GRAIN_MAIN, U); m.frustumCulled = false; m.receiveShadow = true; m.name = 'grains' + k;
    m.onBeforeShadow = () => { g.instanceCount = Math.ceil(m.userData.n * tier.cast); };
    m.onAfterShadow = () => { g.instanceCount = m.userData.n; };
    root.add(m); kinds.push(m);
  }

  const bg = new THREE.PlaneGeometry(POS.field.size, POS.field.size, 72, 72); bg.rotateX(-Math.PI / 2); bg.translate(POS.field.cx, 0, POS.field.cz);
  const base = new THREE.Mesh(bg, surfMat({ FIELD_BASE: 1 }, BASE_MAIN, U));
  base.customDepthMaterial = depthMat({ FIELD_BASE: 1 }, BASE_MAIN, U); base.frustumCulled = false; base.castShadow = base.receiveShadow = true; base.name = 'fieldBase'; base.renderOrder = 1;
  root.add(base);

  // little four-ray star glints that wander over the crust
  const SMAX = 90, sg = new THREE.InstancedBufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); sg.setIndex([0, 1, 2, 0, 2, 3]);
  { const S = new Float32Array(SMAX * 4); for (let i = 0; i < SMAX * 4; i++) S[i] = R(); sg.setAttribute('aS', new THREE.InstancedBufferAttribute(S, 4)); }
  const stars = new THREE.Mesh(sg, new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      uniform sampler2D tA; uniform vec4 uMap; uniform float uT; uniform vec3 uCol[4]; uniform vec4 uStyle; attribute vec4 aS; varying vec2 vU; varying vec3 vC;
      float h(float n){return fract(sin(n)*43758.5453);}
      void main(){ float t=uT*(.32+.3*aS.z)+aS.w*9., c=floor(t), f=t-c; float a=h(c*1.7+aS.x*77.)*6.2832, r=sqrt(h(c*2.3+aS.y*55.))*.9;
        vec2 p=uMap.xy+uMap.z*.5+vec2(cos(a)*r*${RX.toFixed(1)},sin(a)*r*${RZ.toFixed(1)}); vec4 A=textureLod(tA,(p-uMap.xy)/uMap.z,0.);
        float k=pow(sin(3.14159*min(1.,f*2.6)),2.)*step(.15,A.y)*step(f,.385)*mix(.35,1.,A.z); float s=(.26+.4*aS.z*aS.z)*k;
        vec4 mv=viewMatrix*vec4(p.x,A.x+.16,p.y,1.); mv.xyz+=normalize(-mv.xyz)*.35; float ro=.35*(aS.x-.5), cr=cos(ro), sr=sin(ro);
        mv.xy+=mat2(cr,sr,-sr,cr)*position.xy*s; vU=position.xy; vC=mix(vec3(1.),aS.y<.3?uCol[3]:uCol[0],.35)*k*uStyle.w; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: /* glsl */`
      varying vec2 vU; varying vec3 vC;
      void main(){ vec2 a=abs(vU); float d=length(vU); float g=max(0.,1.-d); float ray=.02/(a.x*a.y*5.+.02)*g*g; float core=exp(-d*d*26.);
        gl_FragColor=vec4(vC*(ray*.9+core*1.5),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  stars.frustumCulled = false; stars.renderOrder = 3; stars.name = 'fieldGlints'; root.add(stars);

  function applyTier() {
    for (let k = 0; k < 3; k++) { const n = Math.min(Math.round(tier.n * SHARE[k]), kinds[k].geometry.attributes.aG.count); kinds[k].userData.n = n; kinds[k].geometry.instanceCount = n; kinds[k].castShadow = tier.cast > 0; }
    U.uGrow.value = tier.grow; sg.instanceCount = tier.stars; for (const l of loads) l.tier();
  }

  // surface height, depth, cavity, motion -> tA; slide phase, slide angle, normal.xz -> tB
  const { disp, phi, mot, dx, dz, texT, TILE, TN, NT } = sim, dil = new Uint8Array(NT);
  let parity = 0, pending = false;
  const ix = (x, z) => (x < 0 ? 0 : x >= N ? N - 1 : x) + (z < 0 ? 0 : z >= N ? N - 1 : z) * N;
  const W1 = 4, W2 = 9;
  function writeTextures(full = false) {
    let geo = full; parity ^= 1; pending = false;
    for (let t = 0; t < NT; t++) {
      const f = texT[t]; if (!f) continue; texT[t] = 0; const a = t % TN, b = t / TN | 0;
      if (f === 1) { for (let z = b * TILE, e = z + TILE; z < e; z++) for (let k = a * TILE + z * N, g = k + TILE; k < g; k++) { const o = k * 4 + 3; fA[o] = mot[k]; half(o); } continue; }
      geo = true;
      for (let z = b * TILE, e = z + TILE; z < e; z++) for (let k = a * TILE + z * N, g = k + TILE; k < g; k++) {
        const h = disp[k], o = k * 4;
        fA[o] = h > 0 ? h - SINK * Math.exp(-h / SINK) : -SINK; fA[o + 1] = h; fA[o + 3] = mot[k]; half(o); half(o + 1); half(o + 3);
        if (full || dataB[o] !== phi[k]) { dataB[o] = phi[k]; dataB[o + 1] = Math.atan2(dz[k], dx[k]); }
      }
      for (let q = Math.max(0, b - 1); q <= b + 1 && q < TN; q++) for (let p = Math.max(0, a - 1); p <= a + 1 && p < TN; p++) dil[p + q * TN] = 1;
    }
    // cavity shade and normals: half of the touched tiles per frame
    for (let t = 0; t < NT; t++) if (dil[t]) {
      if (!full && ((t + (t / TN | 0)) & 1) !== parity) { pending = true; continue; }
      dil[t] = 0; geo = true;
      const a = t % TN, b = t / TN | 0, x0 = a * TILE, z0 = b * TILE, inner = a > 1 && b > 1 && a < TN - 2 && b < TN - 2;
      for (let z = z0; z < z0 + TILE; z++) for (let x = x0; x < x0 + TILE; x++) {
        const k = x + z * N, h = disp[k], o = k * 4; let ao = 1;
        if (h > 0) {
          const near = inner ? disp[k - W1] + disp[k + W1] + disp[k - W1 * N] + disp[k + W1 * N] : disp[ix(x - W1, z)] + disp[ix(x + W1, z)] + disp[ix(x, z - W1)] + disp[ix(x, z + W1)];
          const far = inner ? disp[k - W2] + disp[k + W2] + disp[k - W2 * N] + disp[k + W2 * N] + disp[k - 6 - 6 * N] + disp[k + 6 - 6 * N] + disp[k - 6 + 6 * N] + disp[k + 6 + 6 * N]
            : disp[ix(x - W2, z)] + disp[ix(x + W2, z)] + disp[ix(x, z - W2)] + disp[ix(x, z + W2)] + disp[ix(x - 6, z - 6)] + disp[ix(x + 6, z - 6)] + disp[ix(x - 6, z + 6)] + disp[ix(x + 6, z + 6)];
          const c = (near * .25 - h) + (far * .125 - h) * .95 + .15; ao = c <= 0 ? 1.06 : Math.min(1.06, 1 / (1 + c * 1.9));
        }
        fA[o + 2] = ao; half(o + 2);
        dataB[o + 2] = (disp[ix(x - 2, z)] - disp[ix(x + 2, z)]) / (4 * CELL); dataB[o + 3] = (disp[ix(x, z - 2)] - disp[ix(x, z + 2)]) / (4 * CELL);
      }
    }
    tA.needsUpdate = true; if (geo) tB.needsUpdate = true;
  }

  const loads = [], loadGeo = [];
  function buildLoadGeo() {
    const L = makeRng(seed + 40);
    for (let k = 0; k < 3; k++) {
      const share = [.76, .18, .06][k], max = Math.ceil(LMAX * share), { g, G, Q } = instanced(forms[k], max), o1 = L(), o2 = L();
      for (let i = 0; i < max; i++) {
        const r = Math.sqrt((o1 + (i + 1) * .7548776662466927) % 1), a = ((o2 + (i + 1) * .5698402909980532) % 1) * 6.28318;
        G[i * 4] = Math.cos(a) * r; G[i * 4 + 1] = Math.sin(a) * r; G[i * 4 + 2] = sizeOf(k, L) * (k === 2 ? .86 : 1.06); G[i * 4 + 3] = L(); putQuat(Q, i, L);
      }
      g.userData.share = share; g.boundingSphere.set(new THREE.Vector3(), 2.6); loadGeo.push(g);
    }
    const rings = 7, seg = 28, pos = [0, 0, 0], idx = [], ag = [0, 0, 1, 0];
    for (let r = 1; r <= rings; r++) for (let s = 0; s < seg; s++) { const a = s / seg * 6.28318, q = r / rings; pos.push(0, 0, 0); ag.push(Math.cos(a) * q, Math.sin(a) * q, 1, 0); const b = 1 + (r - 1) * seg, n = (s + 1) % seg; if (r === 1) idx.push(0, 1 + n, 1 + s); else idx.push(b - seg + s, b - seg + n, b + s, b + s, b - seg + n, b + n); }
    const d = new THREE.BufferGeometry(); d.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); d.setAttribute('aG', new THREE.Float32BufferAttribute(ag, 4)); d.setAttribute('aQ', new THREE.Float32BufferAttribute(new Float32Array(ag.length), 4)); d.setIndex(idx);
    d.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2.6); loadGeo.push(d);
  }
  function createLoad(bucketGroup) {
    if (!loadGeo.length) buildLoadGeo();
    const u = { ...U, uFill: { value: 0 }, uJig: { value: 0 }, uGrow: { value: 1 }, uCol: { value: [0, 1, 2, 3].map(() => new THREE.Color()) }, uStyle: { value: new THREE.Vector4() }, uPatina: { value: new THREE.Vector4() } };
    const g = new THREE.Group(); g.name = 'load'; g.visible = false; bucketGroup.add(g);
    const meshes = loadGeo.map((geo, k) => {
      const defs = k === 3 ? { FIELD_LOAD: 1, FIELD_KIND: 0, FIELD_BASE_LOAD: 1 } : { FIELD_LOAD: 1, FIELD_KIND: k };
      const m = new THREE.Mesh(geo, surfMat(defs, LOAD_MAIN, u)); m.receiveShadow = true; m.frustumCulled = false; g.add(m); return m;
    });
    let target = 0, shown = 0, li = -1, jig = 0;
    const self = {
      set(fill, layerIndex = layer) { target = Math.max(0, Math.min(1.25, fill || 0)); if (layerIndex !== li) { li = layerIndex; setPalette(u, li); } },
      jiggle(power = 1) { jig = Math.min(1.2, jig + power * .5); },
      tick(dt) {
        const d = target - shown; if (Math.abs(d) < 5e-4) shown = target; else shown += d * (1 - Math.exp(-(d > 0 ? 14 : 9) * dt));
        jig *= Math.exp(-4.2 * dt); if (jig < .004) jig = 0;
        u.uFill.value = shown; u.uJig.value = jig; g.visible = shown > .003;
      },
      tier() { u.uGrow.value = tier.loadGrow; for (let k = 0; k < 3; k++) { const c = loadGeo[k]; c.instanceCount = Math.min(Math.round(tier.load * c.userData.share), c.attributes.aG.count); } },
      group: g, meshes,
    };
    loads.push(self); self.tier(); self.set(0, layer); return self;
  }

  let molding = true;
  function setLayer(i, remaining = 1) {
    layer = Math.max(0, i | 0); sim.rebuild(hillOf(layer), remaining); setPalette(U, layer); sim.update(0); writeTextures(true);
  }

  applyTier(); setPalette(U, 0);
  return {
    setLayer, dig: sim.dig, suck: sim.suck, blast: sim.blast, takeAnywhere: sim.takeAnywhere, heightAt: sim.heightAt,
    topPoint: sim.topPoint, randomPoint: sim.randomPoint, edgePoint: sim.edgePoint, createLoad,
    get remaining() { return sim.remaining; },
    update(dt) { if (molding && time > 2 && dt < .04) molding = sim.prebuild(HILLS, .8); time = (time + dt) % 3600; U.uT.value = time; if (sim.update(dt) || pending) writeTextures(); for (let i = 0; i < loads.length; i++) loads[i].tick(dt); },
    setQuality(q) { if (TIERS[q]) { tier = TIERS[q]; applyTier(); } },
    pickColor() { const L = layerAt(layer), r = Math.random(); return r < .56 ? L.colors[0] : r < .76 ? L.colors[1] : r < .92 ? L.colors[2] : L.gem; },
    // optional extra: floating crumbs follow a raised lava surface
    setLavaLevel(y) { U.uLava.value = y || 0; },
    root, sim,
  };
}
