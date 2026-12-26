import * as T from 'three';
import { U } from './lit.js';
import { ss } from './util.js';
const K = ['uRockA', 'uRockB', 'uRockC', 'uRockD', 'uCryA', 'uCryB', 'uCryC', 'uFogA', 'uFogB', 'uLavaA', 'uLavaB', 'uLavaC', 'uLavaLight', 'uShaft', 'uOre', 'uSheen', 'sun', 'sky', 'ground', 'shadow', 'high'];
const N = ['sunI', 'hemiI', 'sat', 'expo'];
const D = [
  { uRockA: '#74545c', uRockB: '#2e3260', uRockC: '#b06c5a', uRockD: '#1a0c0c', uCryA: '#2ff0c4', uCryB: '#ff8a3a', uCryC: '#18c8a0', uFogA: '#265070', uFogB: '#a3360e', uLavaA: '#ffc34a', uLavaB: '#ff4a0a', uLavaC: '#2a0705', uLavaLight: '#ff5212', uShaft: '#ffc890', uOre: '#26c8a2', uSheen: '#1c120a', sun: '#ffdcb4', sky: '#86a8c0', ground: '#8a3c28', shadow: '#08202a', high: '#fff0dc', sunI: 3.5, hemiI: 1.02, sat: 1.08, expo: 1 },
  { uRockA: '#774a80', uRockB: '#35204e', uRockC: '#b8638c', uRockD: '#140a1a', uCryA: '#22ccff', uCryB: '#c83cff', uCryC: '#ff2560', uFogA: '#5e2a78', uFogB: '#96280f', uLavaA: '#ffc34a', uLavaB: '#ff4a0a', uLavaC: '#2a0509', uLavaLight: '#ff4e14', uShaft: '#d8b0ff', uOre: '#ffb018', uSheen: '#180c1c', sun: '#ffe6cc', sky: '#8a7cff', ground: '#8a2c3a', shadow: '#150a30', high: '#fff2dc', sunI: 3.5, hemiI: 1.05, sat: 1.1, expo: 1 },
  { uRockA: '#5b93bd', uRockB: '#1f4478', uRockC: '#bfeaf8', uRockD: '#0a1424', uCryA: '#38e6ff', uCryB: '#3a7cff', uCryC: '#c8f6ff', uFogA: '#1d69a0', uFogB: '#6a2a3c', uLavaA: '#ffb95a', uLavaB: '#ff3c12', uLavaC: '#220612', uLavaLight: '#ff5428', uShaft: '#a8ecff', uOre: '#a8f2ff', uSheen: '#5a90b0', sun: '#eaf6ff', sky: '#7cc4ff', ground: '#3a4a9a', shadow: '#04183a', high: '#f0fbff', sunI: 3.4, hemiI: 1.27, sat: 1.08, expo: 1 },
  { uRockA: '#453a68', uRockB: '#1c1636', uRockC: '#6a48b0', uRockD: '#07050c', uCryA: '#86ff3a', uCryB: '#a44cff', uCryC: '#2affa0', uFogA: '#183a44', uFogB: '#1f6a14', uLavaA: '#eaff70', uLavaB: '#3ccc0c', uLavaC: '#04140a', uLavaLight: '#54f01e', uShaft: '#b8a0ff', uOre: '#74f03a', uSheen: '#6a48c0', sun: '#dcd2ff', sky: '#7a68e0', ground: '#1c5a2a', shadow: '#0a0620', high: '#f4ffe0', sunI: 3.3, hemiI: 1.19, sat: 1.08, expo: 1.02 },
  { uRockA: '#6c3388', uRockB: '#2a1668', uRockC: '#e0923c', uRockD: '#14041c', uCryA: '#ffc02e', uCryB: '#ff40c8', uCryC: '#ff7048', uFogA: '#6a2494', uFogB: '#c02c5c', uLavaA: '#ffc070', uLavaB: '#ff1c78', uLavaC: '#30022c', uLavaLight: '#ff3488', uShaft: '#ffd890', uOre: '#ffc040', uSheen: '#3a1830', sun: '#ffe8c4', sky: '#e070ff', ground: '#8a2468', shadow: '#180634', high: '#fff4d0', sunI: 3.5, hemiI: 1.10, sat: 1.08, expo: 1 },
].map((d) => { const o = {}; for (const k of K) o[k] = new T.Color(d[k]); for (const k of N) o[k] = d[k]; return o; });

export function createThemes({ sun, hemi, scene, post }) {
  const cur = {}, from = {}; for (const k of K) { cur[k] = D[1][k].clone(); from[k] = D[1][k].clone(); } for (const k of N) cur[k] = from[k] = D[1][k];
  let to = D[1], t = 1; const ice = new T.Color('#2fa8ff'), red = new T.Color('#ff2a08'), cold = new T.Color('#bfe6ff'), tmp = new T.Color();
  const mix = (k) => { for (const c of K) cur[c].lerpColors(from[c], to[c], k); for (const n of N) cur[n] = from[n] + (to[n] - from[n]) * k; };
  const apply = (anger, frost, flick) => {
    for (const k of K) if (U[k]) U[k].value.copy(cur[k]);
    const L = U.uLavaLight.value; L.lerp(red, anger * .3).multiplyScalar((1.05 + anger * .35) * flick); L.lerp(tmp.copy(ice).multiplyScalar(.85), frost * .95);
    U.uFogB.value.lerp(red, anger * .25).lerp(tmp.copy(ice).multiplyScalar(.3), frost * .9);
    sun.color.copy(cur.sun).lerp(red, anger * .3).lerp(cold, frost * .5); sun.intensity = cur.sunI * (1 - anger * .22);
    hemi.color.copy(cur.sky); hemi.groundColor.copy(cur.ground); hemi.intensity = cur.hemiI;
    scene.background.copy(cur.uFogA).multiplyScalar(.6); scene.fog.color.copy(cur.uFogA);
    post.shadow.copy(cur.shadow); post.high.copy(cur.high); post.sat.value = cur.sat; post.expo.value = cur.expo;
  };
  return {
    cur, set(i, now) { for (const k of K) from[k].copy(cur[k]); for (const n of N) from[n] = cur[n]; to = D[i] || D[1]; t = now ? 1 : 0; if (now) mix(1); },
    update(dt, anger, frost, flick) { if (t < 1) { t = Math.min(1, t + dt / 1.5); mix(ss(0, 1, t)); } apply(anger, frost, flick); },
  };
}
