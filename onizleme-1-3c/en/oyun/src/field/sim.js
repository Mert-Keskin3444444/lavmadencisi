// Pure CPU sand heightfield (no three.js), usable headless.
// s = sand depth per cell. Surface y = s - SINK * exp(-s / SINK), so an empty cell lies below the lava.
import { POS } from '../config.js';

export const N = POS.field.n;
const TILE = 8, TN = Math.ceil(N / TILE), NT = TN * TN; // texT: 1 = only motion changed, 2 = surface changed
export const CELL = POS.field.size / N;
export const OX = POS.field.cx - POS.field.size / 2, OZ = POS.field.cz - POS.field.size / 2;
export const SINK = 0.15;
export const RX = 6.1, RZ = 5.1;
const LEN = N * N, STEP = 1 / 60, KEEP = 3;
const surf = s => s - SINK * Math.exp(-s / SINK);
const now = () => performance.now();
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export function makeRng(seed) {
  let a = (seed * 2654435761) >>> 0 || 1;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function makeNoise(rng) {
  const g = new Float32Array(4096); for (let i = 0; i < 4096; i++) g[i] = rng();
  const at = (x, y) => g[(x & 63) | ((y & 63) << 6)];
  const v = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, w = y - j; u = u * u * (3 - 2 * u); w = w * w * (3 - 2 * w); return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - w) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * w; };
  return (x, y) => v(x, y) * .55 + v(x * 2.1 + 7, y * 2.1) * .3 + v(x * 4.3, y * 4.3 + 11) * .15 - .5;
}

