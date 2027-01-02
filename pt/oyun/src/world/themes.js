import * as T from 'three';
import { U } from './lit.js';
import { ss } from './util.js';
import { layerAt } from '../config.js';
import { ST } from './regions/stage.js';
import { swing, linear } from './regions/skin.js';
import { FROM, mixOf, viewOf, coated } from '../deep.js';
const K = ['uRockA', 'uRockB', 'uRockC', 'uRockD', 'uCryA', 'uCryB', 'uCryC', 'uFogA', 'uFogB', 'uLavaA', 'uLavaB', 'uLavaC', 'uLavaLight', 'uShaft', 'uOre', 'uSheen', 'sun', 'sky', 'ground', 'shadow', 'high', 'uS0', 'uS1', 'uS2', 'uS3', 'uS4', 'uTA', 'uTB', 'uTC'];
const N = ['sunI', 'hemiI', 'sat', 'expo'];
// rock: floor, cliff, bands, burnt shore | cry: the three crystal colours | fog: far, low | lava: hot, body, crust, light | s: sky top, horizon, far shapes, near shapes, accent | t: three tints of the scenery
const pal = (o) => { const r = {}, put = (k, v) => k.forEach((n, i) => { if (v?.[i]) r[n] = v[i]; }); put(['uRockA', 'uRockB', 'uRockC', 'uRockD'], o.rock); put(['uCryA', 'uCryB', 'uCryC'], o.cry); put(['uFogA', 'uFogB'], o.fog); put(['uLavaA', 'uLavaB', 'uLavaC', 'uLavaLight'], o.lava); put(['uS0', 'uS1', 'uS2', 'uS3', 'uS4'], o.s); put(['uTA', 'uTB', 'uTC'], o.t); put(['sun', 'sky', 'ground'], o.light); put(['shadow', 'high'], o.post); put(['uShaft', 'uOre', 'uSheen'], o.more); if (o.k) N.forEach((n, i) => { r[n] = o.k[i]; }); return r; };
// ---------- the first ten layers ----------
const D = [
  { rock: ['#74545c', '#2e3260', '#b06c5a', '#1a0c0c'], cry: ['#2ff0c4', '#ff8a3a', '#18c8a0'], fog: ['#1f5a6a', '#a3360e'], lava: ['#ffc34a', '#ff4a0a', '#2a0705', '#ff5212'], s: ['#0a3444', '#ff8a3c', '#2f7a80', '#123a44', '#3affd0'], t: ['#ff9a5c', '#2ff0c4', '#ffd0a0'], light: ['#ffdcb4', '#86a8c0', '#8a3c28'], post: ['#08202a', '#fff0dc'], more: ['#ffc890', '#26c8a2', '#1c120a'], k: [3.5, 1.02, 1.08, 1] },
  { rock: ['#7a4a86', '#3a2058', '#e0a040', '#1c0a14'], cry: ['#ffc23a', '#c83cff', '#ff2560'], fog: ['#6a3a68', '#b8640e'], lava: ['#fff2b0', '#ffae0c', '#6a2c02', '#ffa828'], s: ['#3a1650', '#ffc850', '#a85a78', '#4a1e58', '#fff0a0'], t: ['#ffc83a', '#ff2f5f', '#fff0b0'], light: ['#fff0cc', '#a08aff', '#a05a1c'], post: ['#1c0a30', '#fff6dc'], more: ['#ffe08a', '#ffb018', '#2a1a10'], k: [3.7, 1.08, 1.1, 1] },
  { rock: ['#7ab4dc', '#24508c', '#d8f4ff', '#0c1c34'], cry: ['#38e6ff', '#7a8cff', '#ffa8ec'], fog: ['#2a7cc0', '#1c5ab0'], lava: ['#eafcff', '#26aaff', '#04214e', '#48bcff'], s: ['#0c2c7a', '#8ae4ff', '#4a9ae0', '#1c4ca0', '#ffffff'], t: ['#7fe9ff', '#ff8ce0', '#f4fbff'], light: ['#f2faff', '#8accff', '#3a5ab0'], post: ['#04183a', '#f0fbff'], more: ['#c8f4ff', '#a8f2ff', '#6aa0c0'], k: [3.6, 1.3, 1.1, 1] },
  { rock: ['#3a3054', '#171030', '#5a3c9c', '#06040a'], cry: ['#86ff3a', '#a44cff', '#2affa0'], fog: ['#122c38', '#1f6a14'], lava: ['#eaff70', '#3ccc0c', '#04140a', '#54f01e'], s: ['#05060f', '#3a9a3a', '#1d2a44', '#0c0a1c', '#9dff5a'], t: ['#6a4cc0', '#9dff5a', '#c08bff'], light: ['#cfc4ff', '#7a68e0', '#1c5a2a'], post: ['#0a0620', '#f4ffe0'], more: ['#a8ff9a', '#74f03a', '#6a48c0'], k: [2.9, 1.1, 1.08, 1.02] },
  { rock: ['#8a2c5c', '#4a1240', '#e0607a', '#1c0412'], cry: ['#ffc02e', '#ff40c8', '#ff3a6a'], fog: ['#6a1450', '#c02c4c'], lava: ['#ffd0a0', '#ff1c60', '#30021c', '#ff3478'], s: ['#2a0424', '#ff5a8a', '#8a1c50', '#3c0830', '#ffd86a'], t: ['#ff4fa8', '#ffe27a', '#ff2a5a'], light: ['#ffe0d0', '#ff78d8', '#8a2448'], post: ['#200428', '#fff0d8'], more: ['#ffc0a8', '#ffc040', '#4a1830'], k: [3.3, 1.1, 1.08, 1] },
  { rock: ['#7c3a34', '#3c141c', '#e07a40', '#180406'], cry: ['#ff4a62', '#ffb03a', '#ff2038'], fog: ['#5a1a1c', '#c0480c'], lava: ['#fffbe0', '#ff8a1c', '#5a0c04', '#ff8a34'], s: ['#26060c', '#ff9a2c', '#8a2c20', '#34090e', '#ffe08a'], t: ['#ff4a5e', '#ffb03a', '#b3122f'], light: ['#ffe2c4', '#d08a80', '#a04018'], post: ['#1c0608', '#fff0d0'], more: ['#ffc08a', '#ff4058', '#3a1410'], k: [3.4, 1.02, 1.1, 1] },
  { rock: ['#6cae48', '#2f6a58', '#c8e07a', '#0c2a22'], cry: ['#3affa0', '#ff7ad8', '#c8ff5a'], fog: ['#4aa89a', '#3a8a60'], lava: ['#eafff4', '#16c89c', '#03463c', '#4ae8b8'], s: ['#2f9ac8', '#fff0b0', '#6ac89a', '#2c7a60', '#ff9ae0'], t: ['#35e08a', '#ff7ad8', '#d2ffd0'], light: ['#fff6d0', '#a0e8e0', '#5a8a30'], post: ['#04282c', '#fcffe4'], more: ['#fff8c0', '#3af090', '#3a7a4a'], k: [4.0, 1.3, 1.1, 1] },
  { rock: ['#55648a', '#1c2648', '#8a9cd0', '#0a0e1c'], cry: ['#ffe94a', '#5a8cff', '#b0d0ff'], fog: ['#1c2a50', '#1a3a7a'], lava: ['#eaf6ff', '#2f74ff', '#040c28', '#4a86ff'], s: ['#0a1026', '#5a78b0', '#26365c', '#0e1730', '#cfe4ff'], t: ['#6a8cff', '#ffe94a', '#e6efff'], light: ['#c8d8ff', '#6a88d8', '#22407a'], post: ['#050a26', '#f0f6ff'], more: ['#a8c0ff', '#7aa0ff', '#4a5a90'], k: [2.5, 1.15, 1.02, 1.02] },
  { rock: ['#5c4c96', '#201650', '#b48ae8', '#0a0620'], cry: ['#5cf2ff', '#ffd86a', '#ff9ae8'], fog: ['#3c2a80', '#8a3a9a'], lava: ['#fff4ff', '#8a5cff', '#0e0438', '#a878ff'], s: ['#0a0a38', '#ff8ac0', '#5a3a98', '#241858', '#fff0b0'], t: ['#c9b6ff', '#ffe08a', '#5cf2ff'], light: ['#ffeedd', '#9a88ff', '#6a3a8a'], post: ['#0a0630', '#fff8e8'], more: ['#fff0c0', '#d8c4ff', '#4a3a90'], k: [3.1, 1.2, 1.08, 1.02] },
  { rock: ['#7a4c30', '#34180e', '#ffc060', '#160602'], cry: ['#ffffff', '#ffc040', '#ff6a2a'], fog: ['#6a2c0c', '#d06a14'], lava: ['#ffffe8', '#ffa414', '#7a1a02', '#ffa030'], s: ['#160402', '#ff9a20', '#7a2404', '#260a04', '#fff6c8'], t: ['#ffb02e', '#ff5a2a', '#fff0b8'], light: ['#fff0d4', '#ffb070', '#b05a1c'], post: ['#241004', '#fffaf0'], more: ['#fff0c8', '#ffe08a', '#5a3a14'], k: [3.4, 1.08, 1.08, .97] },
].map(pal);
// ---------- the nine deeper regions: a look of their own, then one mood after another as the layers go by ----------
const R = [
  { base: { rock: ['#e4f2ff', '#4486c4', '#9ad8f4', '#38587c'], cry: ['#5ce8ff', '#6a9cff', '#d8f8ff'], fog: ['#285c96', '#7a3a4a'], lava: ['#ffd868', '#ff5a10', '#3c0c10', '#ff6a28'], s: ['#061236', '#2a7aa0', '#4478ac', '#dcf0ff', '#3affa0'], t: ['#bfeaff', '#ff8a3a', '#ffffff'], light: ['#e4f2ff', '#8ac4ff', '#5a5aa0'], post: ['#041438', '#f4fbff'], more: ['#b8ecff', '#a8f2ff', '#7aa8c8'], k: [3.3, 1.3, 1.08, .98] },
    moods: [{}, { fog: ['#4a4a9c', '#8a3a5a'], s: ['#120a3c', '#8a6ac8', '#6a68b8', '#e8e0ff', '#d86aff'], light: ['#f0e8ff', '#a8a0ff', '#6a4a90'] }, { fog: ['#7a86b8', '#a05a50'], s: ['#3a5aa0', '#ffb8a0', '#8a94c8', '#fff0ec', '#ffe0a0'], light: ['#ffeadc', '#a8c0ff', '#8a6a90'], k: [3.8, 1.35, 1.08, .97] }] },
  { base: { rock: ['#7a7280', '#3a3c50', '#c07a3c', '#17121a'], cry: ['#ffb84a', '#4ad8ff', '#ff6a3a'], fog: ['#6a5248', '#a8500f'], lava: ['#fff4d0', '#ff7a10', '#3a1408', '#ff8a30'], s: ['#33303e', '#f09a44', '#8a6a54', '#2c2632', '#ffd06a'], t: ['#c8925a', '#5ae0ff', '#ffc040'], light: ['#ffe4c0', '#a89cb0', '#8a4a20'], post: ['#14101c', '#fff2dc'], more: ['#ffd098', '#ffb060', '#4a4048'], k: [3.4, 1.05, 1.05, 1] },
    moods: [{}, { rock: ['#5c7480', '#26384a', '#a86a40', '#0e141a'], fog: ['#2a5262', '#8a4a18'], s: ['#0c1c2c', '#3a9aa8', '#2c5866', '#101e2a', '#ffb84a'], light: ['#d8f0ff', '#7ab8d0', '#6a4a2a'], k: [2.9, 1.1, 1.06, 1.01] }, { rock: ['#84686c', '#44303c', '#d08040', '#1a0e12'], fog: ['#7a4038', '#b04010'], s: ['#3c1c2c', '#ff7a4a', '#9a5048', '#34181e', '#ffe08a'] }] },
  { base: { rock: ['#4c6a34', '#2c2848', '#7a9a40', '#0c160c'], cry: ['#a8ff3a', '#c05aff', '#3affc0'], fog: ['#1a4a46', '#3a7a18'], lava: ['#f4ff78', '#78dc10', '#0c2a08', '#8aff2a'], s: ['#06181e', '#4aa884', '#195248', '#0a2624', '#c86aff'], t: ['#c86aff', '#8aff5a', '#ffe06a'], light: ['#e4ffd0', '#7ac8b0', '#3a6a1c'], post: ['#041a1c', '#f8ffe0'], more: ['#c8ffb0', '#a0f040', '#3a5a48'], k: [3.0, 1.15, 1.08, 1.01] },
    moods: [{}, { rock: ['#5a4a72', '#261e44', '#8a5ab8', '#0e0a18'], fog: ['#3a2a68', '#6a3a90'], s: ['#0e0824', '#9a5ac8', '#40286c', '#1a0f34', '#5affc8'], t: ['#5affc8', '#ff7ae0', '#c8ff6a'], light: ['#f0dcff', '#a08ae8', '#4a3a6a'] }, { rock: ['#3a6a64', '#1c3450', '#5ab0a0', '#081618'], fog: ['#1a4a70', '#1f7a6a'], s: ['#04142c', '#4a9ac8', '#1a4a70', '#0a2038', '#ffb04a'], t: ['#ffb04a', '#5ae8ff', '#ff7ab0'], light: ['#d8f8ff', '#7ab8e0', '#2a5a6a'] }] },
  { base: { rock: ['#efbe72', '#c07a3e', '#e8a65a', '#8a4c26'], cry: ['#4ae0d0', '#ffd45a', '#ff8a4a'], fog: ['#e2ac72', '#d87a30'], lava: ['#fff4c0', '#ff9226', '#8a2c08', '#ffa040'], s: ['#3f94d8', '#ffe4a8', '#eab06c', '#bc7038', '#fffbe0'], t: ['#e8b468', '#3ad0c8', '#c84a3a'], light: ['#fff2d4', '#a8d4ff', '#d08a48'], post: ['#2a1410', '#fffaf0'], more: ['#fff0b8', '#ffd070', '#6a4a20'], k: [4.3, 1.3, 1.06, .95] },
    moods: [{}, { rock: ['#e09a64', '#a85a3e', '#e88a58', '#6a3022'], fog: ['#d8785a', '#d85a28'], s: ['#5a3a90', '#ffb060', '#d8785a', '#8a3c3c', '#fff0b0'], light: ['#ffd8a8', '#d8a0d8', '#b05a3a'], post: ['#2a0c1c', '#fff4e0'], k: [4.0, 1.2, 1.08, .97] }, { rock: ['#8a94b8', '#4a5488', '#a8a8c8', '#2c2c4c'], fog: ['#3c4c84', '#7a4a4a'], s: ['#0a1238', '#5a7ab8', '#5a6aa0', '#2c3868', '#f4f8ff'], light: ['#d0dcff', '#7a90e0', '#7a5a5a'], post: ['#060c2c', '#f4f8ff'], more: ['#c0d4ff', '#a8c0ff', '#4a5a88'], k: [2.7, 1.2, 1.05, 1.01] }] },
  { base: { rock: ['#7ab0a0', '#1c5a80', '#4ab0a8', '#06283c'], cry: ['#5affea', '#ff7ab0', '#ffc05a'], fog: ['#0c6a96', '#0c8aa0'], lava: ['#e8ffff', '#10c4dc', '#022c48', '#30d8f0'], s: ['#3ad4ee', '#0c6ca4', '#0a4c7c', '#062c4c', '#ff9ac0'], t: ['#ff7aa0', '#ffc85a', '#8affe8'], light: ['#d0fbff', '#5ac8f0', '#1c7a8a'], post: ['#02203c', '#eaffff'], more: ['#a8f8ff', '#5affea', '#3a8a9a'], k: [3.3, 1.3, 1.08, .99] },
    moods: [{}, { rock: ['#5a78b0', '#182c68', '#5a8ac8', '#050e2c'], fog: ['#0c2c70', '#14509a'], lava: ['#e0f0ff', '#1c6cff', '#020f3c', '#3a88ff'], s: ['#1c6ad0', '#0a2f78', '#081f58', '#040f34', '#6affea'], light: ['#c8e0ff', '#5a90f0', '#1c3a8a'], k: [2.8, 1.2, 1.08, 1.01] }, { rock: ['#9aa884', '#2c7a78', '#d8b87a', '#0a3438'], fog: ['#1c9aa0', '#1ca890'], s: ['#a8fff0', '#1ca8b8', '#128090', '#0a4c5c', '#ffb04a'], light: ['#f0fff0', '#7af0e8', '#4a9a7a'], k: [3.7, 1.3, 1.08, .98] }] },
  { base: { rock: ['#c4a4f0', '#7654c4', '#f4c4fa', '#36205c'], cry: ['#8af4ff', '#ff8ae8', '#ffe07a'], fog: ['#8a68d4', '#d06ab8'], lava: ['#ffffff', '#ff74dc', '#46208a', '#ff9af0'], s: ['#4c32b0', '#ffc4ee', '#a688f0', '#6644b8', '#a0fbff'], t: ['#e8b8ff', '#8af4ff', '#ffd0f4'], light: ['#fff0fa', '#c0a8ff', '#a05ac0'], post: ['#1c0c48', '#fff6ff'], more: ['#ffe0fa', '#ffc0f4', '#9a80d0'], k: [3.7, 1.35, 1.06, .97] },
    moods: [{}, { rock: ['#a0e0dc', '#3c8ab0', '#d8fff4', '#163c54'], fog: ['#4ab0c8', '#6a9ad8'], lava: ['#ffffff', '#3ae8d0', '#0c4a78', '#6af4e4'], s: ['#1c6ac0', '#c8fff0', '#6ac8e0', '#2c80b0', '#ffc8f4'], t: ['#a8fff0', '#ff9ae8', '#e8ffd0'], light: ['#f4fffc', '#a0e8ff', '#4a90b0'], post: ['#04283c', '#f8ffff'] }, { rock: ['#f4c0a8', '#b86a90', '#ffe4b8', '#4c2038'], fog: ['#d8848a', '#e08a5a'], lava: ['#fffbe8', '#ffa85a', '#7a2048', '#ffb88a'], s: ['#8a3a88', '#ffe8b0', '#e89aa0', '#a85080', '#fff8c8'], t: ['#ffd0b0', '#ffe88a', '#ff9ac8'], light: ['#fff4e0', '#ffb8d0', '#c06a70'], post: ['#30082c', '#fffaf0'] }] },
  { base: { rock: ['#74504c', '#42202a', '#a8402e', '#100608'], cry: ['#ff3a2a', '#ffb03a', '#c81830'], fog: ['#561612', '#9a1c08'], lava: ['#ffc05a', '#e41c06', '#160204', '#ff3414'], s: ['#1a0408', '#ff4a14', '#6a1a12', '#1c080a', '#ffc04a'], t: ['#c8281c', '#ffb03a', '#8a8a98'], light: ['#ffc4a0', '#b06058', '#8a1c10'], post: ['#180406', '#ffe8d0'], more: ['#ff9a6a', '#ff4a2a', '#2a1414'], k: [3.7, 1.15, 1.06, 1] },
    moods: [{}, { rock: ['#6a6066', '#34303a', '#8a5040', '#121014'], fog: ['#5c4c4c', '#a84414'], s: ['#242028', '#ff9a4a', '#6a4c44', '#221c20', '#ffd87a'], light: ['#ffe0c4', '#a8a0a8', '#8a4420'], post: ['#100c12', '#fff0e0'] }, { rock: ['#54304c', '#28102c', '#8a2848', '#0c0410'], fog: ['#4c1044', '#a01438'], lava: ['#ffd0a0', '#ff1444', '#1c0210', '#ff2c58'], s: ['#14041c', '#ff3a6a', '#641444', '#1c0824', '#ffb06a'], light: ['#ffc8c8', '#b05aa0', '#8a1838'], post: ['#14041c', '#ffe8e4'] }] },
  { base: { rock: ['#5a5480', '#221c44', '#8a78d0', '#0a0818'], cry: ['#6ae8ff', '#ff7ac8', '#ffd86a'], fog: ['#141034', '#3a1a6a'], lava: ['#ffffff', '#a44cff', '#0a0224', '#b070ff'], s: ['#04030f', '#4a22a0', '#e85a9a', '#ffb468', '#7ae0ff'], t: ['#c8c0f0', '#6ae8ff', '#ffb04a'], light: ['#f4f0ff', '#8a80e8', '#4a2a8a'], post: ['#060420', '#fbf8ff'], more: ['#d0c8ff', '#b8a0ff', '#4a4088'], k: [3.3, 1.05, 1.08, 1.02] },
    moods: [{}, { rock: ['#4c6a80', '#182c44', '#6ab0c8', '#081018'], fog: ['#0a2438', '#125a6a'], lava: ['#f0ffff', '#18b8e0', '#02162c', '#4ad0f0'], s: ['#020a14', '#0f6a8a', '#3ae0b0', '#e87a5a', '#fff0a0'], light: ['#f0fcff', '#6ab8e0', '#1c5a7a'], post: ['#02101c', '#f4ffff'] }, { rock: ['#80584c', '#381c24', '#d88a5a', '#140808'], fog: ['#341018', '#8a3414'], lava: ['#ffffe8', '#ff7a2a', '#200408', '#ff9048'], s: ['#0c0308', '#8a2420', '#ffa03a', '#6a8aff', '#fff4c0'], light: ['#fff0dc', '#d88a80', '#8a3a20'], post: ['#160408', '#fff8ec'] }] },
  { base: { rock: ['#4e382c', '#221410', '#e0a440', '#0e0604'], cry: ['#ffd86a', '#ff6a2a', '#fff4d0'], fog: ['#5a2a0a', '#c0640c'], lava: ['#fffce0', '#ffac10', '#6a1c02', '#ffa828'], s: ['#1e0c04', '#ffbc40', '#7a4412', '#2a1408', '#fff4c0'], t: ['#ffc83a', '#ff4a1c', '#fff0b8'], light: ['#ffeccc', '#e0a878', '#a8541c'], post: ['#1c0a04', '#fff8e8'], more: ['#ffe6a8', '#ffc850', '#4a3014'], k: [3.5, 1.05, 1.08, .98] },
    moods: [{}, { rock: ['#e8dcc8', '#a08a70', '#ffd070', '#4c3820'], fog: ['#c8a878', '#e0a048'], s: ['#5a7ac0', '#fff0c8', '#e0c090', '#a8845c', '#ffffff'], t: ['#ffe08a', '#ff8a4a', '#ffffff'], light: ['#fffaec', '#c0d4ff', '#c89058'], post: ['#241808', '#fffdf6'], k: [3.9, 1.3, 1.04, .94] }, { rock: ['#50242c', '#240a14', '#e08a3a', '#100206'], fog: ['#5a0c18', '#b82c0c'], lava: ['#fff0c0', '#ff5a10', '#4a0408', '#ff6a28'], s: ['#1c0410', '#ff6a2a', '#7a1c1c', '#2c0810', '#ffe08a'], light: ['#ffdcc0', '#d08090', '#9a2c1c'], post: ['#1c0410', '#fff4e4'] }] },
].map((r) => ({ base: pal(r.base), moods: r.moods.map(pal) }));
const BASES = [...D, ...R.flatMap((g) => g.moods.map((m) => ({ ...g.base, ...m })))]; // 37 palettes to start from below layer 100
const tint = (d) => { const o = {}; for (const k of K) o[k] = new T.Color(d[k]); for (const k of N) o[k] = d[k]; return o; };
D.forEach((d, i) => { D[i] = tint(d); });
export const regionAt = (i) => Math.floor(i / 10) % 10;
// 0..9 the first ten layers, 10..18 the regions below them; every place has its own scenery. Below layer 100: the place that gives the big figure on the left
export const placeOf = (i) => (i >= FROM ? mixOf(i)[0] : i < 10 ? i : regionAt(i) ? 9 + regionAt(i) : i % 10);
export const lavaOf = (i) => '#' + themeAt(i).uLavaB.getHexString();
const deep = new Map(), hsl = { h: 0, s: 0, l: 0 };
const turn = (c, h, s = 1, l = 1) => { c.getHSL(hsl); return c.setHSL(((hsl.h + h) % 1 + 1) % 1, Math.min(1, hsl.s * s), Math.min(1, hsl.l * l)); };
// Below layer 100: one of the palettes above, turned until its air has the hue of the zone, then bent by what the zone is made of; a few small steps from layer to layer
const AIR = ['uFogA', 'uS0', 'uS1', 'uS2', 'uS3', 'uTA'], ROCK = ['uRockA', 'uRockB', 'uRockC', 'uRockD'], SKY = ['uFogA', 'uS0', 'uS2', 'uS3'], GEMS = ['uCryA', 'uCryB', 'uCryC', 'uTA', 'uTB', 'uTC', 'uS4', 'uOre'], REST = ['uS1', 'uFogB', 'uLavaA', 'uLavaB', 'uLavaC', 'uLavaLight', 'uShaft', 'uSheen', 'sun', 'sky', 'ground', 'shadow', 'high'];
function below(i) {
  const z = viewOf(i), v = i % 10, o = tint(BASES[z.base]), hue = linear(z.hue), H = (d, s, l) => new T.Color().setHSL(linear(z.hue + d), s, l); let x = 0, y = 0;
  for (const k of AIR) { o[k].getHSL(hsl); const w = hsl.s * (.2 + hsl.l); x += Math.cos(hsl.h * 6.2832) * w; y += Math.sin(hsl.h * 6.2832) * w; }
  const d = hue - Math.atan2(y, x) / 6.2832, step = (v - 4.5) * .009, day = 1 + .16 * Math.sin(v * 1.9 + z.k), sat = .55 + .45 * z.sat;
  for (const k of [...ROCK, ...SKY, ...REST]) swing(o[k], d + step, sat, SKY.includes(k) ? day : 1); for (const k of GEMS) swing(o[k], d + step * 5, 1.05);
  const dark = (l, k, c) => { for (const n of l) o[n].lerp(c, k); }, W = v % 2 ? .42 : .55;
  if (z.skin === 'neon') { dark(ROCK, .8, H(.05, .5, .035)); for (const k of SKY) o[k].multiplyScalar(.5); o.uTA.copy(H(0, 1, .6)); o.uTB.copy(H(W, 1, .6)); o.uCryA.copy(H(0, 1, .58)); o.uCryB.copy(H(W, 1, .58)); o.uOre.copy(H(W, 1, .6)); o.sat *= 1.06; o.hemiI *= .9; }
  else if (z.skin === 'ember') { dark(ROCK, .62, H(0, .4, .06)); for (const k of SKY) o[k].multiplyScalar(.7); o.uOre.copy(H(0, 1, .58)); o.uCryA.lerp(H(0, 1, .6), .6); }
  else if (z.skin === 'metal') { dark(ROCK, .45, H(0, .3 * z.sat, .3)); o.uSheen.copy(H(0, .3, .5)); o.sunI *= 1.08; }
  else if (z.skin === 'pale') { dark(['uRockA', 'uRockC'], .6, H(.02, .3, .78)); dark(['uRockB'], .4, H(0, .3, .5)); dark(['uS2', 'uS3', 'uFogA'], .3, H(0, .35, .66)); o.hemiI *= 1.08; o.sat *= .96; }
  else if (z.skin === 'ghost') { dark([...ROCK, ...SKY], .4, H(0, .4, .26)); dark(GEMS, .5, H(0, .7, .74)); }
  else if (z.skin === 'cover') { dark(['uRockA'], .7, H(0, .85 * z.sat, .56)); }
  else if (z.skin === 'duo') { for (const k of [...ROCK, ...SKY, ...REST]) { o[k].getHSL(hsl); if (hsl.s > .15) o[k].setHSL(linear(z.hue + (k === 'uS1' || k === 'uRockC' ? W : 0)), Math.max(.6, hsl.s), hsl.l); } for (const [k, j] of [['uCryA', 0], ['uCryB', W], ['uCryC', 0], ['uTA', 0], ['uTB', W], ['uTC', 0], ['uS4', W], ['uOre', W]]) o[k].copy(H(j, .95, .62)); }
  else if (z.skin === 'rain') { GEMS.forEach((k, j) => o[k].copy(H(j * .29 + v * .1, 1, .62))); swing(o.uRockA, v * .1); swing(o.uRockB, v * .1 + .3); swing(o.uRockC, v * .1 + .6); swing(o.uS1, .3 + v * .06); swing(o.uS2, .15); }
  else if (z.skin === 'gem') { o.uCryA.copy(H(0, .95, .6)); o.uCryB.copy(H(.09, .95, .66)); o.uCryC.copy(H(-.09, .95, .62)); o.uSheen.copy(H(0, .6, .55)); o.sat *= 1.03; }
  // a dark yellow is a dirty olive: such skies and rocks go to brown and orange instead
  for (const k of [...SKY, ...ROCK, 'uS1', 'uFogB', 'ground', 'shadow']) { o[k].getHSL(hsl); if (hsl.h > .085 && hsl.h < .215 && hsl.l < .4) o[k].setHSL(.05 + (hsl.h - .085) * .28, Math.min(1, hsl.s * 1.15), hsl.l); }
  return o;
}
export const forget = () => deep.clear(); // another universe
export function themeAt(i) {
  const c = coated(i); if (D[i] && !c) return D[i]; let o = deep.get(i); if (o) return o; if (c) { o = below(i); if (deep.size > 40) deep.clear(); deep.set(i, o); return o; }
  const r = regionAt(i), v = i % 10, H = (d, s, l) => new T.Color().setHSL((((layerAt(i).hue + d) % 1) + 1) % 1, s, l);
  if (!r) { o = tint(D[v]); const h = ((i * .17) % .3) - .15; for (const k of ['uRockA', 'uRockB', 'uRockC', 'uFogA', 'uS0', 'uS1', 'uS2', 'uS3', 'sky']) turn(o[k], h); }
  else {
    const G = R[r - 1], m = G.moods[v % G.moods.length]; o = tint({ ...G.base, ...m });
    // small steps of hue and light, so that no two neighbours are alike; rock seams and one crystal colour answer the ore
    const h = (v - 4.5) * .007, l = 1 + ((v * 7) % 5 - 2) * .035; for (const k of ['uRockA', 'uRockB', 'uRockC', 'uFogA', 'uS0', 'uS1', 'uS2']) turn(o[k], h, 1, l);
    turn(o.uS4, h * 3); turn(o.uTA, h * 3.5); turn(o.uTB, -h * 4); o.uOre.copy(H(0, .9, .58)); o.uCryA.lerp(H(0, 1, .6), .45);
  }
  if (deep.size > 40) deep.clear(); deep.set(i, o); return o;
}

