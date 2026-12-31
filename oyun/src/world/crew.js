import * as T from 'three';
import { Build, clamp, damp, rng, ss } from './util.js';
import { U, propMaterial, litMaterial } from './lit.js';
import { POS } from '../config.js';
import { COAT_E, COAT_P, coatC, coatUniforms, wear } from './coat.js';
import { DECK, deckHeight } from './props.js';
import { Y, YD, DK, ST, IR, TEAL, RED, WHITE, GOLD, WOODD, glow } from './palette.js';
import { lathe, leaf, horn, gemG } from './forms.js';

const MAXR = 14;
// ids of a robot part: 1/2 feet, 3 eyes, 4 antenna bulb, 5 arms and tray, 6 head, 7 jet flame, 8 ring that turns, 9 wing or cape
const tray = (b, s, t = s) => { const A = { id: 5 }; b.box(.92, .09, .62, { ...s, ...A }, 0, .56, .78, null, .03); for (const q of [-1, 1]) { b.box(.08, .3, .62, { ...t, ...A }, q * .44, .69, .78, null, .03); b.box(.92, .3, .08, { ...t, ...A }, 0, .69, .78 + q * .29, null, .03); } };
const arms = (b, s, t, x = .46) => { const A = { id: 5 }; for (const q of [-1, 1]) { b.sph(.13, { ...s, ...A }, q * x, .88, .05, null, 8, 6); b.beam([q * (x + .01), .86, .08], [q * .42, .66, .6], .065, { ...t, ...A }, 6); } };
const jet = (b, x, y, z, r, h, c) => { b.geo(leaf(r, -h, r, 0, (t) => 1 - t * .9, 4, 7), { c, e: 2.6, id: 7 }, x, y, z); b.geo(leaf(r * .5, -h * .6, r * .5, 0, (t) => 1 - t * .9, 3, 6), { c: '#ffffff', e: 2.6, id: 7 }, x, y - .01, z + r * .5); };
const MODELS = [
  // 0: the tin helper
  function* (b) {
    const SHELL = { c: '#26e0ca', g: '#0f9c96', r: .32, m: .1 }, DARK = { c: '#0b1722', r: .12, m: .2 }, H = { id: 6 };
    for (const s of [-1, 1]) { b.box(.26, .3, .62, { ...DK, id: s < 0 ? 1 : 2 }, s * .27, .16, .06, null, .11); b.box(.2, .1, .5, { ...IR, id: s < 0 ? 1 : 2 }, s * .27, .3, .04, null, .04); }
    b.box(.82, .62, .7, SHELL, 0, .72, 0, null, .2, 2); b.box(.84, .1, .72, YD, 0, .56, 0, null, .04); b.box(.36, .24, .06, WHITE, 0, .8, .35, null, .04); b.sph(.05, { ...glow('#ff5a3a', 1.6) }, -.08, .8, .39, null, 7, 5); b.sph(.05, { ...glow('#6dffb0', 1.6) }, .08, .8, .39, null, 7, 5); yield;
    b.box(.5, .42, .22, IR, 0, .76, -.42, null, .07); for (const s of [-.13, .13]) b.cyl(.06, .08, .22, 7, DK, s, 1.04, -.46);
    b.cyl(.14, .16, .14, 9, { ...IR, ...H }, 0, 1.07, 0); b.box(.86, .6, .68, { ...SHELL, ...H }, 0, 1.4, .02, null, .22, 2); b.box(.68, .38, .1, { ...DARK, ...H }, 0, 1.4, .33, null, .09, 2); yield;
    for (const s of [-1, 1]) { b.box(.15, .2, .05, { ...glow('#ffe06a', 2.4), id: 3 }, s * .16, 1.41, .385, null, .06, 2); b.cyl(.13, .13, .1, 10, { ...YD, ...H }, s * .46, 1.4, 0, [0, 0, Math.PI / 2]); }
    b.cyl(.025, .03, .26, 5, { ...ST, ...H }, 0, 1.82, -.05); b.sph(.085, { ...glow('#ff6a2a', 2.4), id: 4 }, 0, 1.97, -.05, null, 9, 7); arms(b, YD, IR); tray(b, Y);
  },
  // 1: the copper stoker: boiler, goggles and a chimney hat
  function* (b) {
    const CU = { c: '#ffa066', g: '#c0552a', r: .28, m: .5, e: .06 }, BR = { c: '#ffd46a', g: '#d8901c', r: .26, m: .6 }, H = { id: 6 }, HOT = glow('#ff7a1c', 2.4);
    for (const s of [-1, 1]) { b.box(.28, .28, .6, { c: '#5a3422', g: '#38201a', r: .6, id: s < 0 ? 1 : 2 }, s * .27, .15, .07, null, .11); b.cyl(.12, .14, .16, 9, { ...BR, id: s < 0 ? 1 : 2 }, s * .27, .34, 0); }
    b.geo(lathe([[.001, 1.08], [.3, 1.04], [.42, .92], [.45, .7], [.4, .48], [.001, .42]], 14), CU); for (const y of [.52, .9]) b.torus(.43 - (y > .8 ? .02 : .0), .035, BR, 0, y, 0, [Math.PI / 2, 0, 0], 5, 18); yield;
    b.cyl(.21, .21, .08, 14, { ...DK }, 0, .74, .42, [Math.PI / 2, 0, 0]); b.cyl(.165, .165, .05, 14, HOT, 0, .74, .455, [Math.PI / 2, 0, 0]); for (const s of [-.08, 0, .08]) b.box(.028, .3, .03, DK, s, .74, .49, null, 0); b.torus(.2, .035, BR, 0, .74, .46, null, 5, 16);
    b.cyl(.2, .2, .66, 12, BR, 0, .86, -.48, [0, 0, Math.PI / 2]); for (const s of [-1, 1]) { b.sph(.2, CU, s * .33, .86, -.48, [.5, 1, 1], 9, 7); b.cyl(.065, .075, .72, 8, CU, s * .2, 1.24, -.52); b.cyl(.095, .07, .1, 8, BR, s * .2, 1.62, -.52); b.cyl(.06, .06, .03, 8, HOT, s * .2, 1.68, -.52); } yield;
    b.cyl(.14, .18, .12, 10, { ...BR, ...H }, 0, 1.1, 0); b.geo(lathe([[.001, 1.78], [.24, 1.74], [.4, 1.58], [.44, 1.36], [.4, 1.18], [.001, 1.14]], 14), { ...CU, ...H }); b.torus(.435, .04, { ...BR, ...H }, 0, 1.24, 0, [Math.PI / 2, 0, 0], 5, 18);
    for (const s of [-1, 1]) { b.cyl(.17, .19, .16, 14, { ...BR, ...H }, s * .18, 1.42, .38, [Math.PI / 2, 0, 0]); b.cyl(.13, .13, .05, 14, { ...glow('#ffe88a', 2.4), id: 3 }, s * .18, 1.42, .455, [Math.PI / 2, 0, 0]); b.cyl(.12, .12, .1, 9, { ...DK, ...H }, s * .44, 1.4, 0, [0, 0, Math.PI / 2]); }
    b.cyl(.3, .3, .05, 14, { ...DK, ...H }, 0, 1.76, -.02); b.cyl(.2, .17, .34, 12, { ...DK, ...H }, 0, 1.92, -.02); b.torus(.185, .03, { ...BR, ...H }, 0, 1.82, -.02, [Math.PI / 2, 0, 0], 4, 14); b.cyl(.15, .15, .04, 10, { ...HOT, id: 4 }, 0, 2.1, -.02); arms(b, BR, CU); tray(b, { c: '#8a4a30', r: .6 }, BR);
  },
  // 2: the steel guard: tracks, visor, hard hat with a lamp
  function* (b) {
    const SL = { c: '#e4edff', g: '#7f92c4', r: .24, m: .45, e: .05 }, BL = { c: '#3a7aff', g: '#1c42b0', r: .3, m: .3 }, H = { id: 6 }, CY = glow('#5ae8ff', 2.6);
    for (const s of [-1, 1]) { const id = s < 0 ? 1 : 2; b.box(.27, .34, .96, { ...DK, id }, s * .33, .18, 0, null, .15, 2); for (const z of [-.3, 0, .3]) b.cyl(.11, .11, .3, 10, { ...ST, id }, s * .33, .17, z, [0, 0, Math.PI / 2]); b.box(.3, .07, .7, { ...BL, id }, s * .33, .38, 0, null, .03); }
    b.box(.86, .6, .68, SL, 0, .74, 0, null, .14, 2); b.box(.9, .12, .72, BL, 0, .54, 0, null, .04); b.geo(gemG(.16), { ...CY, e: 1.6, flat: 1 }, 0, .8, .35, null, [1, 1, .5]); b.torus(.19, .035, ST, 0, .8, .35, null, 5, 6); yield;
    for (const s of [-1, 1]) { b.sph(.25, SL, s * .52, .98, 0, [1, .85, 1.05], 11, 8); b.torus(.23, .035, BL, s * .55, .95, 0, [Math.PI / 2, 0, 0], 4, 14); b.cyl(.09, .09, .44, 9, CY, s * .16, .84, -.44); b.cyl(.11, .11, .07, 9, ST, s * .16, 1.07, -.44); b.cyl(.11, .11, .07, 9, ST, s * .16, .61, -.44); } b.box(.6, .54, .2, IR, 0, .84, -.36, null, .06); yield;
    b.cyl(.15, .18, .12, 9, { ...IR, ...H }, 0, 1.09, 0); b.box(.84, .56, .72, { ...SL, ...H }, 0, 1.4, .02, null, .17, 2); b.box(.78, .24, .14, { c: '#0b1428', r: .1, m: .3, ...H }, 0, 1.4, .36, null, .06, 2); b.box(.62, .1, .06, { ...CY, id: 3 }, 0, 1.41, .43, null, .04);
    b.geo(lathe([[.001, 1.98], [.26, 1.94], [.42, 1.8], [.46, 1.62], [.56, 1.6], [.54, 1.57], [.001, 1.57]], 16), { ...Y, ...H }); b.box(.13, .1, .84, { ...YD, ...H }, 0, 1.93, 0, null, .04); b.cyl(.13, .14, .14, 12, { ...DK, ...H }, 0, 1.76, .46, [Math.PI / 2, 0, 0]); b.cyl(.1, .1, .04, 12, { ...glow('#fff6d0', 3), id: 4 }, 0, 1.76, .54, [Math.PI / 2, 0, 0]);
    for (const s of [-1, 1]) b.cyl(.14, .14, .12, 10, { ...BL, ...H }, s * .45, 1.4, 0, [0, 0, Math.PI / 2]); arms(b, SL, IR, .54); tray(b, BL, SL);
  },
  // 3: the golden knight: crest, ruby heart, cape and two jets
  function* (b) {
    const GO = { c: '#ffdc5a', g: '#f0980c', r: .2, m: .6, e: .14 }, RD = { c: '#ff3a4a', g: '#a01028', r: .45 }, H = { id: 6 }, W = { c: '#fff6e0', r: .3, m: .2 };
    for (const s of [-1, 1]) { const id = s < 0 ? 1 : 2; b.box(.28, .26, .62, { ...GO, id }, s * .27, .15, .07, null, .11); b.geo(leaf(.14, .3, .1, 0, (t) => 1 - t * .8, 3, 6), { ...W, id }, s * .27, .1, .36, [1.3, 0, 0]); b.cyl(.11, .14, .2, 8, { ...DK, id }, s * .27, .36, 0); }
    b.geo(lathe([[.001, 1.1], [.34, 1.06], [.46, .92], [.42, .7], [.34, .5], [.001, .44]], 12), GO); b.geo(gemG(.2), { c: '#ff2a4a', e: 1.9, r: .1, flat: 1 }, 0, .84, .4, null, [.95, 1.1, .5]); b.torus(.21, .035, W, 0, .84, .4, null, 5, 14); b.torus(.38, .05, RD, 0, .54, 0, [Math.PI / 2, 0, 0], 5, 16); yield;
    for (const s of [-1, 1]) { b.sph(.24, GO, s * .5, 1.0, 0, [1.1, .85, 1.1], 11, 8); b.geo(leaf(.12, .34, .06, 0, (t) => 1 - t), W, s * .62, 1.08, 0, [0, 0, -s * .9]); b.cyl(.13, .16, .46, 10, { ...W, g: '#a8b4d0' }, s * .22, .84, -.5); b.cyl(.09, .15, .12, 10, DK, s * .22, .56, -.5); b.sph(.13, GO, s * .22, 1.07, -.5, null, 9, 6); jet(b, s * .22, .5, -.5, .1, .46, '#ff9a2a'); }
    for (let k = 0; k < 5; k++) b.box(.2, .78, .035, { ...RD, id: 9 }, (k - 2) * .17, .68, -.66 - Math.abs(k - 2) * -.03, [.22, (k - 2) * -.12, 0], .015); yield;
    b.cyl(.15, .18, .12, 9, { ...DK, ...H }, 0, 1.12, 0); b.geo(lathe([[.001, 1.86], [.22, 1.82], [.38, 1.66], [.42, 1.42], [.36, 1.2], [.001, 1.16]], 14), { ...GO, ...H }); b.box(.62, .22, .14, { c: '#1a0c14', r: .2, ...H }, 0, 1.46, .35, null, .06, 2); for (const s of [-1, 1]) { b.box(.2, .1, .05, { ...glow('#9af0ff', 2.8), id: 3 }, s * .15, 1.47, .425, [0, 0, s * .22], .03); b.geo(leaf(.11, .52, .05, -.3, (t) => 1 - t * .9), { ...W, ...H }, s * .4, 1.44, 0, [0, 0, -s * .5]); }
    b.box(.09, .4, .07, { ...GO, ...H }, 0, 1.36, .43, null, .03); for (let k = 0; k < 6; k++) b.geo(leaf(.07, .42 - k * .02, .1, -.4, (t) => 1 - t * .7, 4, 5), { ...RD, e: .25, ...H }, 0, 1.76 - k * .05, .2 - k * .12, [-.25 - k * .24, 0, 0]); arms(b, GO, W, .52); tray(b, RD, GO);
  },
  // 4: the plasma hover: no legs, a beam of light, a ring that turns
  function* (b) {
    const W = { c: '#ffffff', g: '#b8c8ee', r: .18, m: .1, e: .1 }, NV = { c: '#2a3a78', g: '#141c44', r: .3, m: .4 }, CY = glow('#3ae0ff', 2.6), VI = glow('#c86aff', 2.4), H = { id: 6 };
    b.geo(lathe([[.001, 1.1], [.3, 1.06], [.46, .9], [.46, .74], [.3, .5], [.16, .4], [.001, .38]], 16), W); b.torus(.465, .04, CY, 0, .82, 0, [Math.PI / 2, 0, 0], 5, 22); b.cyl(.17, .1, .1, 12, NV, 0, .38, 0); jet(b, 0, .34, 0, .17, .36, '#3ac8ff'); b.torus(.24, .03, { ...CY, id: 7 }, 0, .16, 0, [Math.PI / 2, 0, 0], 4, 16); yield;
    b.sph(.13, VI, 0, .82, .42, [1, 1, .5], 10, 7); b.torus(.15, .03, NV, 0, .82, .43, null, 5, 14); b.geo(lathe([[.66, .74], [.72, .7], [.66, .66], [.62, .7], [.66, .74]], 28), { ...W, id: 8 }); for (let k = 0; k < 3; k++) { const a = k / 3 * 6.283; b.sph(.09, { ...(k ? CY : VI), id: 8 }, Math.sin(a) * .7, .7, Math.cos(a) * .7, null, 8, 6); } yield;
    b.cyl(.1, .14, .12, 10, { ...NV, ...H }, 0, 1.13, 0); b.geo(new T.SphereGeometry(.46, 18, 13), { ...W, ...H }, 0, 1.52, 0, null, [1.05, .84, .92]); b.geo(new T.SphereGeometry(.4, 16, 10), { c: '#0c1638', r: .08, m: .3, ...H }, 0, 1.51, .11, null, [.98, .72, .9]);
    for (const s of [-1, 1]) { b.geo(new T.SphereGeometry(.1, 10, 8), { ...CY, e: 3, id: 3 }, s * .16, 1.53, .43, null, [.85, 1.25, .5]); b.cyl(.15, .15, .1, 14, { ...NV, ...H }, s * .47, 1.52, 0, [0, 0, Math.PI / 2]); b.torus(.12, .03, { ...VI, ...H }, s * .52, 1.52, 0, [0, Math.PI / 2, 0], 4, 14); b.geo(leaf(.07, .46, .04, -.35, (t) => 1 - t * .8), { ...W, ...H }, s * .47, 1.6, -.02, [0, 0, -s * .3]); }
    b.geo(new T.TorusGeometry(.1, .02, 4, 10, 3.5), { ...CY, id: 3 }, 0, 1.44, .465, [0, 0, 3.3]); b.sph(.07, { ...VI, id: 4 }, 0, 2.0, 0, null, 8, 6); b.cyl(.02, .03, .14, 5, { ...NV, ...H }, 0, 1.92, 0); arms(b, CY, W, .5); tray(b, NV, W);
  },
  // 5: the lord of the volcano: obsidian, lava seams, horns, wings of fire and a burning halo
  function* (b) {
    const OB = { c: '#4a3444', g: '#1a0e18', r: .26, m: .4 }, LV = glow('#ff5a10', 2.6), GO = { c: '#ffd45a', g: '#e8900c', r: .2, m: .65, e: .12 }, H = { id: 6 };
    for (const s of [-1, 1]) { const id = s < 0 ? 1 : 2; b.box(.3, .28, .66, { ...OB, id, flat: 1 }, s * .29, .16, .07, null, .1); b.box(.31, .05, .5, { ...LV, id }, s * .29, .1, .1, null, 0); b.cyl(.12, .15, .2, 7, { ...GO, id }, s * .29, .37, 0); for (const q of [-.09, 0, .09]) b.geo(leaf(.05, .16, .04, 0, (t) => 1 - t, 3, 4), { ...GO, id }, s * .29 + q, .08, .38, [1.4, 0, 0]); }
    b.geo(lathe([[.001, 1.14], [.4, 1.08], [.52, .92], [.42, .64], [.3, .46], [.001, .42]], 8), { ...OB, flat: 1 }); b.geo(gemG(.2), { c: '#ff7a1c', e: 2.8, flat: 1 }, 0, .82, .44, null, [.9, 1.3, .5]); for (const s of [-1, 1]) { b.box(.045, .4, .04, LV, s * .25, .8, .41, [0, s * .5, s * .5], 0); b.box(.045, .3, .04, LV, s * .4, .74, .25, [0, s * 1, s * -.3], 0); } b.torus(.36, .05, GO, 0, .54, 0, [Math.PI / 2, 0, 0], 5, 14); yield;
    for (const s of [-1, 1]) { b.sph(.27, { ...OB, flat: 1 }, s * .56, 1.02, 0, [1.05, .85, 1.1], 8, 6); b.torus(.25, .03, LV, s * .56, .96, 0, [Math.PI / 2, 0, 0], 4, 12); for (let k = 0; k < 2; k++) b.geo(leaf(.1, .42 - k * .1, .08, 0, (t) => 1 - t, 4, 5), { ...GO, flat: 1 }, s * (.62 + k * .1), 1.14 - k * .1, -.04, [0, 0, -s * (.35 + k * .55)]);
      jet(b, s * .2, .56, -.48, .11, .52, '#ff5a10'); b.cyl(.13, .17, .42, 8, OB, s * .2, .84, -.46); b.torus(.15, .025, LV, s * .2, .72, -.46, [Math.PI / 2, 0, 0], 4, 10); for (let k = 0; k < 5; k++) b.geo(leaf(.11, .98 - k * .13, .025, 0, undefined, 5, 5), { c: '#ffc23a', g: '#ff3a08', e: 2.1, id: 9 }, s * .28, .98, -.52, [-.12, 0, -s * (.62 + k * .3)]); } yield;
    b.cyl(.15, .18, .12, 8, { ...GO, ...H }, 0, 1.16, 0); b.geo(lathe([[.001, 1.84], [.28, 1.8], [.44, 1.62], [.46, 1.42], [.34, 1.2], [.001, 1.16]], 8), { ...OB, flat: 1, ...H }); b.box(.7, .26, .12, { c: '#12060c', r: .2, ...H }, 0, 1.47, .38, null, .05, 2);
    for (const s of [-1, 1]) { b.geo(leaf(.075, .28, .04, 0, undefined, 5, 5), { ...glow('#ffd24a', 3.2), id: 3 }, s * .05, 1.42, .45, [0, 0, -s * 1.15]); b.geo(horn([[s * .34, 1.66, 0], [s * .66, 1.76, 0], [s * .78, 2.05, .06], [s * .62, 2.32, .14]], .13, 10, 7), { ...GO, ...H }); b.box(.05, .24, .04, { ...LV, ...H }, s * .3, 1.28, .33, [0, 0, s * .4], 0); }
    for (let k = -1; k < 2; k++) b.geo(leaf(.09, k ? .3 : .44, .06, 0, (t) => 1 - t, 4, 5), { c: '#ffb02a', g: '#ff4a0a', e: 2.2, id: 4 }, k * .17, 1.76 - Math.abs(k) * .04, .12, [0, 0, -k * .25]); b.geo(lathe([[.5, 2.36], [.54, 2.33], [.5, 2.3], [.46, 2.33], [.5, 2.36]], 24), { c: '#ffc24a', e: 2.6, id: 8 }); for (let k = 0; k < 6; k++) b.geo(leaf(.06, .2, .03, 0, (t) => 1 - t, 3, 4), { c: '#ffd86a', e: 2.2, id: 8 }, Math.sin(k * 1.047) * .52, 2.33, Math.cos(k * 1.047) * .52, [1.57, k * 1.047, 0]); arms(b, GO, OB, .56); tray(b, OB, GO);
  },
];
export function createRobots(scene) {
  const r = rng(31), aInst = new T.InstancedBufferAttribute(new Float32Array(MAXR * 4), 4).setUsage(T.DynamicDrawUsage), uFl = { value: 0 }, uCo = coatUniforms(); let coat = 0;
  // models are built in slices ahead of time, or at once when nobody asked in time
  const geos = [], jobs = [], build = (m, ms) => { if (geos[m]) return geos[m]; const J = jobs[m] || (jobs[m] = { b: new Build(), it: null }), t = performance.now(); J.it = J.it || MODELS[m](J.b); do { if (J.it.next().done) { const g = J.b.build(); g.setAttribute('aInst', aInst); jobs[m] = null; return (geos[m] = g); } } while (performance.now() - t < ms); return null; };
  let model = 0, ahead = 1, idle = 0, pop = 0, popV = 0; const g = build(0, Infinity);
  const body = new T.InstancedMesh(g, propMaterial({ key: 'robot', uniforms: { uFl, ...uCo }, fc: coatC(2.2, .42), vp: 'uniform float uTime;attribute vec4 aInst;varying vec4 vInst;', fp: 'varying vec4 vInst;uniform float uFl;' + COAT_P,
    vm: `vInst=aInst;float id=aMat.w,ph=aInst.x*6.2832,al=1.-aInst.y;
if(id>6.5&&id<7.5){transformed.y=.52+(transformed.y-.52)*(.8+.35*al*aInst.z+.16*sin(uTime*31.+aInst.w*40.))*(.05+.95*al);}
if(id>7.5&&id<8.5){float ra=uTime*2.4+aInst.w*9.,rc=cos(ra),rs=sin(ra);transformed.xz=mat2(rc,-rs,rs,rc)*transformed.xz;transformed.y+=sin(uTime*2.6+aInst.w*9.)*.035;}
if(id>8.5)transformed.z+=sin(uTime*(7.+5.*aInst.z)+aInst.w*9.+transformed.y*3.)*(.2*max(abs(transformed.x)-.3,0.)+.12*max(.95-transformed.y,0.))*al-aInst.z*.25*max(.95-transformed.y,0.)*al;
if(id>.5&&id<2.5){float p2=ph+(id<1.5?0.:3.1416);transformed.y+=max(0.,sin(p2))*.13*al*aInst.z;transformed.z+=cos(p2)*.15*al*aInst.z;}
else{transformed.y+=(abs(sin(ph))*.07*aInst.z+sin(uTime*2.2+aInst.w*9.)*.012)*al;}
if(id>2.5&&id<4.5||id>5.5&&id<6.5){float ha=sin(uTime*.7+aInst.w*20.)*.22*al*(1.-aInst.z*.6);float cs=cos(ha),sn=sin(ha);transformed.xz=mat2(cs,-sn,sn,cs)*transformed.xz;transformed.y+=max(0.,sin(ph*2.))*.03*al*aInst.z;}`,
    fe: COAT_E + `float rid=vMat.w;if(rid>2.5&&rid<3.5){float bl=step(.045,fract(uTime*.23+vInst.w*7.));em*=(1.-vInst.y)*mix(.06,1.,bl);diffuseColor.rgb*=1.-vInst.y*.9;}
if(rid>3.5&&rid<4.5){em*=mix(.8+.5*sin(uTime*3.+vInst.w*9.),step(.5,fract(uTime*2.4))*2.4,vInst.y);}
if(rid>6.5)em*=1.-vInst.y*.85;if(uFl>.003){totalEmissiveRadiance=mix(totalEmissiveRadiance,vec3(1.9,1.7,1.25),uFl);diffuseColor.rgb*=1.-uFl;}`,
  }), MAXR);
  const gg = []; { const lb = new Build(); for (let k = 0; k < 16; k++) lb.geo(r() < .5 ? new T.DodecahedronGeometry(r(.1, .15)) : new T.OctahedronGeometry(r(.1, .16)), { c: k % 5 === 2 ? '#ffffff' : '#ffffff', id: k % 6 === 3 ? 3 : k % 3, r: .24, m: .4, flat: 1 }, r(-.34, .34), .12 + r(.2) * (1 - 0), r(-.2, .2), [r(6), r(6), r(6)]); gg.push(lb.build()); }
  const uG = [0, 1, 2, 3].map(() => new T.Color('#ffc83a')), gems = new T.InstancedMesh(gg[0], propMaterial({ key: 'rgem', uniforms: { uG: { value: uG } }, fp: 'uniform vec3 uG[4];', fc: 'diffuseColor.rgb=vMat.w<.5?uG[0]:(vMat.w<1.5?uG[1]:(vMat.w<2.5?uG[2]:uG[3]));', fe: 'totalEmissiveRadiance+=diffuseColor.rgb*.28;' }), MAXR);
  for (const o of [body, gems]) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.instanceMatrix.setUsage(T.DynamicDrawUsage); o.count = 0; scene.add(o); }
  const S = Array.from({ length: MAXR }, () => ({ down: 0, carry: 0, lw: 0, mv: 0, y: -99, x: 0 })), M = new T.Matrix4(), P = new T.Vector3(), Q = new T.Quaternion(), E = new T.Euler(0, 0, 0, 'YXZ'), K = new T.Vector3(), O = new T.Vector3(); let dtL = .016, tm = 0;
  return {
    setColors(l) { for (let k = 0; k < 4; k++) uG[k].set(l[k % l.length]); },
    // 0..5: better and better helpers; the crew flashes and jumps when the model changes
    setModel(m, instant) { m = clamp(Math.round(+m || 0), 0, MODELS.length - 1); if (m === model) return; model = m; ahead = Math.min(MODELS.length - 1, m + 1); idle = 0; body.geometry = build(m, Infinity); if (!instant) { uFl.value = 1; popV = 7; } },
    setCoat(n, instant) { if (n === coat) return; coat = n; wear(uCo, n); if (!instant) { uFl.value = 1; popV = 7; } },
    get model() { return model; }, MODELS: MODELS.length, prepare(m) { m = clamp(m | 0, 0, MODELS.length - 1); ahead = m; return !!geos[m]; },
    update(dt, t) { dtL = dt; tm = t; if (!geos[ahead] && (idle += dt) > 2) build(ahead, .6); if (uFl.value > 0) uFl.value = Math.max(0, uFl.value - dt * 1.8); if (pop || popV) { popV += (-pop * 190 - popV * 11) * dt; pop += popV * dt; if (Math.abs(pop) + Math.abs(popV) < .002) pop = popV = 0; } },
    sync(list) {
      const n = Math.min(MAXR, list.length); body.count = gems.count = n; let any = false; const a = aInst.array;
      for (let i = 0; i < n; i++) {
        const s = list[i], c = S[i]; c.down = damp(c.down, s.down ? 1 : 0, 9, dtL); c.carry = damp(c.carry, s.carry || 0, 12, dtL); const w = s.walk || 0; c.mv = damp(c.mv, Math.abs(w - c.lw) > 1e-4 ? 1 : 0, 10, dtL); c.lw = w;
        E.set(0, s.ry || 0, c.down * -1.32 + Math.sin(w * Math.PI * 2) * .05 * c.mv * (1 - c.down)); Q.setFromEuler(E); // display fixes: stand on deck/gangway/lava crust, keep clear of the funnel
        let x = s.x, z = s.z; const hx = x - POS.hopper.x, hz = z - POS.hopper.z, hd = Math.hypot(hx, hz) || 1; if (hd < 2.25 && z < DECK.z0) { x = POS.hopper.x + hx / hd * 2.25; z = POS.hopper.z + hz / hd * 2.25; }
        const dk = deckHeight(x, z), gy = Math.max(s.y, dk === null ? -9 : dk, x * x + z * z < 80 ? U.uLavaY.value + .02 : -9); c.y = Math.abs(c.x - x) > 2 || c.y < -9 ? gy : damp(c.y, gy, 14, dtL); c.x = x;
        P.set(x, c.y + c.down * .42, z); const kk = s.scale || 1.02; K.set(kk * (1 - pop * .5), kk * (1 + pop), kk * (1 - pop * .5)); M.compose(P, Q, K); K.setScalar(kk); body.setMatrixAt(i, M);
        a[i * 4] = w; a[i * 4 + 1] = c.down; a[i * 4 + 2] = c.mv; a[i * 4 + 3] = (i * .377) % 1;
        const cv = Math.max(.0001, c.carry * (1 - c.down * .9)); O.set(0, .56 + Math.abs(Math.sin(w * Math.PI * 2)) * .07 * c.mv, .78).applyQuaternion(Q).multiplyScalar(K.x).add(P); K.multiplyScalar(cv); M.compose(O, Q, K); gems.setMatrixAt(i, M); if (cv > .01) any = true;
      }
      gems.visible = any; body.instanceMatrix.needsUpdate = gems.instanceMatrix.needsUpdate = true; aInst.needsUpdate = true;
    },
  };
}

