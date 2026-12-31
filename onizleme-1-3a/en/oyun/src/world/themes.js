import * as T from 'three';
import { U } from './lit.js';
import { ss } from './util.js';
import { layerAt } from '../config.js';
const K = ['uRockA', 'uRockB', 'uRockC', 'uRockD', 'uCryA', 'uCryB', 'uCryC', 'uFogA', 'uFogB', 'uLavaA', 'uLavaB', 'uLavaC', 'uLavaLight', 'uShaft', 'uOre', 'uSheen', 'sun', 'sky', 'ground', 'shadow', 'high'];
const N = ['sunI', 'hemiI', 'sat', 'expo'];
const D = [
  { uRockA: '#74545c', uRockB: '#2e3260', uRockC: '#b06c5a', uRockD: '#1a0c0c', uCryA: '#2ff0c4', uCryB: '#ff8a3a', uCryC: '#18c8a0', uFogA: '#265070', uFogB: '#a3360e', uLavaA: '#ffc34a', uLavaB: '#ff4a0a', uLavaC: '#2a0705', uLavaLight: '#ff5212', uShaft: '#ffc890', uOre: '#26c8a2', uSheen: '#1c120a', sun: '#ffdcb4', sky: '#86a8c0', ground: '#8a3c28', shadow: '#08202a', high: '#fff0dc', sunI: 3.5, hemiI: 1.02, sat: 1.08, expo: 1 },
  { uRockA: '#774a80', uRockB: '#35204e', uRockC: '#b8638c', uRockD: '#140a1a', uCryA: '#22ccff', uCryB: '#c83cff', uCryC: '#ff2560', uFogA: '#5e2a78', uFogB: '#96280f', uLavaA: '#ffc34a', uLavaB: '#ff4a0a', uLavaC: '#2a0509', uLavaLight: '#ff4e14', uShaft: '#d8b0ff', uOre: '#ffb018', uSheen: '#180c1c', sun: '#ffe6cc', sky: '#8a7cff', ground: '#8a2c3a', shadow: '#150a30', high: '#fff2dc', sunI: 3.5, hemiI: 1.05, sat: 1.1, expo: 1 },
  { uRockA: '#5b93bd', uRockB: '#1f4478', uRockC: '#bfeaf8', uRockD: '#0a1424', uCryA: '#38e6ff', uCryB: '#3a7cff', uCryC: '#c8f6ff', uFogA: '#1d69a0', uFogB: '#6a2a3c', uLavaA: '#ffb95a', uLavaB: '#ff3c12', uLavaC: '#220612', uLavaLight: '#ff5428', uShaft: '#a8ecff', uOre: '#a8f2ff', uSheen: '#5a90b0', sun: '#eaf6ff', sky: '#7cc4ff', ground: '#3a4a9a', shadow: '#04183a', high: '#f0fbff', sunI: 3.4, hemiI: 1.27, sat: 1.08, expo: 1 },
  { uRockA: '#453a68', uRockB: '#1c1636', uRockC: '#6a48b0', uRockD: '#07050c', uCryA: '#86ff3a', uCryB: '#a44cff', uCryC: '#2affa0', uFogA: '#183a44', uFogB: '#1f6a14', uLavaA: '#eaff70', uLavaB: '#3ccc0c', uLavaC: '#04140a', uLavaLight: '#54f01e', uShaft: '#b8a0ff', uOre: '#74f03a', uSheen: '#6a48c0', sun: '#dcd2ff', sky: '#7a68e0', ground: '#1c5a2a', shadow: '#0a0620', high: '#f4ffe0', sunI: 3.3, hemiI: 1.19, sat: 1.08, expo: 1.02 },
  { uRockA: '#6c3388', uRockB: '#2a1668', uRockC: '#e0923c', uRockD: '#14041c', uCryA: '#ffc02e', uCryB: '#ff40c8', uCryC: '#ff7048', uFogA: '#6a2494', uFogB: '#c02c5c', uLavaA: '#ffc070', uLavaB: '#ff1c78', uLavaC: '#30022c', uLavaLight: '#ff3488', uShaft: '#ffd890', uOre: '#ffc040', uSheen: '#3a1830', sun: '#ffe8c4', sky: '#e070ff', ground: '#8a2468', shadow: '#180634', high: '#fff4d0', sunI: 3.5, hemiI: 1.10, sat: 1.08, expo: 1 },
  // 5 ruby furnace, 6 emerald garden, 7 storm well, 8 star mine, 9 core of the Earth
  { uRockA: '#6a5668', uRockB: '#2e2444', uRockC: '#b07a68', uRockD: '#16060a', uCryA: '#ff4a62', uCryB: '#ffb03a', uCryC: '#ff2038', uFogA: '#3c2858', uFogB: '#a04414', uLavaA: '#fff0a0', uLavaB: '#ff8414', uLavaC: '#3a0c04', uLavaLight: '#ff8a34', uShaft: '#ffb890', uOre: '#ff4058', uSheen: '#241420', sun: '#ffe8d0', sky: '#a894c8', ground: '#8a4a2c', shadow: '#140a24', high: '#fff0d8', sunI: 3.5, hemiI: 1.05, sat: 1.08, expo: 1 },
  { uRockA: '#4a7a5c', uRockB: '#173a3c', uRockC: '#9ac86a', uRockD: '#07140e', uCryA: '#3affa0', uCryB: '#ff7ad8', uCryC: '#c8ff5a', uFogA: '#1c5a50', uFogB: '#7a4a10', uLavaA: '#ffd460', uLavaB: '#ff7a14', uLavaC: '#241004', uLavaLight: '#ff8428', uShaft: '#d8ffb0', uOre: '#3af090', uSheen: '#2a6a48', sun: '#fff4d0', sky: '#7ad8b0', ground: '#5a5a20', shadow: '#042018', high: '#f8ffe0', sunI: 3.5, hemiI: 1.15, sat: 1.1, expo: 1 },
  { uRockA: '#4a5688', uRockB: '#1a1e4a', uRockC: '#8a9ae0', uRockD: '#070814', uCryA: '#ffe94a', uCryB: '#5a8cff', uCryC: '#b0d0ff', uFogA: '#222c70', uFogB: '#1a4a8a', uLavaA: '#d8f4ff', uLavaB: '#2a8cff', uLavaC: '#04102a', uLavaLight: '#4a9cff', uShaft: '#c0d0ff', uOre: '#7aa0ff', uSheen: '#3a4a90', sun: '#e8f0ff', sky: '#7a90ff', ground: '#2a4a8a', shadow: '#060a30', high: '#f4f8ff', sunI: 3.3, hemiI: 1.2, sat: 1.08, expo: 1.02 },
  { uRockA: '#4c3c7a', uRockB: '#161038', uRockC: '#8a6ad0', uRockD: '#06040e', uCryA: '#5cf2ff', uCryB: '#ffd86a', uCryC: '#d08aff', uFogA: '#2a1a68', uFogB: '#6a2a8a', uLavaA: '#ffe4ff', uLavaB: '#a84aff', uLavaC: '#12042a', uLavaLight: '#b860ff', uShaft: '#fff0c0', uOre: '#d8c4ff', uSheen: '#4a3a90', sun: '#fff2d8', sky: '#9a80ff', ground: '#4a2a8a', shadow: '#0a0630', high: '#fff8e0', sunI: 3.4, hemiI: 1.18, sat: 1.08, expo: 1.02 },
  { uRockA: '#8a6a4a', uRockB: '#4a2a1c', uRockC: '#f0c070', uRockD: '#1c0c04', uCryA: '#ffffff', uCryB: '#ffc040', uCryC: '#ff6a2a', uFogA: '#8a4a20', uFogB: '#d06a14', uLavaA: '#ffffe0', uLavaB: '#ffb020', uLavaC: '#5a1c02', uLavaLight: '#ffa030', uShaft: '#fff0c8', uOre: '#ffe08a', uSheen: '#5a3a14', sun: '#fff4dc', sky: '#ffc890', ground: '#b05a1c', shadow: '#301004', high: '#fffaf0', sunI: 3.3, hemiI: 1.1, sat: 1.06, expo: .97 },
].map((d) => { const o = {}; for (const k of K) o[k] = new T.Color(d[k]); for (const k of N) o[k] = d[k]; return o; });

