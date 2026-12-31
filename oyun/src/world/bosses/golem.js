import { ID, TAU, slab } from './kit.js';
import { rot, mov, arm } from './pose.js';

// Core Golem: a gorilla of chiselled basalt. Its joints are molten, the heart sits in a cage of stone, loose rocks circle over its back.
export const golem = {
  k: 1.08, h: 8.6, ry: .22, heart: 4.35, rim: '#9fc0ff', rimK: 1.5, talk: ['pound', 'roar', 'laugh'],
  make(s, C) {
    const R = { c: '#8c5c50', g: '#33182a', r: .82, v: .75 }, K = { c: '#4e2e3c', g: '#1c0c18', r: .75, v: 1 }, D = { c: '#3a2434', g: '#150912', r: .6, v: .8 }, M = { c: '#ffb43a', g: '#ff6a1a', e: 1.5, r: .5, id: ID.pulse }, H = { c: '#ffd98a', g: '#ff9a2a', e: 3, id: ID.heart, r: .3 }, T = { c: '#ffe6bc', g: '#c89a6a', r: .6 }, q = s.r;
    s.bone('hip', null, 0, 1, 0).bone('chest', 'hip', 0, 2.5, 0).bone('head', 'chest', 0, 5.7, 1.2).bone('jaw', 'head', 0, 5.75, 1.5).bone('eyes', 'head', 0, 6.42, 2.4).bone('browL', 'head', -.5, 6.85, 2.45).bone('browR', 'head', .5, 6.85, 2.45).bone('heart', 'chest', 0, 3.95, 1.75);
    for (const [n, S] of [['L', -1], ['R', 1]]) s.bone('arm' + n, 'chest', S * 2.75, 5.5, .1).bone('fore' + n, 'arm' + n, S * 3.75, 3.7, .55).bone('fist' + n, 'fore' + n, S * 4.05, 1.55, 1.35);
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; s.bone('fly' + i, 'chest', Math.cos(a) * 2.7, 7.6 + (i % 2) * .5, -1.2 + Math.sin(a) * 1); }
    s.on('hip').rock(2, K, 0, .9, 0, [1.25, .8, .95]).rock(1.2, R, -1.7, .7, .7, [1, .9, 1]).rock(1.2, R, 1.7, .7, .7, [1, .9, 1]).ico(1.3, 1, M, 0, 2, .1, [1.35, .6, 1]);
    // chest: two slabs that leave a glowing split in the middle
    s.on('chest'); for (const S of [-1, 1]) { s.rock(1.95, R, S * 1.35, 4.5, -.05, [1.02, 1.12, .95], [0, S * .25, S * -.12], 3, 12); s.rock(1.1, K, S * 1, 2.95, .65, [1.1, .72, .9]); s.rock(1.15, R, S * 2.35, 6, -.35, [1, .75, .95], [0, 0, S * -.3]); }
    s.rock(1.7, D, 0, 4.2, -.4, [1.3, 1.4, .95]); s.rock(1.5, K, 0, 6.1, -.75, [1.3, .85, .85]);
    for (let k = 0; k < 7; k++) { const x = (k - 3) * .72, h = [1.1, 1.7, 2.3, 2.7, 2.2, 1.8, 1.05][k]; s.gem(.36 + .06 * (k % 2), h, D, x, 6.2 - Math.abs(k - 3) * .16, -1.1, [-.28, k, -x * .22], 5); s.gem(.17, h * .3, { ...M, e: 2.4 }, x * 1.02 + x * .2 * h * .64, 6.2 - Math.abs(k - 3) * .16 + h * .78, -1.1 - h * .2, [-.28, k, -x * .22], 5); }
    // heart in its cage
    s.on('heart').ico(.84, 1, H, 0, 3.95, 1.78, [1, 1.08, .75]); s.on('chest').torus(1.02, .2, D, 0, 3.95, 1.86, null, 5, 9); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + .52; s.slab([[-.17, 0], [.17, 0], [.05, .72], [-.05, .72]], K, Math.cos(a) * 1.18, 3.95 + Math.sin(a) * 1.18, 2.08, [.0, 0, a + Math.PI / 2], .24, .05); }
    // arms: small molten joints between huge stones
    for (const [n, S] of [['L', -1], ['R', 1]]) {
      s.on('arm' + n).ico(.72, 1, M, S * 2.75, 5.45, .1).rock(1.38, R, S * 3.15, 5.65, 0, [1.05, .95, 1.05], [0, S, 0], 2, 11).rock(.86, K, S * 3.55, 4.5, .3, [.95, 1.05, .95]); s.gem(.34, 1.25, D, S * 3.45, 6.35, -.15, [-.1, 0, S * -.5], 5).gem(.26, .85, D, S * 4.1, 5.95, -.1, [0, 0, S * -.95], 5).gem(.28, 1, D, S * 2.85, 6.55, -.4, [-.35, 0, S * -.12], 5);
      s.on('fore' + n).ico(.6, 1, M, S * 3.75, 3.7, .55).rock(1.22, R, S * 3.98, 2.75, .9, [.98, 1.15, 1], [.3, 0, 0], 2, 11).rock(.5, K, S * 4.75, 3.3, .7, [.8, 1.3, .9], [.2, 0, S * -.3], 1); s.torus(1, .15, { ...M, e: 1.1 }, S * 4.02, 2.35, 1.05, [1.75, 0, 0], 4, 10);
      s.on('fist' + n).rock(1.24, K, S * 4.08, 1.05, 1.5, [1.08, .86, 1], [0, 0, 0], 2, 11); for (let k = 0; k < 4; k++) s.rock(.4, R, S * 4.08 + (k - 1.5) * .56, .92 - Math.abs(k - 1.5) * .06, 2.48, [.8, 1.1, .85], null, 1, 6); s.rock(.42, R, S * 4.08 - S * 1.2, .95, 1.75, [.8, .9, 1.3], [0, S * .4, 0], 1, 6); for (let k = 0; k < 3; k++) s.box(.09, .5, .12, { ...M, e: 2.2 }, S * 4.08 + (k - 1) * .56, 1.42, 2.34, [-.5, 0, 0], .02);
    }
    // head: low and wide, heavy brow, stone teeth
    s.on('head').rock(1.18, R, 0, 6.35, 1.35, [1.22, .82, .95], [.1, 0, 0], 3, 10).rock(.7, K, 0, 7.05, 1.05, [1.35, .55, 1]).box(2.05, .86, .5, D, 0, 6.35, 2.02, [.1, 0, 0], .16); for (const S of [-1, 1]) s.rock(.5, R, S * 1.08, 5.98, 1.85, [.8, 1, .9], null, 1, 6);
    s.rock(.3, R, 0, 6.2, 2.5, [.9, 1, .8], null, 1, 6); s.box(1.66, .3, .3, { c: '#ff8a2a', g: '#c22a08', e: 1.7, id: ID.mouth }, 0, 5.78, 2.1, null, .05); for (let k = 0; k < 4; k++) s.box(.27, .26, .24, T, (k - 1.5) * .42, 5.83, 2.3, [0, 0, (k % 2 - .5) * .1], .05);
    s.on('eyes'); for (const S of [-1, 1]) { s.geo(slabEye(S), { c: '#ffe48a', g: '#ff9a1a', e: 3.4, id: ID.eye }, S * .54, 6.42, 2.34); s.spot('eyes', S * .54, 6.42, 2.5, .95, '#ffb84a', ID.eye); }
    for (const [n, S] of [['L', -1], ['R', 1]]) s.on('brow' + n).rock(.55, K, S * .56, 6.83, 2.36, [1.25, .5, .7], [.1, 0, S * .22], 1, 7);
    s.on('jaw').rock(.85, K, 0, 5.35, 1.75, [1.42, .52, .95], [0, 0, 0], 2, 9); for (let k = 0; k < 3; k++) s.cone(.17, .42, 4, T, (k - 1) * .58, 5.5, 2.35, [.12, .8, (k - 1) * -.12]); for (const S of [-1, 1]) s.cone(.22, .8, 5, T, S * 1.02, 5.45, 2.05, [.15, 0, S * -.18]);
    for (let i = 0; i < 5; i++) { const b = s.bones[s.idx['fly' + i]]; s.on('fly' + i).rock(.42 + (i % 3) * .1, i % 2 ? R : K, b.x, b.y, b.z, [1, .8, .9], null, 1, 7); s.gem(.1, .4, { ...M, e: 2.4 }, b.x, b.y - .1, b.z + .42, [1.2, 0, 0], 4); }
    s.spot('heart', 0, 3.95, 2.3, 2.7, C.glow, ID.heart).spot('jaw', 0, 5.75, 2.4, .9, '#ff7a1e', ID.mouth).spot('fistL', -4.08, 1.2, 2.4, 1.6, C.glow, ID.hand).spot('fistR', 4.08, 1.2, 2.4, 1.6, C.glow, ID.hand);
    s.pt('heart', 'heart', 0, 3.95, 2.1).pt('mouth', 'head', 0, 5.8, 2.6).pt('handL', 'fistL', -4.08, .8, 2).pt('handR', 'fistR', 4.08, .8, 2);
  },
  pose(b, a) {
    const t = a.t; mov(b.hip, Math.sin(t * .55) * .22, -a.duck * .85 + a.br * .05); rot(b.hip, a.lean * .12, a.twist * .22, 0); rot(b.chest, a.lean * .34 + a.br * .02 + a.rage * .06, a.twist * .36, Math.sin(t * .55) * .035); b.chest.scale.set(1 + a.br * .012, 1 + a.br * .016, 1 + a.br * .03);
    arm(b.armL, b.foreL, -1, a.uL, a.fL, a.oL, a.br * .03 + a.fL * .1); arm(b.armR, b.foreR, 1, a.uR, a.fR, a.oR, a.br * .03 + a.fR * .1); b.armL.position.y += a.br * .07 + a.duck * .4; b.armR.position.y += a.br * .07 + a.duck * .4; rot(b.fistL, a.uL * -.3 - a.fL * .2); rot(b.fistR, a.uR * -.3 - a.fR * .2);
    rot(b.head, a.nod * .55 - a.lean * .22 - a.ly - .08, a.lx * .75 - a.twist * .3, Math.sin(t * .8) * .05 + a.roll * .15); mov(b.head, 0, a.br * .05, a.mouth * .1); b.head.scale.setScalar(1.12); rot(b.jaw, a.mouth * .5); b.jaw.position.y -= a.mouth * .22;
    b.eyes.scale.set(1 + a.charge * .08, a.blink * (1 + a.charge * .2 - a.rage * .12), 1); b.eyes.position.x += a.lx * .1; const an = -.1 - a.rage * .22 - a.charge * .15 + a.hurt * .3; rot(b.browL, 0, 0, an); rot(b.browR, 0, 0, -an); b.browL.position.y -= a.rage * .08 - a.hurt * .12; b.browR.position.y -= a.rage * .08 - a.hurt * .12;
    const h = 1 + a.heart * .1 + a.charge * .06; b.heart.scale.set(h, h, h); b.heart.rotation.y = t * .5; const sp = t * (.5 + a.rage * .0) + a.spin * 6.28;
    for (let i = 0; i < 5; i++) { const o = b.fly[i], g = i / 5 * TAU + sp, r = 2.9 + a.charge * .7; o.position.set(Math.cos(g) * r, 5.3 + (i % 2) * .4 + Math.sin(t * 1.6 + i * 2) * .22 + a.uL * .6, -1 + Math.sin(g) * 1.1); rot(o, t * .7 + i, t * .9 + i * 2, 0); }
  },
};
// slanted eye: the inner corner is low, so it looks angry
function slabEye(S) { return slab([[S * -.36, -.1], [S * -.2, -.24], [S * .22, -.2], [S * .4, .1], [S * .2, .2], [S * -.3, .06]], .12, .03); }
