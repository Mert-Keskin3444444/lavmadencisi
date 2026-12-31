import * as T from 'three';
import { Build, clamp, damp, rng } from './util.js';
import { U, propMaterial, litMaterial } from './lit.js';
import { POS } from '../config.js';
import { DECK, deckHeight } from './props.js';
import { Y, YD, DK, ST, IR, TEAL, RED, WHITE, glow } from './palette.js';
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
  const r = rng(31), aInst = new T.InstancedBufferAttribute(new Float32Array(MAXR * 4), 4).setUsage(T.DynamicDrawUsage), uFl = { value: 0 };
  // models are built in slices ahead of time, or at once when nobody asked in time
  const geos = [], jobs = [], build = (m, ms) => { if (geos[m]) return geos[m]; const J = jobs[m] || (jobs[m] = { b: new Build(), it: null }), t = performance.now(); J.it = J.it || MODELS[m](J.b); do { if (J.it.next().done) { const g = J.b.build(); g.setAttribute('aInst', aInst); jobs[m] = null; return (geos[m] = g); } } while (performance.now() - t < ms); return null; };
  let model = 0, ahead = 1, idle = 0, pop = 0, popV = 0; const g = build(0, Infinity);
  const body = new T.InstancedMesh(g, propMaterial({ key: 'robot', uniforms: { uFl }, vp: 'uniform float uTime;attribute vec4 aInst;varying vec4 vInst;', fp: 'varying vec4 vInst;uniform float uFl;',
    vm: `vInst=aInst;float id=aMat.w,ph=aInst.x*6.2832,al=1.-aInst.y;
if(id>6.5&&id<7.5){transformed.y=.52+(transformed.y-.52)*(.8+.35*al*aInst.z+.16*sin(uTime*31.+aInst.w*40.))*(.05+.95*al);}
if(id>7.5&&id<8.5){float ra=uTime*2.4+aInst.w*9.,rc=cos(ra),rs=sin(ra);transformed.xz=mat2(rc,-rs,rs,rc)*transformed.xz;transformed.y+=sin(uTime*2.6+aInst.w*9.)*.035;}
if(id>8.5)transformed.z+=sin(uTime*(7.+5.*aInst.z)+aInst.w*9.+transformed.y*3.)*(.2*max(abs(transformed.x)-.3,0.)+.12*max(.95-transformed.y,0.))*al-aInst.z*.25*max(.95-transformed.y,0.)*al;
if(id>.5&&id<2.5){float p2=ph+(id<1.5?0.:3.1416);transformed.y+=max(0.,sin(p2))*.13*al*aInst.z;transformed.z+=cos(p2)*.15*al*aInst.z;}
else{transformed.y+=(abs(sin(ph))*.07*aInst.z+sin(uTime*2.2+aInst.w*9.)*.012)*al;}
if(id>2.5&&id<4.5||id>5.5&&id<6.5){float ha=sin(uTime*.7+aInst.w*20.)*.22*al*(1.-aInst.z*.6);float cs=cos(ha),sn=sin(ha);transformed.xz=mat2(cs,-sn,sn,cs)*transformed.xz;transformed.y+=max(0.,sin(ph*2.))*.03*al*aInst.z;}`,
    fe: `float rid=vMat.w;if(rid>2.5&&rid<3.5){float bl=step(.045,fract(uTime*.23+vInst.w*7.));em*=(1.-vInst.y)*mix(.06,1.,bl);diffuseColor.rgb*=1.-vInst.y*.9;}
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

export function createMiner(scene) {
  const mat = propMaterial(), b = new Build(), root = new T.Group(); root.position.set(6.55, DECK.y, 6.2); root.rotation.y = .05; root.scale.setScalar(1.42); scene.add(root);
  const mesh = (p) => { const o = new T.Mesh(b.build(), mat); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const SUIT = { c: '#ff6a22', g: '#d8450f', r: .7 }, SKIN = { c: '#ffd0a4', g: '#ffb688', r: .6 }, BOOT = { c: '#5a3422', r: .7 }, HAIR = { c: '#ffece0', g: '#e8c8b4', r: .85 }, GLOVE = { c: '#ffd23c', r: .6 }, REF = { c: '#ffe98a', e: .35, r: .4 };
  // legs + torso
  const bodyG = new T.Group(); root.add(bodyG);
  for (const s of [-1, 1]) { b.box(.27, .36, .3, { c: '#3d3a63', r: .8 }, s * .17, .32, 0, null, .09, 2); b.box(.31, .22, .46, BOOT, s * .18, .11, .06, null, .09, 2); b.box(.32, .06, .47, DK, s * .18, .03, .06, null, .02); } mesh(root);
  b.sph(.42, SUIT, 0, .78, 0, [1, .98, .86], 18, 12); b.torus(.405, .055, BOOT, 0, .58, 0, [Math.PI / 2, 0, 0], 6, 22); b.box(.16, .13, .06, ST, 0, .58, .37, null, .02); for (const s of [-1, 1]) b.geo(new T.TorusGeometry(.4, .04, 5, 16, Math.PI * .95), REF, s * .17, .74, 0, [0, Math.PI / 2, .1], [.92, 1.02, 1]);
  b.box(.42, .46, .2, { c: '#2fb4a6', r: .6 }, 0, .86, -.4, null, .08, 2); b.cyl(.07, .07, .34, 8, YD, .13, .92, -.53); mesh(bodyG);
  // head pivots at the neck
  const head = new T.Group(); head.position.y = 1.16; bodyG.add(head);
  b.sph(.43, SKIN, 0, .28, 0, [1, .94, .96], 20, 14); for (const s of [-1, 1]) { b.sph(.1, SKIN, s * .42, .24, 0, [.6, 1, 1], 8, 6); b.sph(.075, { c: '#ff8f72', r: .8 }, s * .25, .17, .325, [1.1, .8, .5], 8, 6); b.box(.19, .07, .08, HAIR, s * .165, .45, .385, [-.1, 0, s * -.2], .03); }
  b.sph(.115, { c: '#ff9d74', r: .5 }, 0, .2, .44, [1, .9, .9], 12, 9);
  for (let k = 0; k < 9; k++) { const a = (k / 8 - .5) * 2.7; b.sph(.17 - Math.abs(k - 4) * .012, HAIR, Math.sin(a) * .34, -.03 - Math.cos(a) * .1, Math.cos(a) * .3 + .02, [1, 1.15, .9], 9, 7); } b.sph(.2, HAIR, 0, -.16, .27, [1, 1.05, .8], 10, 8);
  for (const s of [-1, 1]) b.sph(.12, HAIR, s * .115, .1, .42, [1.35, .62, .7], 9, 7);
  b.at(0, .4, -.05, 0, 1, -.3); b.geo(new T.SphereGeometry(.47, 22, 10, 0, 6.2832, 0, 1.5), Y, 0, .0, 0); b.cyl(.535, .535, .05, 26, YD, 0, .04, .02); b.geo(new T.TorusGeometry(.47, .055, 6, 14, Math.PI * .8), YD, 0, .01, 0, [0, Math.PI / 2, Math.PI * .1]); b.cyl(.15, .15, .12, 14, DK, 0, .24, .43, [1.3, 0, 0]); b.cyl(.115, .115, .06, 14, glow('#fff4cc', 3), 0, .255, .5, [1.3, 0, 0]); b.end();
  mesh(head);
  for (const s of [-1, 1]) { b.sph(.105, { c: '#ffffff', e: .25, r: .3 }, s * .16, 0, -.03, [.95, 1.2, .5], 10, 8); b.sph(.066, { c: '#1b1222', r: .15 }, s * .15, -.005, .02, [.9, 1.2, .5], 9, 7); b.sph(.024, glow('#ffffff', 1.2), s * .15 + .022, .035, .052, null, 5, 4); } const eyes = mesh(head); eyes.castShadow = false; eyes.position.set(0, .315, .385);
  b.sph(.085, { c: '#6a1420', r: .6 }, 0, 0, 0, [1, 1, .4], 10, 8); const mouth = mesh(head); mouth.castShadow = false; mouth.position.set(0, .02, .47);
  const arms = [-1, 1].map((s) => { b.sph(.13, SUIT, 0, 0, 0, null, 9, 7); b.beam([0, 0, 0], [0, -.27, 0], .1, SUIT, 9); b.beam([0, -.26, 0], [0, -.42, .07], .085, SUIT, 8); b.torus(.09, .03, REF, 0, -.36, .04, [Math.PI / 2 - .3, 0, 0], 5, 10); b.sph(.115, GLOVE, 0, -.49, .09, null, 9, 7); const g = new T.Group(); g.position.set(s * .39, .98, .02); bodyG.add(g); mesh(g); return g; });
  let mode = 0, tm = 0, blink = 2, jy = 0; const cur = { yaw: 0, pitch: 0, aL: 0, aR: 0, zL: 0, zR: 0, m: 0, e: 1, y: 0, sq: 0 }, v = new T.Vector3();
  return {
    root, cheer() { mode = 1; tm = 1.5; }, scared() { mode = 2; tm = 1.7; },
    update(dt, t, look, anger) {
      if (tm > 0) { tm -= dt; if (tm <= 0) mode = 0; }
      v.copy(look).sub(root.position); const yaw = clamp(Math.atan2(v.x, v.z) - root.rotation.y, -.95, .95), dist = Math.hypot(v.x, v.z); let hy = clamp(yaw, -.55, .55), hp = clamp(Math.atan2(v.y - 2.2, dist) * .6 + .2, -.05, .6);
      const calm = mode === 0; let aL = .35 + Math.sin(t * 1.3) * .06, aR = .35 + Math.sin(t * 1.3 + .5) * .06, zL = -.28, zR = .28, m = 0, e = 1, y = 0, tw = clamp(yaw - hy, -1.3, 1.3) * .6 + yaw * .15;
      if (calm) { const c = (t * .11) % 1; if (c > .72 && c < .9) { aR = 2.5 + Math.sin(t * 9) * .0; zR = -.35 + Math.sin(t * 8) * .28; m = .5; } if (anger > .75) { aL = 1.9; aR = 1.9; m = .55; hp = .5; } }
      else if (mode === 1) { aL = aR = 2.9; zL = -.35 + Math.sin(t * 18) * .22; zR = .35 - Math.sin(t * 18) * .22; m = 1.15; y = Math.abs(Math.sin(t * 9)) * .42; hp = .35; e = .55; }
      else { aL = aR = 2.55; zL = .55; zR = -.55; m = .8; e = 1.35; y = 0; hp = -.3; hy += Math.sin(t * 40) * .06; tw += Math.sin(t * 38) * .05; }
      const k = Math.min(1, dt * 12), f = (n, x) => { cur[n] += (x - cur[n]) * k; }; f('yaw', hy); f('pitch', hp); f('aL', aL); f('aR', aR); f('zL', zL); f('zR', zR); f('m', m); f('e', e); cur.y += (y - cur.y) * Math.min(1, dt * 24); f('sq', mode === 2 ? .16 : 0); cur.tw = (cur.tw || 0) + (tw - (cur.tw || 0)) * Math.min(1, dt * 5);
      blink -= dt; if (blink < 0) blink = 1.6 + (Math.sin(t * 91) + 1) * 1.6; const bl = blink < .12 ? .12 : 1;
      const br = Math.sin(t * 2.1) * .012; bodyG.position.y = cur.y; bodyG.scale.set(1 + cur.sq * .4 - br, 1 - cur.sq + br * 1.6, 1 + cur.sq * .4 - br); bodyG.rotation.y = cur.tw; head.rotation.set(-cur.pitch, cur.yaw, Math.sin(t * .9) * .03, 'YXZ');
      arms[0].rotation.set(-cur.aL, 0, cur.zL); arms[1].rotation.set(-cur.aR, 0, cur.zR); eyes.scale.set(1, cur.e * bl, 1); mouth.scale.setScalar(.001 + cur.m);
    },
  };
}
