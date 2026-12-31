import * as T from 'three';
import { ID, TAU, HALF, lathe, convex, loop, slab } from './kit.js';
import { rot, mov, wave } from './pose.js';

// Lord of the Deep: a kraken that wears a sunken ship as its hat. Eight arms with glowing suckers, one of them still swings the anchor.
const ARMS = [ // name, points on the right side; mirrored for the left. a = the two that stand up beside the head, b = front, c = back, d = short ones on the lava
  ['a', [[1.5, 2.3, .5], [3.2, 1.5, 1.1], [4.9, 2.1, 1.2], [5.75, 3.9, 1], [5.35, 5.8, 1.1], [4.4, 6.5, 1.5], [4, 5.85, 1.9]], .74],
  ['b', [[1.2, 1.9, 1.2], [2.4, .75, 2.5], [3.9, .55, 3.2], [5.2, 1.1, 3.1], [5.85, 2.3, 2.7], [5.3, 3.15, 2.7]], .62],
  ['c', [[1.4, 2.6, -.9], [3.1, 2.9, -1.6], [4.1, 4.7, -1.8], [3.9, 6.7, -1.5], [4.7, 8.1, -1.2], [5.6, 8.2, -.8]], .6],
  ['d', [[.6, 1.7, 1.5], [1.1, .7, 2.8], [1.9, .55, 3.9], [2.6, 1.2, 4.3]], .5],
];
export const kraken = {
  h: 9.4, ry: .2, heart: 4.0, rim: '#9affea', rimK: .9, glow: '#3affd8', tilt: .1, talk: ['laugh', 'beckon', 'roar'],
  make(s, C) {
    const B = { c: '#3a9ec8', g: '#1b2f7a', r: .32, m: .05 }, U1 = { c: '#ff9ab4', g: '#2f7fc0', r: .42 }, SP = { c: '#8a5ae0', g: '#4a2fa0', r: .4 }, SU = { c: '#d8fff4', g: '#3affd8', e: 1.1, r: .35, id: ID.pulse }, S2 = { c: '#ffd0dc', g: '#ff7a9c', r: .45 }, EY = { c: '#f2ffc8', g: '#5affd0', e: 2.4, id: ID.eye }, H = { c: '#eafff8', g: '#3affd8', e: 2.6, id: ID.heart, r: .15 }, WD = { c: '#a8683c', g: '#5a3020', r: .85 }, W2 = { c: '#7c4628', g: '#40201a', r: .9 }, IR = { c: '#8a94b4', g: '#3e4666', r: .4, m: .6 }, GO = { c: '#ffd24a', g: '#e08a14', r: .32, m: .35 }, TO = { c: '#fff2dc', g: '#e0b090', r: .5 }, CO = { c: '#ff6a5a', g: '#c02a5a', r: .5 }, r = s.r;
    s.bone('hip', null, 0, 1.4, 0).bone('head', 'hip', 0, 3.2, 0).bone('bulb', 'head', 0, 5.8, -.4).bone('eyes', 'head', 0, 5.35, 1.9).bone('lidL', 'head', -1.15, 5.85, 1.7).bone('lidR', 'head', 1.15, 5.85, 1.7).bone('jaw', 'head', 0, 3.3, 1.2).bone('heart', 'head', 0, 3.75, 1.6).bone('ship', 'bulb', .1, 7.7, -.6).bone('flag', 'ship', .5, 9.2, -.7).bone('finL', 'bulb', -1.7, 6.6, -.5).bone('finR', 'bulb', 1.7, 6.6, -.5);
    // head and mantle
    s.on('hip').geo(lathe([[2.7, -.4], [2.3, .6], [1.9, 1.7], [1.75, 2.6]], 12), B, 0, 0, 0, null, [1.1, 1, 1]);
    s.blend('head', 'bulb', (x, y, z) => (y - z * .4 - 5) / 2.2).geo(lathe([[1.7, 2.3], [1.85, 3.2], [1.9, 4.2], [2.2, 5.1], [2.55, 6.1], [2.45, 7], [1.95, 7.7], [1.1, 8.2], [0, 8.4]], 14), B, 0, 0, 0, [-.16, 0, 0], [1.02, 1, .95]);
    for (let k = 0; k < 13; k++) { const a = r(-1.9, 1.9) + HALF * 0, y = r(5.9, 7.6), q = 2.42 * Math.sqrt(Math.max(.1, 1 - ((y - 6.2) / 2.3) ** 2)); s.blend('head', 'bulb', () => 1).sph(r(.16, .34), SP, Math.sin(a) * q, y, Math.cos(a) * q * .93 - (y - 5) * .16 + .1, [1, 1, .5], 7, 5, [0, a, 0]); }
    // face: huge eyes under heavy lids, a round maw with the pearl
    for (const S of [-1, 1]) { s.on('head').sph(.92, { ...B, c: '#56b8dc' }, S * 1.15, 5.3, 1.3, [1, .95, .8], 9, 7).rock(.5, CO, S * 2, 4.4, .9, [.9, .7, .8], null, 1, 4); s.on('eyes').sph(.7, EY, S * 1.17, 5.32, 1.62, [1, .92, .68], 10, 8); s.slab([[0, -.5], [.17, 0], [0, .5], [-.17, 0]], { c: '#062a3a', r: .3 }, S * 1.13, 5.32, 2.1, [0, S * .12, 0], .12, .03).sph(.09, { c: '#ffffff', e: 2.4, id: ID.eye }, S * 1.13 + .16, 5.52, 2.2, null, 5, 4); s.spot('eyes', S * 1.17, 5.34, 2.2, 1.35, C.glow, ID.eye); s.on(S < 0 ? 'lidL' : 'lidR').geo(new T.SphereGeometry(.92, 10, 5, 0, TAU, 0, HALF * .92), { ...B, c: '#2f86b4' }, S * 1.15, 5.5, 1.42, [.34, 0, S * .3], [1.08, .95, .92]); }
    s.on('head').torus(1.0, .3, U1, 0, 3.75, 1.62, [-.08, 0, 0], 7, 12, TAU, [1.06, .96, 1]).cyl(.92, .92, .3, 12, { c: '#3a0a3a', g: '#1a0420', r: .8 }, 0, 3.75, 1.42, [HALF, 0, 0]); for (let k = 0; k < 11; k++) { const a = k / 11 * TAU; if (Math.sin(a) < -.2) continue; s.cone(.13, .5, 4, TO, Math.cos(a) * .94, 3.75 + Math.sin(a) * .9, 1.8, [0, 0, a + HALF]); } s.on('jaw'); for (let k = 0; k < 5; k++) { const a = Math.PI + (k + .5) / 5 * Math.PI; s.cone(.14, .5, 4, TO, Math.cos(a) * .94, 3.75 + Math.sin(a) * .9, 1.82, [0, 0, a + HALF]); }
    s.on('heart').ico(.66, 2, H, 0, 3.75, 1.66); for (let k = 0; k < 7; k++) { const a = Math.PI * (1.12 + k * .127); s.on('jaw').limb([[Math.cos(a) * 1.05, 3.2 + Math.sin(a) * .2, 1.75], [Math.cos(a) * 1.25, 2.6 + Math.sin(a) * .15, 2.1 + (k % 2) * .15], [Math.cos(a) * 1.0, 2.05 - (k % 2) * .3, 2.2]], ['jaw', 'jaw', 'jaw'], (u) => .16 * (1 - u * .8), k % 2 ? U1 : B, { n: 5, per: 2 }); }
    // fins and coral
    for (const [n, S] of [['L', -1], ['R', 1]]) { s.on('fin' + n).slab([[0, -.7], [S * 1.1, -.75], [S * 1.9, -.1], [S * 1.5, .1], [S * 2.05, .85], [S * 1.45, .8], [S * 1.5, 1.6], [S * .7, 1.1], [0, .8]], { ...U1, c: '#ff8ab0', g: '#7a4ae0' }, S * 1.95, 6.5, -.5, [0, S * .5, 0], .14, .05); for (let k = 0; k < 3; k++) s.bar([S * 2, 6.3 + k * .3, -.35], [S * (3.4 + (k === 1 ? .25 : 0)), 6 + k * .75, -.95], .09, .06, SP, 4); }
    s.on('bulb'); [[-1.2, 7.55, .5, .5], [-1.6, 7.2, .1, .8], [1.55, 7.3, .3, -.7]].forEach(([x, y, z, a]) => { for (let k = 0; k < 3; k++) s.limb([[x, y, z], [x - a * (.3 + k * .3), y + .5 + k * .1, z + .1], [x - a * (.5 + k * .5) + .1, y + .95 - k * .1, z + .2 * k]], ['bulb', 'bulb', 'bulb'], (u) => .12 - u * .04, CO, { n: 5, per: 2 }); });
    // the ship: bow half of a galleon, mast, torn flag
    s.on('ship').at(.1, 7.75, -.65, .5, 1.05, .12, -.2); const hull = (y, w, l) => [[-w, y, -.9], [w, y, -.9], [-w * .95, y, .2], [w * .95, y, .2], [0, y + .1, l]]; s.geo(convex([...hull(1.0, 1.02, 2.1), ...hull(.3, .82, 1.5), ...hull(-.3, .3, .7)]), WD); s.geo(convex([...hull(1.22, 1.1, 2.25), ...hull(1.02, 1.06, 2.18)]), GO); s.geo(convex([...hull(.62, 1.0, 1.86), ...hull(.46, .96, 1.76)]), W2); s.box(1.6, .1, 1.3, W2, 0, 1.24, -.2, null, .02); for (const S of [-1, 1]) { s.cyl(.17, .17, .12, 8, GO, S * .92, .72, .1, [0, 0, HALF]).cyl(.1, .1, .16, 7, SU, S * .94, .72, .1, [0, 0, HALF]); s.box(.1, .5, .1, WD, S * .85, 1.45, -.6, null, .02); } s.bar([0, .9, 1.9], [0, 1.75, 3], .08, .11, W2, 5); s.bar([0, 1.1, -.2], [.12, 3, -.3], .09, .13, W2, 6).bar([-.85, 2.3, -.22], [1, 2.42, -.26], .06, .07, WD, 5); s.end();
    s.on('flag').slab([[0, 0], [1.25, .1], [.95, -.3], [1.35, -.62], [.7, -.72], [0, -.8]], { c: '#e8342c', g: '#8a1424', r: .7 }, .35, 10, -1.2, [0, .5, -.1], .05, .01).slab([[-.13, -.12], [.13, -.12], [.2, .06], [0, .2], [-.2, .06]], TO, .85, 9.66, -1.38, [0, .5, -.1], .1, .01);
    // arms
    for (const [k, pts, R] of ARMS) for (const [n, S] of N2) {
      const p = pts.map(([x, y, z]) => [S * x, y, z]), nm = s.chain(k + n, 'hip', p), up = k === 'a' ? [-S * .75, .3, .75] : k === 'c' ? [0, .1, 1] : k === 'b' ? [-S * .3, .8, .5] : [0, 1, .15];
      s.limb(p, nm, (u) => R * (1 - u * .84) * (1 + .1 * Math.sin(u * 40)), { ...U1, g: '#2a6cb4', c: '#ff94b4' }, { n: 8, per: 4, up, jit: .03, flat: [1.08, .92], tint: (u, c) => (c > .55 ? 1 : c > .1 ? .3 : .12 * (1 - u)), deco: (u, q, U0, sd, tn, rr, i) => { if (u < .12 || u > .96 || i % 2) return; for (const e of [-1, 1]) { const w = q.clone().addScaledVector(U0, rr * .84).addScaledVector(sd, e * rr * .42); s.stick(new T.CylinderGeometry(rr * .24, rr * .32, rr * .3, 6), i % 4 ? SU : S2, w, U0); } } });
    }
    // the anchor
    s.on('aR6').at(4, 5.4, 1.95, .3, 1.1, 0, .12); s.torus(.24, .07, IR, 0, .2, 0, null, 5, 10); s.cyl(.1, .1, 1.7, 7, IR, 0, -.85, 0).box(1, .15, .15, WD, 0, -.32, 0, null, .04); s.torus(.72, .12, IR, 0, -1.1, 0, [0, 0, Math.PI + .35], 5, 12, Math.PI - .7); for (const S of [-1, 1]) s.cone(.2, .5, 4, IR, S * .7, -1.2, 0, [0, 0, S * -.5]); s.end();
    s.spot('heart', 0, 3.75, 2.3, 2.3, C.glow, ID.heart).spot('aL6', -4, 5.8, 2, 1.7, C.glow, ID.hand).spot('aR6', 4, 5.8, 2, 1.7, C.glow, ID.hand);
    s.pt('heart', 'heart', 0, 3.75, 2.2).pt('mouth', 'head', 0, 3.6, 2.2).pt('handL', 'aL6', -4, 5.8, 1.9).pt('handR', 'aR6', 4, 5.2, 2);
  },
  pose(b, a) {
    const t = a.t; mov(b.hip, Math.sin(t * .5) * .16, a.br * .1 - a.duck * .6); rot(b.hip, a.lean * .1, a.twist * .16, Math.sin(t * .5) * .03); rot(b.head, a.lean * .24 + a.nod * .16 - .02, a.lx * .35 + a.twist * .25, Math.sin(t * .7) * .04 + a.roll * .1); const sq = 1 + a.br * .025 + a.charge * .06; b.bulb.scale.set(sq, 1 + a.br * .015 - a.charge * .04, sq); rot(b.bulb, a.nod * .25 - a.lean * .12, 0, Math.sin(t * .9) * .05);
    b.eyes.scale.set(1, .4 + .6 * a.blink, 1); b.eyes.position.x += a.lx * .16; const cl = (1 - a.blink) * .9 + a.rage * .22 + a.charge * .12 - a.hurt * .5; rot(b.lidL, .1 + cl * .8, 0, -.1 - a.rage * .22); rot(b.lidR, .1 + cl * .8, 0, .1 + a.rage * .22); rot(b.jaw, a.mouth * .5); b.jaw.position.y -= a.mouth * .22; const h = 1 + a.heart * .1; b.heart.scale.set(h, h, h); b.heart.position.y += Math.sin(t * 2) * .03; rot(b.ship, Math.sin(t * 1.1) * .06, 0, Math.sin(t * .8) * .07 + a.roll * .15); rot(b.flag, 0, Math.sin(t * 3) * .2, Math.sin(t * 2.6) * .08);
    for (let q = 0; q < 2; q++) { const S = q ? 1 : -1, n = q ? b.R : b.L;
      const u = S < 0 ? a.uL : a.uR, f = S < 0 ? a.fL : a.fR, o = S < 0 ? a.oL : a.oR; rot(n.fin, 0, S * (Math.sin(t * 2) * .16 - a.charge * .2), S * a.charge * .2); const sp = 1.5 + a.rage * .5;
      for (let i = 0; i < 7; i++) { const w = Math.sin(t * sp - i * .75 + S); rot(n.a[i], f * (i === 1 ? .5 : i === 2 ? .62 : i > 2 ? .28 : .1) - u * .04, S * f * (i < 3 ? -.12 : 0), S * (w * (.03 + i * .022) + u * W0[i] + o * W1[i] - f * W2[i])); }
      for (let i = 0; i < 6; i++) { const w = Math.sin(t * sp * .8 - i * .8 + 2 + S); if (i < 6) rot(n.b[i], -u * (i < 2 ? .22 : .08) - w * .03, S * (w * .07 + a.duck * .05 * i), S * (w * (.03 + i * .03) + u * (i < 3 ? .16 : -.12) + a.charge * (i > 2 ? .15 : 0))); }
      for (let i = 0; i < 6; i++) { const w = Math.sin(t * sp * .9 - i * .7 + 4 * S); rot(n.c[i], a.charge * .06 * i + f * .1, 0, S * (w * (.025 + i * .035) + o * .1 * (i < 3 ? 1 : -1.4) - a.charge * (i > 3 ? .2 : 0))); }
      for (let i = 0; i < 4; i++) { const w = Math.sin(t * sp * 1.1 - i * .9 + S * 1.7); rot(n.d[i], -.05 * a.charge * i + w * .06, S * w * .16, 0); }
    }
  },
  live(emit, c, a, K, at, rnd, on) { if (on && Math.random() < a.dt * 7) { const S = Math.random() < .5 ? -1 : 1; emit(-2.2 + S * rnd(.6, 5.4), rnd(.3, 1), -7.8 + rnd(0, 3), rnd(-.2, .2), rnd(1.2, 2.4), 0, rnd(1, 1.8), .1, .2, AQUA, 4, .9); } },
};
const N2 = [['L', -1], ['R', 1]], AQUA = new T.Color('#6affe8');
const W0 = [.12, .22, .1, -.12, -.25, -.1, 0], W1 = [.05, -.12, -.2, -.16, .1, .3, .3], W2 = [0, -.05, .1, .2, .1, -.1, -.2];
