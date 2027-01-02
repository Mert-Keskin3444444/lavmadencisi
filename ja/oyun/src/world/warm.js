import * as T from 'three';

// Shader programs exist in two sets: 'hdr' (medium and up: float target, sun shadows) and 'direct' (low: straight to the canvas, no shadows).
// prepare() compiles a set ahead of time, in slices small enough to run while the game is being played.
export function createWarmer({ renderer, scene, camera, sun, hemi, target, supported, passes, terrain }) {
  const sets = {}, grounds = {}, kind = (q) => (q === 'low' || !supported ? 'direct' : 'hdr'), gap = () => new Promise((r) => setTimeout(r, 12));
  // stand-in scene with its own lights, so the live light state never changes
  function stage(k) {
    const s = new T.Scene(), l = new T.DirectionalLight(sun.color, 1); s.background = scene.background; s.fog = scene.fog; s.environment = scene.environment; s.environmentIntensity = scene.environmentIntensity;
    l.castShadow = k === 'hdr'; s.add(l, new T.HemisphereLight(hemi.color, hemi.groundColor, 1)); return s;
  }
  const compile = (o, k, s) => { const rt = renderer.getRenderTarget(), sh = renderer.shadowMap.enabled; renderer.setRenderTarget(k === 'hdr' ? target() : null); renderer.shadowMap.enabled = k === 'hdr'; const kids = o.children; o.children = []; renderer.compile(o, camera, s); o.children = kids; renderer.setRenderTarget(rt); renderer.shadowMap.enabled = sh; };
  // the shadow pass and the full-screen passes have programs of their own; left out, they would all compile in the frame that raises the quality
  const shown = (o) => { if (o.userData.soon) return true; for (; o; o = o.parent) if (!o.visible) return false; return true; };
  function extras(want, screens) {
    const s = stage('hdr'); s.fog = null; // three draws shadows without a scene, so without fog
    const jobs = [], seen = new Set(), plain = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), empty = new T.Scene(), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false;
    scene.traverse((o) => {
      if (!o.isMesh || !(o.castShadow || o.customDepthMaterial) || !want(o)) return; const m = o.material, side = m.shadowSide ?? (m.side === T.FrontSide ? T.BackSide : m.side === T.BackSide ? T.FrontSide : T.DoubleSide), d = o.customDepthMaterial || plain, id = d.uuid + (o.isInstancedMesh ? 'i' : '') + (o.instanceColor ? 'c' : '') + side;
      if (seen.has(id)) return; seen.add(id); jobs.push(() => { d.side = side; o.material = d; compile(o, 'hdr', s); o.material = m; });
    });
    for (const [m, screen, only] of passes) if (screens(only)) jobs.push(() => { const rt = renderer.getRenderTarget(); quad.material = m; renderer.setRenderTarget(screen ? null : target()); renderer.compile(quad, camera, empty); renderer.setRenderTarget(rt); });
    return jobs;
  }
  async function batch(k, budget, onProgress, want, seen, screens) {
    const s = stage(k), list = [], old = new Set(renderer.info.programs);
    scene.traverse((o) => { if (!o.isMesh || o.userData.noWarm || !want(o)) return; const id = o.material.uuid + (o.isInstancedMesh ? 'i' : '') + (o.receiveShadow ? 's' : ''); if (!seen.has(id)) { seen.add(id); list.push(o); } });
    let t = performance.now(); for (const o of [...list.map((o) => () => compile(o, k, s)), ...(k === 'hdr' ? extras(want, screens) : [])]) { o(); if (performance.now() - t > budget) { await gap(); t = performance.now(); } }
    const fresh = renderer.info.programs.filter((p) => !old.has(p)), n = fresh.length, from = performance.now(); let wait = fresh;
    while (wait.length && performance.now() - from < 20000) { wait = wait.filter((p) => !p.isReady()); onProgress?.(1 - wait.length / n); if (wait.length) await gap(); }
    t = performance.now(); for (const p of fresh) { p.getUniforms(); p.getAttributes(); if (performance.now() - t > budget) { await gap(); t = performance.now(); } } // first use reads the program back
  }
  // split: what is on the screen comes first and `start` resolves, the hidden rest follows in small slices
  async function run(k, budget, onProgress, split, started) {
    const seen = new Set(), mine = (only) => !split || !only || (only === 'medium') === (split === 'medium'); if (split) { await batch(k, budget, onProgress, shown, seen, mine); sets[k].begun = true; started(); await gap(); budget = 1.5; onProgress = null; }
    await batch(k, budget, onProgress, () => true, seen, split ? (only) => !mine(only) : mine); sets[k].done = sets[k].begun = true; started();
  }
  // that tier's ground mesh, shaped a slice at a time
  async function ground(q, budget) { let t = performance.now(); for (const _ of terrain.build(q)) if (performance.now() - t > budget) { await gap(); t = performance.now(); } }
  return {
    ready: (q) => !!sets[kind(q)]?.done && terrain.built(q),
    begun: (q) => !!sets[kind(q)]?.begun, // what is on the screen is ready
    // compiling in the background needs a browser that does it on another thread
    parallel: renderer.extensions.has('KHR_parallel_shader_compile'),
    start(q, budget, onProgress) { const k = kind(q); return new Promise((r) => { sets[k] = { done: false }; sets[k].job = run(k, budget, onProgress, q, r); }); },
    prepare(q, budget = 1.5, onProgress) {
      const k = kind(q), g = q === 'low' ? 'low' : 'high'; if (!sets[k]) { sets[k] = { done: false }; sets[k].job = run(k, budget, onProgress, '', () => {}); }
      return Promise.all([sets[k].job, grounds[g] ||= ground(q, budget)]);
    },
  };
}