// The little miner: one skinned mesh (the part number of Build picks the bone), so all his props and faces cost a single draw call.
// Hands are posed by target points and two-bone IK, so an act is only a list of places and moods.
const MB = 27, LEG = 1, TORSO = 3, HEADB = 4, HELM = 5, EYE = 6, PUP = 7, MOUTH = 8, BROW = 9, ARMB = 11, GLASS = 17, CLOTH = 18, BEARD = 19, ARC = 20, STEAM = 21, ZZZ = 23, UPL = .27, LOL = .3;
const REST = [.8, .62, .24]; // the tea glass on its crate
export function createMiner(scene) {
  const b = new Build(), M = Array.from({ length: MB }, () => new T.Matrix4()), uM = { value: M }, root = new T.Group(); root.position.set(6.55, DECK.y, 6.2); root.rotation.y = .05; root.scale.setScalar(1.42); scene.add(root);
  const SUIT = { c: '#ff6a22', g: '#d8450f', r: .7 }, SKIN = { c: '#ffd0a4', g: '#ffb688', r: .6 }, BOOT = { c: '#5a3422', r: .7 }, HAIR = { c: '#ffece0', g: '#e8c8b4', r: .85 }, GLOVE = { c: '#ffd23c', r: .6 }, REF = { c: '#ffe98a', e: .35, r: .4 }, INK = { c: '#1b1222', r: .15 }, CU = { c: '#e8843c', g: '#a84818', r: .28, m: .7 }, TEA = { c: '#e0341a', g: '#8a0f0c', e: .45, r: .12 }, GLASSY = { c: '#fff3e2', e: .3, r: .1 };
  let id = 0; const I = (s) => ({ ...s, id });
  // legs hang from the hip, so they can tap, dangle and stretch out when he sits
  for (const s of [-1, 1]) { id = LEG + (s > 0 ? 1 : 0); b.box(.27, .36, .3, I({ c: '#3d3a63', r: .8 }), 0, -.18, 0, null, .09, 2); b.box(.31, .22, .46, I(BOOT), s * .01, -.39, .06, null, .09, 2); b.box(.32, .06, .47, I(DK), s * .01, -.47, .06, null, .02); }
  id = TORSO; b.sph(.42, I(SUIT), 0, .78, 0, [1, .98, .86], 18, 12); b.torus(.405, .055, I(BOOT), 0, .58, 0, [Math.PI / 2, 0, 0], 6, 22); b.box(.16, .13, .06, I(ST), 0, .58, .37, null, .02); for (const s of [-1, 1]) b.geo(new T.TorusGeometry(.4, .04, 5, 16, Math.PI * .95), I(REF), s * .17, .74, 0, [0, Math.PI / 2, .1], [.92, 1.02, 1]);
  b.box(.42, .46, .2, I({ c: '#2fb4a6', r: .6 }), 0, .86, -.4, null, .08, 2); b.cyl(.07, .07, .34, 8, I(YD), .13, .92, -.53);
  id = HEADB; b.sph(.43, I(SKIN), 0, .28, 0, [1, .94, .96], 20, 14); for (const s of [-1, 1]) { b.sph(.1, I(SKIN), s * .42, .24, 0, [.6, 1, 1], 8, 6); b.sph(.075, I({ c: '#ff8f72', r: .8 }), s * .25, .17, .325, [1.1, .8, .5], 8, 6); }
  b.sph(.115, I({ c: '#ff9d74', r: .5 }), 0, .2, .44, [1, .9, .9], 12, 9); for (const s of [-1, 1]) b.sph(.12, I(HAIR), s * .115, .1, .42, [1.35, .62, .7], 9, 7);
  for (let k = 0; k < 7; k++) { const a = k / 6 * 2.3 - 1.15 + Math.PI; b.sph(.1, I(HAIR), Math.sin(a) * .37, .2, Math.cos(a) * .35, [1, 1.2, .8], 7, 5); } // hair that only shows without the helmet
  b.geo(new T.ConeGeometry(.035, .24, 5), I(HAIR), .03, .74, -.02, [.35, 0, -.5]); b.geo(new T.ConeGeometry(.03, .2, 5), I(HAIR), -.04, .73, -.02, [.3, 0, .45]);
  id = BEARD; for (let k = 0; k < 9; k++) { const a = (k / 8 - .5) * 2.7; b.sph(.17 - Math.abs(k - 4) * .012, I(HAIR), Math.sin(a) * .34, -.03 - Math.cos(a) * .1, Math.cos(a) * .3 + .02, [1, 1.15, .9], 9, 7); } b.sph(.2, I(HAIR), 0, -.16, .27, [1, 1.05, .8], 10, 8);
  id = HELM; b.geo(new T.SphereGeometry(.47, 22, 10, 0, 6.2832, 0, 1.5), I(Y), 0, .0, 0); b.cyl(.535, .535, .05, 26, I(YD), 0, .04, .02); b.geo(new T.TorusGeometry(.47, .055, 6, 14, Math.PI * .8), I(YD), 0, .01, 0, [0, Math.PI / 2, Math.PI * .1]); b.cyl(.15, .15, .12, 14, I(DK), 0, .24, .43, [1.3, 0, 0]); b.cyl(.115, .115, .06, 14, I(glow('#fff4cc', 3)), 0, .255, .5, [1.3, 0, 0]); b.cyl(.43, .43, .02, 18, I({ c: '#6a3a12', r: .9 }), 0, .012, .02);
  for (const s of [-1, 1]) { id = EYE; b.sph(.105, I({ c: '#ffffff', e: .25, r: .3 }), s * .16, 0, -.03, [.95, 1.2, .5], 10, 8); id = PUP; b.sph(.066, I(INK), s * .15, -.005, .02, [.9, 1.2, .5], 9, 7); b.sph(.024, I(glow('#ffffff', 1.2)), s * .15 + .022, .035, .052, null, 5, 4); id = ARC; b.geo(new T.TorusGeometry(.08, .025, 5, 10, Math.PI), I(INK), s * .16, -.03, .015, null, [1, .85, 1]); id = BROW + (s > 0 ? 1 : 0); b.box(.19, .07, .08, I(HAIR), 0, 0, 0, [-.1, 0, 0], .03); }
  id = MOUTH; b.sph(.085, I({ c: '#6a1420', r: .6 }), 0, 0, 0, [1, 1, .4], 12, 9); b.sph(.05, I({ c: '#ff7a78', r: .6 }), 0, -.04, .012, [1, .6, .5], 8, 6);
  for (const s of [-1, 1]) { const A = ARMB + (s > 0 ? 3 : 0); id = A; b.sph(.13, I(SUIT), 0, 0, 0, null, 9, 7); b.beam([0, 0, 0], [0, -UPL, 0], .1, I(SUIT), 9); id = A + 1; b.sph(.1, I(SUIT), 0, 0, 0, null, 8, 6); b.beam([0, 0, 0], [0, -.2, 0], .088, I(SUIT), 9); b.torus(.09, .03, I(REF), 0, -.17, 0, [Math.PI / 2, 0, 0], 5, 10); id = A + 2; b.sph(.115, I(GLOVE), 0, 0, 0, null, 9, 7); b.sph(.055, I(GLOVE), s * -.07, .02, .08, null, 7, 5); b.sph(.05, I(GLOVE), 0, -.1, .02, [1.5, 1, 1], 7, 5); }
  // a proper Turkish tea corner: crate, double teapot over embers, tulip glass on its saucer
  id = 0; b.box(.66, .46, .56, I({ c: '#b87444', g: '#8a4f2c', r: .85 }), .98, .23, .04, null, .03); for (const y of [.1, .36]) b.box(.7, .07, .6, I(WOODD), .98, y, .04, null, .02); b.cyl(.13, .13, .02, 14, I({ c: '#fff6ea', r: .3 }), REST[0], .47, REST[2]); b.torus(.11, .015, I(RED), REST[0], .482, REST[2], [Math.PI / 2, 0, 0], 4, 16);
  { const x = 1.08, z = -.02; b.cyl(.13, .15, .07, 12, I(DK), x, .5, z); b.torus(.13, .02, I(glow('#ff7a20', 2.2)), x, .535, z, [Math.PI / 2, 0, 0], 5, 14); b.sph(.17, I(CU), x, .66, z, [1, .78, 1], 14, 9); b.sph(.12, I(CU), x, .86, z, [1, .8, 1], 12, 8); b.cyl(.105, .115, .03, 12, I(GOLD), x, .785, z); b.cyl(.05, .09, .03, 10, I(GOLD), x, .955, z); b.sph(.032, I(DK), x, .99, z, null, 6, 5); b.beam([x - .1, .64, z + .06], [x - .25, .76, z + .12], .026, I(CU), 6); b.beam([x - .07, .85, z + .04], [x - .18, .93, z + .09], .02, I(CU), 6); b.torus(.085, .02, I(DK), x + .15, .68, z - .04, [0, .4, 0], 5, 10); b.torus(.06, .017, I(DK), x + .115, .87, z - .03, [0, .4, 0], 5, 10); }
  id = GLASS; { const pr = (l) => l.map(([x, y]) => new T.Vector2(x, y)); b.geo(new T.LatheGeometry(pr([[.0, -.145], [.07, -.145], [.074, -.125], [.045, -.105], [.075, -.07], [.082, -.035], [.062, .02], [.064, .06], [.074, .095]]), 12), I(TEA)); b.geo(new T.LatheGeometry(pr([[.074, .093], [.086, .135], [.078, .135], [.066, .09], [0, .088]]), 12), I(GLASSY)); b.torus(.083, .009, I(GOLD), 0, .135, 0, [Math.PI / 2, 0, 0], 4, 14); b.torus(.075, .008, I(GOLD), 0, -.075, 0, [Math.PI / 2, 0, 0], 4, 14); }
  id = CLOTH; b.box(.24, .05, .2, I({ c: '#fff4e0', r: .9 }), 0, -.03, .06, [.2, 0, 0], .02); b.box(.25, .055, .05, I({ c: '#e8392c', r: .9 }), 0, -.03, .1, [.2, 0, 0], .01); b.box(.1, .18, .04, I({ c: '#fff4e0', r: .9 }), .03, -.14, .1, [.25, 0, .2], .01);
  for (let k = 0; k < 2; k++) { id = STEAM + k; b.sph(.055, I({ c: '#fff2e4', e: .5, r: 1 }), 0, 0, 0, null, 7, 5); b.sph(.04, I({ c: '#fff2e4', e: .5, r: 1 }), .05, .04, 0, null, 6, 4); }
  for (let k = 0; k < 3; k++) { id = ZZZ + k; const Z = I(glow('#bfe6ff', 1.5)); b.box(.2, .05, .05, Z, 0, .09, 0, null, 0); b.box(.2, .05, .05, Z, 0, -.09, 0, null, 0); b.bar([.075, .08, 0], [-.075, -.08, 0], .05, .05, Z); }
  const mesh = new T.Mesh(b.build(), propMaterial({ key: 'miner', uniforms: { uM }, vp: `uniform mat4 uM[${MB}];`, vm: 'mat4 bm=uM[int(aMat.w+.5)];transformed=(bm*vec4(transformed,1.)).xyz;transformedNormal=normalize(normalMatrix*(mat3(bm)*objectNormal));vNormal=transformedNormal;' }));
  mesh.customDepthMaterial = new T.ShaderMaterial({ uniforms: { uM }, vertexShader: `uniform mat4 uM[${MB}];attribute vec4 aMat;void main(){gl_Position=projectionMatrix*modelViewMatrix*uM[int(aMat.w+.5)]*vec4(position,1.);}`, fragmentShader: '#include <packing>\nvoid main(){gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}' });
  mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; root.add(mesh);

  // ---------- posing ----------
  const E = new T.Euler(0, 0, 0, 'YXZ'), Q = new T.Quaternion(), P3 = new T.Vector3(), S3 = new T.Vector3(), W3 = new T.Vector3(), X = new T.Vector3(), Y3 = new T.Vector3(), Z = new T.Vector3(), H = new T.Vector3(), EL = new T.Vector3(), D = new T.Vector3(), POLE = new T.Vector3(), L = new T.Matrix4(), base = new T.Matrix4(), headL = new T.Matrix4(), ZERO = new T.Matrix4().makeScale(0, 0, 0);
  const put = (m, parent, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => { E.set(rx, ry, rz, 'YXZ'); L.compose(P3.set(x, y, z), Q.setFromEuler(E), S3.set(sx, sy, sz)); return parent ? m.multiplyMatrices(parent, L) : m.copy(L); };
  const seg = (m, from, to, len, parent) => { Y3.subVectors(from, to); const l = Y3.length() || 1e-3; Y3.multiplyScalar(1 / l); Z.copy(POLE).addScaledVector(Y3, -POLE.dot(Y3)).normalize(); X.crossVectors(Y3, Z); L.makeBasis(X, Y3.multiplyScalar(l / len), Z).setPosition(from); m.multiplyMatrices(parent, L); };
  const arm = (s, h) => {
    const A = ARMB + (s > 0 ? 3 : 0); W3.set(s * .39, .98, .02); D.subVectors(h, W3); const d = Math.max(.12, D.length()); D.multiplyScalar(1 / d); const k = Math.max(1, d / ((UPL + LOL) * .995)), a = UPL * k, c = LOL * k, x = (a * a + d * d - c * c) / (2 * d), y = Math.sqrt(Math.max(0, a * a - x * x));
    POLE.set(s * .85, -.45, -.4); POLE.addScaledVector(D, -POLE.dot(D)).normalize(); EL.copy(W3).addScaledVector(D, x).addScaledVector(POLE, y); seg(M[A], W3, EL, UPL, M[TORSO]); seg(M[A + 1], EL, h, LOL, M[TORSO]); Y3.subVectors(EL, h).normalize(); Z.copy(POLE).addScaledVector(Y3, -POLE.dot(Y3)).normalize().multiplyScalar(-1); X.crossVectors(Y3, Z); L.makeBasis(X, Y3, Z).setPosition(h); M[A + 2].multiplyMatrices(M[TORSO], L);
  };
  // p = wanted pose, c = shown pose. lh / rh = 1: the hand target is measured from the head, so it sticks to helmet, brow and mouth
  const p = { yaw: 0, pitch: 0, tilt: 0, lean: 0, twist: 0, sway: 0, sq: 0, mo: 0, mw: 0, eye: 1, pup: 1, bY: 0, bA: 0, jaw: 0, sit: 0, hr: 0, legL: 0, legR: 0, cloth: 0, gT: 0, lx: 0, ly: 0, lz: 0, rx: 0, ry: 0, rz: 0, lh: 0, rh: 0 }, c = { ...p }, KEYS = Object.keys(p), still = { by: 0, spin: 0, hy: 0, hs: 0, arc: 0, hold: 0, ox: 0, k: 12 }, q = { ...still }; // q: used as it is, without smoothing
  const left = (x, y, z, h = 0) => { p.lx = x; p.ly = y; p.lz = z; p.lh = h; }, right = (x, y, z, h = 0) => { p.rx = x; p.ry = y; p.rz = z; p.rh = h; }, hop = (u, a, d, h) => { const x = (u - a) / d; return x > 0 && x < 1 ? 4 * h * x * (1 - x) : 0; }, abs = Math.abs, sin = Math.sin;
  const ACT = {
    wave: [2.7, (u) => { right(.66 + sin(u * 11) * .17, 1.62, .2); left(-.5, .62, .16); p.pitch = .46; p.yaw = .05; p.tilt = sin(u * 5.5) * .1; p.twist = .1; p.sway = sin(u * 5.5) * .05; p.mo = .8; p.bY = .8; q.arc = u > .25 && u < 2.3 ? 1 : 0; q.by = abs(sin(u * 5.5)) * .04; }],
    wipe: [3.3, (u) => { p.cloth = u > .15 && u < 2.7 ? 1 : 0; if (u < 2.1) { left(sin(u * 6.5) * .23 - .04, .47, .52, 1); p.pitch = .34; p.yaw *= .3; p.tilt = sin(u * 6.5) * .1; p.hr = -.3; p.eye = .35; p.bA = .5; p.bY = .5; } else { left(-.62, .55, .3); p.mo = 1; p.sq = .1; p.pitch = .1; p.bA = .5; q.arc = -1; p.sway = sin(u * 3) * .05; } right(.5, .62, .16); }],
    tea: [8.2, (u) => {
      const sip = u > 1.7 && u < 3.3 || u > 5 && u < 6.3; q.hold = u > .72 && u < 7.55 ? 1 : 0; left(-.5, .62, .16);
      if (u < .72 || u > 7) { right(REST[0] - .02, REST[1] + .03, REST[2] + .06); p.yaw = .85; p.pitch = -.05; p.twist = .32; }
      else if (sip) { right(.05, .02, .63, 1); p.pitch = .42; p.yaw = .1; p.gT = .95; q.arc = -1; p.bY = .5; }
      else { right(.3, 1.0, .5); p.pitch = .38; p.yaw = .05; if (u > 3.3) { p.mo = .75; q.arc = 1; p.bY = .7; p.tilt = sin(u * 4) * .12; p.sway = sin(u * 4) * .06; } }
    }],
    tap: [4.6, (u) => { left(-.52, .64, .12); right(.52, .64, .12); p.legR = -.42 * Math.max(0, sin(u * 9)); p.yaw = sin(u * 1.5) * .6; p.pitch = .3; p.bA = -.55; p.tilt = .1; p.sway = .05; if (u > 3.2) { p.bA = .5; p.sq = .06; left(-.68, .95, .3); right(.68, .95, .3); p.tilt = sin(u * 5) * .14; p.mo = .4; p.yaw = 0; p.legR = 0; } }],
    helm: [2.2, (u) => { left(-.44, .5, .22, 1); right(.44, .5, .22, 1); p.hr = sin(u * 13) * .16 * ss(2, 1.4, u); q.hy = abs(sin(u * 6.5)) * .05; p.pitch = .3; p.eye = .8; p.bY = .5; p.mo = u > 1.5 ? .5 : 0; }],
    dance: [5, (u) => { const s = sin(u * 6.6); q.by = abs(s) * .16; p.sway = s * .16; p.twist = sin(u * 3.3) * .3; left(-.66, 1.15 + s * .38, .22); right(.66, 1.15 - s * .38, .22); p.legL = s > 0 ? -.55 * s : 0; p.legR = s < 0 ? .55 * s : 0; p.tilt = -s * .14; p.pitch = .36; p.yaw = 0; p.mo = .7; p.bY = .6; q.arc = 1; }],
    fists: [1.8, (u) => { const s = sin(u * 9); q.by = abs(s) * .44; left(-.56, 1.72 + s * .16, .16); right(.56, 1.72 - s * .16, .16); p.pitch = .4; p.mo = 1.35; p.jaw = .5; p.bY = 1; p.legL = .5 * abs(s); p.legR = -.5 * abs(s); q.arc = 1; q.hy = abs(sin(u * 9 - .5)) * .1; }],
    toss: [2.1, (u) => { const x = clamp((u - .28) / 1.12), up = x > 0 && x < 1; q.hy = 4 * 1.25 * x * (1 - x); q.hs = x * 12.566; q.by = hop(u, .1, .5, .3) + hop(u, 1.45, .4, .2); if (u < .28) right(.4, .62, .1, 1); else right(.42, up ? 1.75 : 1.55, .2); if (u > .9 && u < 1.6) left(-.42, 1.72, .2); else left(-.6, 1.5, .1); p.pitch = up ? .85 : .4; p.mo = 1.2; p.jaw = .4; p.bY = 1; q.arc = up ? 0 : 1; p.sq = u < .12 ? .2 : 0; }],
    twirl: [1.9, (u) => { q.spin = ss(.16, .8, u) * 6.2832; q.by = hop(u, .14, .66, .62) + hop(u, .95, .32, .22) + hop(u, 1.3, .32, .22); left(-.62, 1.6, .1); right(.62, 1.6, .1); p.sq = u < .14 || u > .8 && u < .92 ? .22 : 0; p.pitch = .4; p.mo = 1.3; p.jaw = .5; p.bY = 1; q.arc = 1; p.legL = -.3; p.legR = .3; q.hy = hop(u, .5, .5, .18); }],
    scared: [2, (u) => { left(-.4, .52, .2, 1); right(.4, .52, .2, 1); q.by = hop(u, 0, .28, .3); q.ox = sin(u * 46) * .016; p.sq = u > .22 ? .22 : -.1; p.hr = .16; q.hy = -.03 + hop(u, .02, .3, .2); p.eye = 1.45; p.pup = .55; p.bA = 1; p.bY = .8; p.mo = .95; p.mw = .6 + sin(u * 34) * .3; p.pitch = .22; p.yaw = sin(u * 40) * .07; p.lean = -.1; p.legL = sin(u * 38) * .12; p.legR = -p.legL; }],
    worry: [1e9, (u) => { left(-.36, .13, .46, 1); right(.36, .13, .46, 1); p.eye = 1.3; p.pup = .65; p.bA = 1; p.bY = .9; p.mo = 1.1; p.jaw = .7; p.pitch = .34; p.yaw = sin(u * 1.9) * .5; p.sway = sin(u * 9) * .05; q.by = abs(sin(u * 9)) * .05; p.legL = -.35 * Math.max(0, sin(u * 9)); p.legR = -.35 * Math.max(0, -sin(u * 9)); q.ox = sin(u * 41) * .008; }],
    awe: [3.4, (u) => {
      const n = aweSec - .55, f = u > n ? clamp((u - n) / .3) : 0, pop = u < .12 ? 0 : 1; p.sq = u < .12 ? .26 : -.07; q.by = hop(u, .12, .36, .34); q.hy = pop * (u > n ? .62 * (1 - f * f) + hop(u, n + .3, .22, .1) : .62 * (1 - Math.exp(-(u - .12) * 9) * Math.cos((u - .12) * 13)) + sin(u * 5) * .035); q.hs = u > n ? 0 : sin(u * 2.4) * .5 * pop; p.hr = pop && u < n ? -.12 + sin(u * 3.7) * .1 : 0;
      p.eye = 1.6; p.pup = .62; p.bY = 1.9; p.mo = 1.75; p.jaw = 1.25; p.lean = -.2; p.yaw = clamp(aimY, -.62, .62); p.pitch = Math.min(.72, aimP); p.twist = clamp(aimY, -.5, .5) * .5; W3.set(sin(aimY) * Math.cos(aimP), sin(aimP), Math.cos(aimY) * Math.cos(aimP)).multiplyScalar(.66);
      if (aimY < 0) { left(-.39 + W3.x, .98 + W3.y + sin(u * 17) * .02, .02 + W3.z); right(.47, .0, .34, 1); } else { right(.39 + W3.x, .98 + W3.y + sin(u * 17) * .02, .02 + W3.z); left(-.47, .0, .34, 1); }
      if (u > n + .3) { p.mo = .9; p.jaw = .3; q.arc = 1; }
    }],
    doze: [1e9, (u) => { const s = sin(u * 1.5), jerk = Math.max(0, sin(u * .45 + 4)) ** 24; p.sit = 1; p.legL = -1.42; p.legR = -1.42; left(-.17, .56, .44); right(.17, .56, .44); p.pitch = .1 - .12 * s + jerk * .2; p.yaw = .22; p.tilt = .26 + s * .05 - jerk * .2; p.lean = -.06; p.sq = s * .035; p.mo = .3 + s * .28; p.hr = .13; q.arc = -1; p.bY = -.3; q.k = 4; }],
    wake: [1, (u) => { q.by = hop(u, .02, .42, .42); p.eye = 1.5; p.pup = .6; p.bY = 1.4; p.mo = u < .5 ? 1.2 : .3; left(-.72, 1.2, .15); right(.72, 1.2, .15); q.hy = hop(u, .05, .55, .5); p.pitch = .35; }],
  };
  const IDLE = ['tea', 'wave', 'wipe', 'dance', 'helm', 'wave', 'tea', 'wipe'], JOY = ['fists', 'toss', 'twirl'], v = new T.Vector3(), old = new T.Vector3(), hL = new T.Vector3(-.58, .6, .2), hR = new T.Vector3(.58, .6, .2), G = new T.Vector3(...REST), pt = new T.Vector3(), g3 = new T.Vector3();
  let act = '', at = 0, dur = 0, gap = 3.5, idle = 0, joy = 0, blink = 2, quiet = 0, zz = 0, aweSec = 3.4, aimY = 0, aimP = .8, aimAt = null, vy = 0, beard = 0, lastBy = 0, st = 0;
  const go = (n, sec) => { act = n; at = 0; dur = sec || (n ? ACT[n][0] : 0); }, wakeUp = () => { quiet = 0; };
  return root.userData.miner = {
    root, get act() { return act; },
    cheer() { wakeUp(); if (act === 'awe' || act === 'scared' && at < .8) return; go(JOY[joy++ % JOY.length]); },
    scared() { wakeUp(); go('scared'); },
    // at: a point that may move (the live position of the phoenix), he looks and points at it; without one he looks straight up over the mine
    awe(at_ = null, sec = 3.4) { wakeUp(); aimAt = at_; aweSec = Math.max(1.4, sec); go('awe', aweSec); },
    play(n) { if (ACT[n]) go(n); },
    update(dt, t, look, anger) {
      st += dt; at += dt; if (look.y < 4.3 || abs(look.x - old.x) + abs(look.z - old.z) > 1.8) { quiet = 0; old.copy(look); } else { quiet += dt; old.lerp(look, Math.min(1, dt * .5)); } // somebody plays: the scoop digs or really travels
      // what to do next
      if (act && at > dur) { const was = act; go(''); gap = 2.5 + (sin(st * 37) + 1) * 2; if (was === 'scared' && ++idle % 2) go('wipe'); }
      if (act === 'worry' && anger < .6) go(''); if (act === 'doze' && quiet < .5) go('wake');
      if (anger > .75 && (!act || act === 'doze' || ACT[act][0] > 2.1 && act !== 'awe' && act !== 'worry')) go('worry');
      if (!act) { gap -= dt; if (quiet > 26) go('doze'); else if (gap < 0) go(quiet > 7 && idle++ % 2 ? 'tap' : IDLE[idle++ % IDLE.length]); }
      // resting pose: breathing, eyes and head on the scoop
      v.copy(look).sub(root.position); const yaw = clamp(Math.atan2(v.x, v.z) - root.rotation.y, -.95, .95), dist = Math.hypot(v.x, v.z), hy = clamp(yaw, -.55, .55), hp = clamp(Math.atan2(v.y - 2.2, dist) * .6 + .2, -.05, .6);
      for (const n of KEYS) p[n] = 0; for (const n in still) q[n] = still[n]; p.eye = p.pup = 1; p.yaw = hy; p.pitch = hp; p.tilt = sin(t * .9) * .03; p.twist = clamp(yaw - hy, -1.3, 1.3) * .6 + yaw * .15; p.sway = sin(t * .7) * .025; left(-.58, .6 + sin(t * 1.3) * .015, .2); right(.58, .6 + sin(t * 1.3 + .5) * .015, .2);
      if (act === 'awe') { if (aimAt) { g3.set(aimAt.x, aimAt.y, aimAt.z).sub(root.position); g3.y -= 2; aimY = clamp(Math.atan2(g3.x, g3.z) - root.rotation.y, -1.9, 1.9); aimP = clamp(Math.atan2(g3.y, Math.hypot(g3.x, g3.z)) + .25, .3, .95); } else { aimY = -.7; aimP = .8; } }
      if (act) ACT[act][1](at);
      const kk = 1 - Math.exp(-dt * q.k); for (const n of KEYS) if (n !== 'lh' && n !== 'rh') c[n] += (p[n] - c[n]) * kk;
      blink -= dt; if (blink < 0) blink = 1.6 + (sin(st * 91) + 1) * 1.6; const bl = blink < .12 ? .12 : 1, br = sin(t * 2.1) * .012;
      // spring for the beard
      const a = clamp((q.by - lastBy) / Math.max(dt, .004), -6, 6); lastBy = q.by; vy += ((-a * .05 - beard) * 160 - vy * 13) * Math.min(dt, .03); beard = clamp(beard + vy * Math.min(dt, .03), -.25, .25);
      // skeleton
      put(base, null, q.ox, q.by - c.sit * .33, -c.sit * .12, 0, q.spin, 0); put(M[TORSO], base, 0, .4 * c.sq, 0, c.lean, c.twist, c.sway, 1 + c.sq * .4 - br, 1 - c.sq + br * 1.6, 1 + c.sq * .4 - br); M[0].identity();
      for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; put(M[LEG + i], base, s * .17, .5 - c.sq * .1, 0, i ? c.legR : c.legL, s * (.06 + c.sit * .22), 0, 1, 1 - Math.max(0, c.sq) * .5, 1); }
      put(headL, null, 0, 1.16, 0, -c.pitch, c.yaw, c.tilt); M[HEADB].multiplyMatrices(M[TORSO], headL); const hd = M[HEADB];
      put(M[HELM], hd, 0, .4, -.05, -.3 + c.hr + c.pitch * Math.min(1, q.hy * 1.7), q.hs, -c.tilt * Math.min(1, q.hy * 1.7)); M[HELM].elements[13] += q.hy; put(M[BEARD], hd, 0, -c.jaw * .1 + beard, c.jaw * .02, c.jaw * .16 - beard * .6, 0, 0, 1, 1 + c.jaw * .1 + beard * .5, 1);
      const gx = act ? 0 : clamp(yaw - hy, -1, 1), arc = q.arc !== 0; if (arc) { M[EYE].copy(ZERO); M[PUP].copy(ZERO); put(M[ARC], hd, 0, .315 + (q.arc < 0 ? .0 : -.0), .39, q.arc < 0 ? Math.PI : 0, 0, 0); } else { M[ARC].copy(ZERO); put(M[EYE], hd, 0, .315, .385, 0, 0, 0, 1, c.eye * bl, 1); put(M[PUP], hd, gx * .035, .315 + (act === 'awe' ? .03 : 0), .385 + (c.eye - 1) * .012, 0, 0, 0, 1, c.pup * Math.min(1.1, c.eye) * bl, 1); }
      for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; put(M[BROW + i], hd, s * .165, .45 + c.bY * .035 + Math.max(0, c.eye - 1) * .04, .385 + c.bY * .004, 0, 0, s * (-.2 - c.bA * .4)); }
      put(M[MOUTH], hd, 0, .02 - c.jaw * .055, .47 - c.jaw * .015, 0, 0, 0, Math.max(.001, c.mo * (1 + c.mw * .5) * (1 - c.jaw * .15)), Math.max(.001, c.mo * (1 - c.mw * .4) * (1 + c.jaw * .3)), Math.max(.001, c.mo));
      // hands
      pt.set(p.lx, p.ly, p.lz); if (p.lh) pt.applyMatrix4(headL); hL.lerp(pt, 1 - Math.exp(-dt * (q.k > 5 ? 17 : 5))); arm(-1, hL); pt.set(p.rx, p.ry, p.rz); if (p.rh) pt.applyMatrix4(headL); hR.lerp(pt, 1 - Math.exp(-dt * (q.k > 5 ? 17 : 5))); arm(1, hR);
      // things
      if (q.hold) { g3.copy(hR); g3.y += .1; g3.z += .05; g3.applyMatrix4(M[TORSO]); G.lerp(g3, 1 - Math.exp(-dt * 40)); } else G.lerp(g3.set(REST[0], REST[1], REST[2]), 1 - Math.exp(-dt * 20)); put(M[GLASS], null, G.x, G.y, G.z, -c.gT, 0, 0, 1.12); put(M[CLOTH], M[ARMB + 2], 0, 0, 0, 0, 0, 0, Math.max(.001, c.cloth));
      for (let i = 0; i < 2; i++) { const f = (st * .42 + i * .5) % 1; put(M[STEAM + i], null, .83 - f * .06 + sin(st * 2 + i * 3) * .03, .8 + f * .5, .12, 0, st + i, 0, Math.max(.001, sin(f * 3.14) * 1.1)); }
      zz += ((act === 'doze' && at > 1.2 ? 1 : 0) - zz) * Math.min(1, dt * 4); for (let i = 0; i < 3; i++) { if (zz < .02) { M[ZZZ + i].copy(ZERO); continue; } const f = (st * .3 + i / 3) % 1; put(M[ZZZ + i], null, .32 + f * .55 + sin(st * 1.8 + i * 2) * .06, 1.25 + f * 1.15, .3, -.45, .1, sin(st * 2 + i) * .25, Math.max(.001, zz * sin(Math.min(1, f * 1.15) * 3.14) * (.65 + f * .9))); }
    },
  };
}