export function createSim(seed = 1) {
  const s = new Float64Array(LEN);
  const disp = new Float32Array(LEN), vel = new Float32Array(LEN), phi = new Float32Array(LEN), mot = new Float32Array(LEN);
  const dx = new Float32Array(LEN), dz = new Float32Array(LEN), fx = new Float32Array(LEN), fz = new Float32Array(LEN);
  const lim = new Float32Array(LEN), slide = new Uint8Array(LEN);
  const simT = new Uint8Array(NT), visT = new Uint8Array(NT), texT = new Uint8Array(NT);
  let total = 1, rem = 0, acc = 0, flip = 0, all = false, limMin = 9;
  const rng = makeRng(seed + 77);
  { const n = makeNoise(makeRng(seed + 5)); for (let i = 0; i < LEN; i++) { lim[i] = 1 + .55 * n((i % N) * .19, ((i / N) | 0) * .19); limMin = Math.min(limMin, lim[i]); } }

  const tileOf = i => ((i % N) / TILE | 0) + (((i / N) | 0) / TILE | 0) * TN;
  function wake(i, sim) {
    const t = tileOf(i), tx = t % TN, tz = (t / TN) | 0;
    visT[t] = KEEP;
    if (sim) for (let b = tz > 0 ? tz - 1 : 0; b <= tz + 1 && b < TN; b++) for (let a = tx > 0 ? tx - 1 : 0; a <= tx + 1 && a < TN; a++) if (simT[a + b * TN] < 8) simT[a + b * TN] = 8;
  }

  // one relaxation pass over a tile; each unordered neighbour pair is owned by one cell
  let START = 1.4, STOP = 1.02; const REST = .0035, D1 = CELL, D2 = CELL * Math.SQRT2;
  function pair(a, b, dist, ux, uz, k) {
    const d = s[a] - s[b], sl = slide[a] | slide[b];
    const L = (sl ? STOP : START) * dist * (lim[a] + lim[b]) * .5;
    let e = d > 0 ? d - L : d + L;
    if (d > 0 ? e <= REST : e >= -REST) return false;
    e *= k;
    if (e > 0) { if (e > s[a]) e = s[a]; } else if (-e > s[b]) e = -s[b];
    s[a] -= e; s[b] += e; if (s[b] < 0) s[b] = 0; if (s[a] < 0) s[a] = 0;
    fx[a] += e * ux; fz[a] += e * uz; fx[b] += e * ux; fz[b] += e * uz;
    slide[a] = slide[b] = 16;
    return true;
  }
  function relaxTile(t, k) {
    const x0 = (t % TN) * TILE, z0 = ((t / TN) | 0) * TILE, x1 = Math.min(x0 + TILE, N) - 1, z1 = Math.min(z0 + TILE, N) - 1;
    const m1 = STOP * D1 * limMin, m2 = STOP * D2 * limMin; let moved = false;
    for (let q = z0; q <= z1; q++) {
      const z = flip & 1 ? z1 - (q - z0) : q;
      for (let p = x0; p <= x1; p++) {
        const x = flip & 2 ? x1 - (p - x0) : p, i = x + z * N;
        if (slide[i]) slide[i]--;
        const e = x < N - 1, d = z < N - 1;
        // cheap reject first: most pairs are nowhere near sliding
        const h = s[i]; let q1;
        if (e && ((q1 = h - s[i + 1]) > m1 || q1 < -m1) && pair(i, i + 1, D1, 1, 0, k)) moved = true;
        if (!d) continue;
        if (((q1 = h - s[i + N]) > m1 || q1 < -m1) && pair(i, i + N, D1, 0, 1, k)) moved = true;
        if (e && ((q1 = h - s[i + N + 1]) > m2 || q1 < -m2) && pair(i, i + N + 1, D2, .7071, .7071, k * .7)) moved = true;
        if (x > 0 && ((q1 = h - s[i + N - 1]) > m2 || q1 < -m2) && pair(i, i + N - 1, D2, -.7071, .7071, k * .7)) moved = true;
      }
    }
    return moved;
  }
  function step(k, deadline) {
    flip++;
    for (let q = 0; q < NT; q++) {
      const t = flip & 1 ? NT - 1 - q : q;
      if (!simT[t]) continue;
      if (relaxTile(t, k)) wake((t % TN) * TILE + ((t / TN) | 0) * TILE * N, true); else simT[t]--;
      if (deadline && (q & 15) === 15 && now() > deadline) return false;
    }
    return true;
  }
  function settle(n) { for (let i = 0; i < n; i++) { step(.3, 0); let any = 0; for (let t = 0; t < NT; t++) any |= simT[t]; if (!any) break; } }

  // Everything removed goes through here, so the returned amounts add up to the drop of `rem` exactly.
  function commit(vol) {
    if (!(vol > 0)) return 0;
    const before = rem; let r = rem - vol / total;
    if (r < 1e-9) { r = 0; for (let i = 0; i < LEN; i++) if (s[i] > 0) { s[i] = 0; wake(i, true); } }
    rem = r; return before - rem;
  }
  const lx = x => (x - OX) / CELL - .5, lz = z => (z - OZ) / CELL - .5;
  const box = { a: 0, b: 0, c: 0, d: 0 };
  function setBox(x, z, r) { const u = lx(x), v = lz(z), q = r / CELL; box.a = Math.max(0, Math.ceil(u - q)); box.b = Math.min(N - 1, Math.floor(u + q)); box.c = Math.max(0, Math.ceil(v - q)); box.d = Math.min(N - 1, Math.floor(v + q)); }

  const cut = new Float64Array(LEN);
  function applyCut(sum, maxVol, fresh, kick = 0) {
    if (sum <= 0) return 0;
    const f = sum > maxVol ? maxVol / sum : 1; let got = 0;
    for (let j = box.c; j <= box.d; j++) for (let i = box.a; i <= box.b; i++) {
      const k = i + j * N; let c = cut[k]; if (!(c > 0)) continue; cut[k] = 0;
      c = f === 1 ? c : c * f; if (c > s[k]) c = s[k]; s[k] -= c; got += c;
      phi[k] += c * fresh; if (kick > vel[k]) vel[k] = kick; if (mot[k] < 1) mot[k] = Math.min(1, mot[k] + c * 8); wake(k, true);
    }
    return got;
  }
  const maxVolOf = m => m === undefined ? Infinity : m > 0 ? Math.min(m, rem) * total : 0;
  const thin = () => rem < .03 ? 1 - rem / .03 : 0;
  // last crumbs: once almost nothing is left, any scoop vacuums the rest
  function sweep(vol) {
    let got = 0;
    for (let k = 0; k < LEN && got < vol; k++) if (s[k] > 0) { const c = Math.min(s[k], vol - got); s[k] -= c; got += c; mot[k] = 1; wake(k, true); }
    return got;
  }

  function dig(x, z, y, radius, maxAmount) {
    const max = maxVolOf(maxAmount); if (!(max > 0) || rem <= 0) return 0;
    const t = thin(), R = radius * (1 + 1.3 * t), RT = R * 1.18; let sum = 0;
    setBox(x, z, RT);
    for (let j = box.c; j <= box.d; j++) for (let i = box.a; i <= box.b; i++) {
      const k = i + j * N, h = s[k]; if (h <= 0) { cut[k] = 0; continue; }
      const ex = OX + (i + .5) * CELL - x, ez = OZ + (j + .5) * CELL - z, q = (ex * ex + ez * ez) / (R * R);
      let c = 0;
      if (q < 1) { const b = y + R * .95 * (1 - Math.sqrt(1 - q)); c = h - (b <= .14 ? 0 : b); }
      if (h < .1 + .5 * t && q < 1.39) c = h;
      cut[k] = c > 0 ? c : 0; sum += cut[k];
    }
    let got = applyCut(sum, max, 2.4);
    if (rem < .0025 && got < max) got += sweep(max - got);
    return commit(got);
  }

  function suck(x, z, radius, maxAmount) {
    const max = maxVolOf(maxAmount); if (!(max > 0) || rem <= 0) return 0;
    const R = radius * (1 + 1.3 * thin()); let sum = 0; setBox(x, z, R);
    for (let j = box.c; j <= box.d; j++) for (let i = box.a; i <= box.b; i++) {
      const k = i + j * N, ex = OX + (i + .5) * CELL - x, ez = OZ + (j + .5) * CELL - z, q = (ex * ex + ez * ez) / (R * R);
      const c = q < 1 && s[k] > 0 ? Math.min(s[k], .3) * Math.min(1, (1 - q) * 2.5) : 0; cut[k] = c; sum += c;
    }
    let got = applyCut(sum, max, 1.2);
    if (rem < .0025 && got < max) got += sweep(max - got);
    return commit(got);
  }

  function blast(x, z, radius, maxAmount) {
    const max = maxVolOf(maxAmount); if (!(max > 0) || rem <= 0) return 0;
    const R = radius, y = heightAt(x, z) - R * .62; let sum = 0; setBox(x, z, R);
    for (let j = box.c; j <= box.d; j++) for (let i = box.a; i <= box.b; i++) {
      const k = i + j * N, ex = OX + (i + .5) * CELL - x, ez = OZ + (j + .5) * CELL - z, q = (ex * ex + ez * ez) / (R * R);
      let c = 0; if (q < 1) { const b = y + R * .62 * q; c = s[k] - (b < .14 ? 0 : b); }
      cut[k] = c > 0 ? c : 0; sum += cut[k];
    }
    // part of the thrown sand lands as a raised rim
    const rimShare = .16, want = Math.min(sum * (1 - rimShare), max);
    let got = applyCut(sum, want / (1 - rimShare), 4, 8), rim = got * rimShare, w = 0;
    setBox(x, z, R * 1.45);
    for (let pass = 0; pass < 2; pass++) for (let j = box.c; j <= box.d; j++) for (let i = box.a; i <= box.b; i++) {
      const k = i + j * N, ex = OX + (i + .5) * CELL - x, ez = OZ + (j + .5) * CELL - z, q = Math.sqrt(ex * ex + ez * ez) / R;
      if (q < .9 || q > 1.45 || s[k] < .3) continue;
      const g = Math.sin((q - .9) / .55 * Math.PI) * (.6 + .8 * lim[k]);
      if (!pass) w += g; else { const c = rim * g / w; s[k] += c; phi[k] += .6; mot[k] = 1; wake(k, true); }
      }
    if (w > 0) got -= rim;
    return commit(got);
  }

  // robots: nibble the nearest edge
  function takeAnywhere(amount, nearX, nearZ) {
    let want = maxVolOf(amount), sum = 0; if (!(want > 0) || rem <= 0) return 0;
    if (rem < .0025) return commit(sweep(want));
    for (let guard = 0; guard < 24 && want - sum > 1e-12; guard++) {
      let best = -1, bd = 1e9;
      for (let j = guard & 1; j < N; j += 2) for (let i = 0; i < N; i++) {
        const k = i + j * N; if (s[k] < .02) continue;
        const ex = OX + (i + .5) * CELL - nearX, ez = OZ + (j + .5) * CELL - nearZ, d = ex * ex + ez * ez + s[k] * .8;
        if (d < bd) { bd = d; best = k; }
      }
      if (best < 0) { sum += sweep(want - sum); break; }
      const x = OX + (best % N + .5) * CELL, z = OZ + ((best / N | 0) + .5) * CELL, R = .55 + guard * .12; let c0 = 0; setBox(x, z, R);
      for (let j = box.c; j <= box.d; j++) for (let i = box.a; i <= box.b; i++) {
        const k = i + j * N, ex = OX + (i + .5) * CELL - x, ez = OZ + (j + .5) * CELL - z, q = (ex * ex + ez * ez) / (R * R);
        const c = q < 1 ? Math.min(s[k], .5 * (1 - q) + .06) : 0; cut[k] = c; c0 += c;
      }
      sum += applyCut(c0, want - sum, 1.5);
    }
    return commit(sum);
  }

  function depthAt(x, z) {
    const u = lx(x), v = lz(z); if (u < 0 || v < 0 || u > N - 1 || v > N - 1) return 0;
    const i = Math.min(N - 2, u | 0), j = Math.min(N - 2, v | 0), a = u - i, b = v - j, k = i + j * N;
    return (s[k] * (1 - a) + s[k + 1] * a) * (1 - b) + (s[k + N] * (1 - a) + s[k + N + 1] * a) * b;
  }
  function heightAt(x, z) { return surf(depthAt(x, z)); }
  const pt = k => ({ x: OX + (k % N + .5) * CELL, z: OZ + ((k / N | 0) + .5) * CELL, y: surf(s[k]) });
  function topPoint() { let b = 0; for (let k = 1; k < LEN; k++) if (s[k] > s[b]) b = k; return rem > 0 ? pt(b) : { x: POS.field.cx, z: POS.field.cz, y: -SINK }; }
  function randomPoint(minHeight = .2) {
    let n = 0, b = -1; const need = Math.max(.02, minHeight), o = (Math.random() * 3) | 0;
    for (let k = o; k < LEN; k += 3) if (s[k] >= need && Math.random() * ++n < 1) b = k;
    return b < 0 ? topPoint() : pt(b);
  }
  function edgePoint(angle) {
    const c = Math.cos(angle), e = Math.sin(angle);
    for (let r = 9; r > 0; r -= .1) { const x = POS.field.cx + c * r, z = POS.field.cz + e * r; if (depthAt(x, z) > .16) return { x, z, y: heightAt(x, z) }; }
    return topPoint();
  }

  // Fresh hills are finished ahead of time in small slices (prebuild), so entering a layer only copies one.
  const hills = new Map(), bell = (v, w) => Math.exp(-v * v / (w * w));
  function shape(kind, d, u, v, turn) {
    const a = Math.atan2(v, u), c = Math.cos(turn * .5), q = Math.sin(turn * .5), along = u * c + v * q, across = v * c - u * q;
    if (kind === 10) return .5 + 3.3 * bell(d - .58, .24);
    if (kind === 11) return .35 + 3.4 * bell(across, .27) * (1 - .35 * along * along);
    if (kind === 12) return .4 + 3.5 * bell(Math.hypot(along - .45, across), .33) + 2.9 * bell(Math.hypot(along + .45, across), .3);
    if (kind === 13) { const n = (1 - d) * 4.2; return .3 + .95 * (Math.floor(n) + Math.min(1, (n % 1) * 5)) * .95; }
    if (kind === 14) { let h = .25; for (let k = 0; k < 5; k++) { const b = turn + k * 1.257; h += 3.1 * bell(Math.hypot(u - Math.cos(b) * .56, v - Math.sin(b) * .56), .25); } return h + 1.6 * bell(d, .22); }
    return .4 + 2.9 * (.5 + .5 * Math.sin(a * 2 + d * 9 + turn)) * (1 - d * .55);
  }
  let mold = null, moldR = null, moldLayer = -1, moldLeft = 0;
  function raise(layer) {
    const R = makeRng(seed * 31 + layer * 101 + 7), n = makeNoise(R), n2 = makeNoise(R), bumps = [];
    const cx = POS.field.cx, cz = POS.field.cz, turn = R() * 6.28;
    for (let i = 0; i < 4; i++) { const a = turn + i * 1.7 + R() * .7, q = .42 + R() * .2; bumps.push(cx + Math.cos(a) * q * RX, cz + Math.sin(a) * q * RZ, .55 + R() * .75, .9 + R() * .7); }
    s.fill(0); simT.fill(0); slide.fill(0); phi.fill(0); vel.fill(0); mot.fill(0); fx.fill(0); fz.fill(0); acc = 0; flip = 0;
    let top = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = i + j * N, x = OX + (i + .5) * CELL, z = OZ + (j + .5) * CELL;
      const wob = 1 + n2(x * .45 + 20, z * .45) * .22, d = Math.hypot((x - cx) / RX, (z - cz) / RZ) / wob;
      if (d >= 1) continue;
      let h = 3.45 * Math.pow(1 - d, .8) + .1;
      const e = Math.min(1, (1 - d) * 3.2);
      if (layer >= 10) h = shape(layer, d, (x - cx) / RX, (z - cz) / RZ, turn) * e + .1; // shapes of their own: crater, ridge, twin peaks, terraces, islands, spiral
      else for (let b = 0; b < bumps.length; b += 4) { const q = ((x - bumps[b]) ** 2 + (z - bumps[b + 1]) ** 2) / (bumps[b + 3] ** 2); h += bumps[b + 2] * Math.exp(-q) * e; }
      h += n(x * .75, z * .75) * 1.0 * e; s[k] = Math.max(0, h); if (s[k] > top) top = s[k];
    }
    for (let k = 0; k < LEN; k++) s[k] *= Math.min(1, 3.8 / top);
    START = .98; STOP = .8; simT.fill(8); slide.fill(255); return R;
  }
  function crumbs(R) {
    START = 1.4; STOP = 1.02; const cx = POS.field.cx, cz = POS.field.cz;
    // loose crumbs floating around the hill
    for (let i = 0; i < 240; i++) { const a = R() * 6.283, q = 1.0 + R() * R() * .42, x = lx(cx + Math.cos(a) * RX * q) + .5 | 0, z = lz(cz + Math.sin(a) * RZ * q) + .5 | 0; if (x > 0 && z > 0 && x < N - 1 && z < N - 1 && s[x + z * N] < .03) s[x + z * N] = .03 + R() * .07; }
    total = 0; for (let k = 0; k < LEN; k++) total += s[k];
  }
  // true while there is still work left; budget in ms
  function prebuild(layers, budgetMs) {
    if (moldLayer < 0) { for (let i = 0; i < layers && moldLayer < 0; i++) if (!hills.has(i)) moldLayer = i; if (moldLayer < 0) { mold = null; return false; } mold ||= createSim(seed); mold.hills.clear(); moldR = mold.raise(moldLayer); moldLeft = 130; return true; }
    const end = now() + budgetMs;
    while (moldLeft > 0 && now() < end) { mold.settle(1); moldLeft = mold.active() ? moldLeft - 1 : 0; }
    if (moldLeft <= 0) { mold.crumbs(moldR); hills.set(moldLayer, { s: mold.s.slice(), total: mold.total }); moldLayer = -1; }
    return true;
  }
  function rebuild(layer, remaining) {
    const h = hills.get(layer), R = h ? makeRng(seed + layer * 7 + 3) : raise(layer);
    if (h) { s.set(h.s); total = h.total; slide.fill(0); simT.fill(0); fx.fill(0); fz.fill(0); acc = 0; flip = 0; } else { settle(130); crumbs(R); }
    rem = 1;
    const want = clamp(+remaining || 0, 0, 1);
    if (want <= 0) { s.fill(0); rem = 0; }
    else if (want < 1) {
      for (let g = 0; g < 400 && rem > want + 1e-12; g++) {
        const p = topPoint(), a = R() * 6.283, q = R() * (rem > .5 ? 2.6 : 1.2), x = p.x + Math.cos(a) * q, z = p.z + Math.sin(a) * q;
        if (!dig(x, z, heightAt(x, z) - .9, 1.75, Math.min(.03, rem - want))) dig(p.x, p.z, p.y - 1, 1.75, Math.min(.03, rem - want));
        if (g % 2) settle(10);
      }
      settle(150); rem = want;
    }
    for (let k = 0; k < LEN; k++) {
      disp[k] = s[k]; vel[k] = 0; mot[k] = 0; phi[k] = 0; fx[k] = fz[k] = 0; slide[k] = 0;
      const x = k % N, z = k / N | 0, gx = s[k - (x > 0 ? 1 : 0)] - s[k + (x < N - 1 ? 1 : 0)], gz = s[k - (z > 0 ? N : 0)] - s[k + (z < N - 1 ? N : 0)], l = Math.hypot(gx, gz);
      if (l > 1e-5) { dx[k] = gx / l; dz[k] = gz / l; } else { const a = R() * 6.283; dx[k] = Math.cos(a); dz[k] = Math.sin(a); }
    }
    simT.fill(0); visT.fill(0); texT.fill(2); all = true;
  }

  // returns true when display data changed (texT marks tiles)
  function update(dt, budgetMs = 1.4) {
    const end = now() + budgetMs; let on = false;
    for (let t = 0; t < NT; t++) if (simT[t]) { on = true; break; }
    if (on) {
      acc = Math.min(acc + dt, STEP * 3);
      while (acc >= STEP) { acc -= STEP; if (!step(.2, end) || now() > end) { acc = 0; break; } }
    } else acc = 0;
    let dirty = all;
    const slow = Math.exp(-3.8 * dt), ease = 1 - Math.exp(-17 * dt);
    for (let t = 0; t < NT; t++) {
      if (!visT[t]) continue;
      const x0 = (t % TN) * TILE, z0 = ((t / TN) | 0) * TILE; let live = false, moved = false;
      for (let z = z0; z < z0 + TILE; z++) for (let k = x0 + z * N, e = k + TILE; k < e; k++) {
        const d = s[k] - disp[k];
        if (d > 1e-4 || d < -1e-4) {
          // falls accelerate like gravity, then ease in
          let m = d * ease; vel[k] = Math.min(9, Math.max(1.2, vel[k]) + 26 * dt); const c = vel[k] * dt;
          if (m < -c) m = -c; else vel[k] *= .9;
          disp[k] += m; moved = true;
        } else if (d !== 0) { disp[k] = s[k]; vel[k] = 0; moved = true; }
        const ax = fx[k], az = fz[k];
        if (ax !== 0 || az !== 0) {
          const f = Math.hypot(ax, az); fx[k] = fz[k] = 0;
          if (f > 1e-5) {
            const w = Math.min(.35, f * 14); let gx = dx[k] + (ax / f - dx[k]) * w, gz = dz[k] + (az / f - dz[k]) * w; const l = Math.hypot(gx, gz);
            if (l > .05) { dx[k] = gx / l; dz[k] = gz / l; }
            phi[k] += Math.min(f * 1.15, 3.2 * dt); if (mot[k] < 1) mot[k] = Math.min(1, mot[k] + f * 5); moved = true;
          }
        }
        if (mot[k] > .03) { mot[k] *= slow; live = true; } else if (mot[k] !== 0) { mot[k] = 0; live = true; }
      }
      if (live || moved) visT[t] = KEEP; else visT[t]--;
      if (moved) { texT[t] = 2; dirty = true; } else if (live) { if (!texT[t]) texT[t] = 1; dirty = true; }
    }
    all = false; return dirty;
  }

  return {
    s, disp, phi, mot, dx, dz, texT, TILE, TN, NT, rebuild, prebuild, hills, raise, crumbs, settle, dig, suck, blast, takeAnywhere, depthAt, heightAt, topPoint, randomPoint, edgePoint, update,
    get remaining() { return rem; }, get total() { return total; },
    sum() { let v = 0; for (let k = 0; k < LEN; k++) v += s[k]; return v / total; },
    active() { let a = 0; for (let t = 0; t < NT; t++) a += simT[t] ? 1 : 0; return a; },
    rng,
  };
}