// Endless layers: rock and light lean toward the ore colour, the lava takes one of six colours that still read as lava.
const LAVAS = [['#ffc34a', '#ff4a0a', '#2a0705'], ['#eaff70', '#3ccc0c', '#04140a'], ['#ffc070', '#ff1c78', '#30022c'], ['#d8f4ff', '#2a8cff', '#04102a'], ['#ffe4ff', '#a84aff', '#12042a'], ['#fff0a0', '#ff8a10', '#3a0a02']];
// each stretch of ten layers has its own mood: which lavas it may use, how colourful and how bright the rock is, how strong the daylight is, and the hue of the rock (none: it answers the ore)
const MOOD = [[[0, 5], .26, .33, 3.4], [[3, 3, 4], .5, .46, 3.7, .57], [[0, 5], .09, .34, 3.2, .62], [[1, 1, 5], .42, .27, 3.1, .38], [[0, 5, 0], .52, .46, 3.9, .08], [[3, 1, 3], .56, .26, 2.9, .5], [[4, 2, 3], .5, .42, 3.5, .78], [[0, 2, 0], .4, .22, 2.9, .99], [[4, 3, 2], .55, .17, 2.6, .69], [[1, 2, 4, 5], .2, .24, 3.2]];
const mood = (i) => MOOD[Math.floor(i / 10) % 10];
const hot = (i) => { const l = mood(i)[0]; return LAVAS[l[i % l.length]]; };
export const lavaOf = (i) => (i < D.length ? '#' + D[i].uLavaB.getHexString() : hot(i)[1]);
const deep = new Map();
function themeAt(i) {
  if (D[i]) return D[i]; let o = deep.get(i); if (o) return o;
  const h = layerAt(i).hue, H = (d, s, l) => new T.Color().setHSL((((h + d) % 1) + 1) % 1, s, l), [a, b, c] = hot(i).map((x) => new T.Color(x)), [, rs, rl, sunI, hue] = mood(i), side = (hue === undefined ? (i % 2 ? .52 : .08) : hue - h) + (i % 5 - 2) * .022;
  o = { uRockA: H(side, rs, rl), uRockB: H(side + .04, Math.min(1, rs * 1.5), rl * .5), uRockC: H(side - .06, Math.min(1, rs * 1.5), Math.min(.72, rl * 1.5)), uRockD: H(side + .02, .4, .05), uCryA: H(0, 1, .6), uCryB: H(.45, 1, .62), uCryC: H(.12, 1, .58), uFogA: H(.54, .5, .27), uFogB: b.clone().lerp(H(.1, .8, .3), .5).multiplyScalar(.7), uLavaA: a, uLavaB: b, uLavaC: c, uLavaLight: b.clone().lerp(a, .15), uShaft: H(.04, 1, .84), uOre: H(0, .9, .58), uSheen: H(.5, .4, .22), sun: H(.06, 1, .9), sky: H(.5, .7, .7), ground: b.clone().multiplyScalar(.45).lerp(H(.5, .5, .3), .4), shadow: H(.55, .7, .1), high: new T.Color('#fff6e4'), sunI, hemiI: 1.14, sat: 1.08, expo: 1 };
  if (deep.size > 40) deep.clear(); deep.set(i, o); return o;
}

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
    cur, set(i, now) { for (const k of K) from[k].copy(cur[k]); for (const n of N) from[n] = cur[n]; to = themeAt(i); t = now ? 1 : 0; if (now) mix(1); },
    update(dt, anger, frost, flick) { if (t < 1) { t = Math.min(1, t + dt / 1.5); mix(ss(0, 1, t)); } apply(anger, frost, flick); },
  };
}