export function createThemes({ sun, hemi, scene, post }) {
  const cur = {}, from = {}; for (const k of K) { cur[k] = D[1][k].clone(); from[k] = D[1][k].clone(); } for (const k of N) cur[k] = from[k] = D[1][k];
  let to = D[1], t = 1; const fx = { flash: 0, beat: 0 }; const ice = new T.Color('#2fa8ff'), red = new T.Color('#ff2a08'), cold = new T.Color('#bfe6ff'), tmp = new T.Color();
  const mix = (k) => { for (const c of K) cur[c].lerpColors(from[c], to[c], k); for (const n of N) cur[n] = from[n] + (to[n] - from[n]) * k; };
  const apply = (anger, frost, flick) => {
    for (const k of K) (U[k] || ST[k])?.value.copy(cur[k]);
    const L = U.uLavaLight.value; L.lerp(red, anger * .3).multiplyScalar((1.05 + anger * .35) * flick); L.lerp(tmp.copy(ice).multiplyScalar(.85), frost * .95);
    U.uFogB.value.lerp(red, anger * .25).lerp(tmp.copy(ice).multiplyScalar(.3), frost * .9);
    sun.color.copy(cur.sun).lerp(red, anger * .3).lerp(cold, frost * .5); sun.intensity = cur.sunI * (1 - anger * .22) * (1 + fx.flash * .5); L.multiplyScalar(1 + fx.beat * .9);
    hemi.color.copy(cur.sky); hemi.groundColor.copy(cur.ground); hemi.intensity = cur.hemiI * (1 + fx.flash * 1.1 + fx.beat * .3);
    scene.background.copy(cur.uFogA).multiplyScalar(.6); scene.fog.color.copy(cur.uFogA);
    post.shadow.copy(cur.shadow); post.high.copy(cur.high); post.sat.value = cur.sat; post.expo.value = cur.expo;
  };
  return {
    cur, fx, set(i, now) { for (const k of K) from[k].copy(cur[k]); for (const n of N) from[n] = cur[n]; to = themeAt(i); t = now ? 1 : 0; if (now) mix(1); },
    update(dt, anger, frost, flick) { if (t < 1) { t = Math.min(1, t + dt / 1.5); mix(1 - (1 - t) ** 3); } apply(anger, frost, flick); },
  };
}
