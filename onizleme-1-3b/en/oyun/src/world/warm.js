import * as T from 'three';

// Shader programs exist in two sets: 'hdr' (medium and up: float target, sun shadows) and 'direct' (low: straight to the canvas, no shadows).
// prepare() compiles a set ahead of time, in slices small enough to run while the game is being played.
export function createWarmer({ renderer, scene, camera, sun, hemi, target, supported }) {
  const sets = {}, kind = (q) => (q === 'low' || !supported ? 'direct' : 'hdr'), gap = () => new Promise((r) => setTimeout(r, 12));
  // stand-in scene with its own lights, so the live light state never changes
  function stage(k) {
    const s = new T.Scene(), l = new T.DirectionalLight(sun.color, 1); s.background = scene.background; s.fog = scene.fog; s.environment = scene.environment; s.environmentIntensity = scene.environmentIntensity;
    l.castShadow = k === 'hdr'; s.add(l, new T.HemisphereLight(hemi.color, hemi.groundColor, 1)); return s;
  }
  const compile = (o, k, s) => { const rt = renderer.getRenderTarget(), sh = renderer.shadowMap.enabled; renderer.setRenderTarget(k === 'hdr' ? target() : null); renderer.shadowMap.enabled = k === 'hdr'; const kids = o.children; o.children = []; renderer.compile(o, camera, s); o.children = kids; renderer.setRenderTarget(rt); renderer.shadowMap.enabled = sh; };
  async function run(k, budget, onProgress) {
    const s = stage(k), list = [], seen = new Set(), old = new Set(renderer.info.programs);
    scene.traverse((o) => { if (!o.isMesh || o.userData.noWarm) return; const id = o.material.uuid + (o.isInstancedMesh ? 'i' : '') + (o.receiveShadow ? 's' : ''); if (!seen.has(id)) { seen.add(id); list.push(o); } });
    let t = performance.now(); for (const o of list) { compile(o, k, s); if (performance.now() - t > budget) { await gap(); t = performance.now(); } }
    const fresh = renderer.info.programs.filter((p) => !old.has(p)), n = fresh.length, from = performance.now(); let wait = fresh;
    while (wait.length && performance.now() - from < 20000) { wait = wait.filter((p) => !p.isReady()); onProgress?.(1 - wait.length / n); if (wait.length) await gap(); }
    t = performance.now(); for (const p of fresh) { p.getUniforms(); p.getAttributes(); if (performance.now() - t > budget) { await gap(); t = performance.now(); } } // first use reads the program back
    sets[k].done = true;
  }
  return {
    ready: (q) => !!sets[kind(q)]?.done,
    prepare(q, budget = 1.5, onProgress) { const k = kind(q); if (!sets[k]) { sets[k] = { done: false }; sets[k].job = run(k, budget, onProgress); } return sets[k].job; },
  };
}
