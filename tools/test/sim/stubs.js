import { POS } from '../../../oyun/src/config.js';

export function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// Coarse height field that conserves volume exactly: same shape and rules as the real mound.
export function stubField(rng = mulberry(1)) {
  const N = 34, S = POS.field.size, C = S / N, X0 = POS.field.cx - S / 2, Z0 = POS.field.cz - S / 2;
  const h = new Float64Array(N * N), SUNK = -0.05;
  let total = 1, vol = 1, layer = 0, busy = 1;
  const at = (i, j) => (i < 0 || j < 0 || i >= N || j >= N ? 0 : h[j * N + i]);
  const X = i => X0 + (i + 0.5) * C, Z = j => Z0 + (j + 0.5) * C;
  const sum = () => { let s = 0; for (let k = 0; k < h.length; k++) s += h[k]; return s; };
  const f = {
    get remaining() { return Math.max(0, vol / total); },
    setLayer(i, rem = 1) {
      layer = i; const p1 = rng() * 6, p2 = rng() * 6;
      for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) {
        const x = (X(k) - POS.field.cx) / 6.1, z = (Z(j) - POS.field.cz) / 5.1, r = Math.hypot(x, z);
        h[j * N + k] = r < 1 ? Math.max(0, 3.8 * (1 - r ** 1.6) * (1 + 0.13 * Math.sin(x * 5 + p1) * Math.cos(z * 5 + p2))) : 0;
      }
      total = sum(); const k = Math.max(0, Math.min(1, rem)); if (k < 1) for (let q = 0; q < h.length; q++) h[q] *= k; vol = total * k; busy = 1;
    },
    heightAt(x, z) { const i = Math.floor((x - X0) / C), j = Math.floor((z - Z0) / C); const v = at(i, j); return v > 0.01 ? v : SUNK; },
    take(x, z, r, amount, floor) {
      if (!(amount > 0)) return 0;
      if (vol / total < 0.03) r *= 2.2;
      const want = amount * total, i0 = Math.max(0, Math.floor((x - r - X0) / C)), i1 = Math.min(N - 1, Math.floor((x + r - X0) / C)), j0 = Math.max(0, Math.floor((z - r - Z0) / C)), j1 = Math.min(N - 1, Math.floor((z + r - Z0) / C));
      let av = 0;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const q = Math.hypot(X(i) - x, Z(j) - z) / r; if (q < 1) av += Math.max(0, h[j * N + i] - Math.max(0, floor + q * q * 0.7)); }
      if (av <= 0) return 0;
      const k = Math.min(1, want / av); let got = 0;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const q = Math.hypot(X(i) - x, Z(j) - z) / r; if (q < 1) { const d = Math.max(0, h[j * N + i] - Math.max(0, floor + q * q * 0.7)) * k; h[j * N + i] -= d; got += d; } }
      vol -= got; busy = 1; return got / total;
    },
    dig(x, z, y, r, m) { return f.take(x, z, r, m, y); },
    suck(x, z, r, m) { return f.take(x, z, r, m, -1); },
    blast(x, z, r, m) { return f.take(x, z, r, m, -1); },
    takeAnywhere(m, x, z) { let got = 0; for (let k = 0; k < 6 && got < m * 0.999; k++) got += f.take(x + (POS.field.cx - x) * k / 5, z + (POS.field.cz - z) * k / 5, 1.2 + k, m - got, -1); return got; },
    topPoint() { let b = 0; for (let k = 1; k < h.length; k++) if (h[k] > h[b]) b = k; return { x: X(b % N), z: Z(Math.floor(b / N)), y: h[b] }; },
    randomPoint(min) { for (let t = 0; t < 40; t++) { const a = rng() * 6.283, r = Math.sqrt(rng()), x = POS.field.cx + Math.cos(a) * r * 5.6, z = POS.field.cz + Math.sin(a) * r * 4.7, y = f.heightAt(x, z); if (y >= min) return { x, z, y }; } return null; },
    edgePoint(a) { const c = Math.cos(a), s = Math.sin(a); for (let r = 6.4; r > 0.3; r -= 0.4) { const x = POS.field.cx + c * r, z = POS.field.cz + s * r * 0.84, y = f.heightAt(x, z); if (y > 0.05) return { x, z, y }; } return { x: POS.field.cx, z: POS.field.cz, y: 0 }; },
    pickColor: () => '#ffffff', setQuality() {}, createLoad: () => ({ set() {}, jiggle() {} }),
    update(dt) {
      if (!busy) return; let mv = 0;
      const lim = 0.75 * C, k = Math.min(0.22, dt * 5);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const a = j * N + i;
        if (i < N - 1) { const d = h[a] - h[a + 1]; if (d > lim || d < -lim) { const m = (d > 0 ? d - lim : d + lim) * k; h[a] -= m; h[a + 1] += m; mv += Math.abs(m); } }
        if (j < N - 1) { const d = h[a] - h[a + N]; if (d > lim || d < -lim) { const m = (d > 0 ? d - lim : d + lim) * k; h[a] -= m; h[a + N] += m; mv += Math.abs(m); } }
      }
      if (mv < 0.002) busy = 0;
    },
    volume: sum, get total() { return total; }, get layer() { return layer; },
  };
  f.setLayer(0, 1);
  return f;
}

const rec = (log, prefix, over = {}) => new Proxy(over, { get(t, k) { if (k in t) return t[k]; if (typeof k === 'symbol') return undefined; return (...a) => { log.count[prefix + k] = (log.count[prefix + k] || 0) + 1; if (log.keep) log.last[prefix + k] = a; }; } });

export function stubs({ rng = mulberry(1), keep = false, dropStreams = false, field = stubField(rng), autoCine = true } = {}) {
  const log = { count: {}, last: {}, keep };
  const q = [];
  const world = rec(log, 'world.', {
    crane: rec(log, 'crane.'), robots: rec(log, 'robots.'), refinery: rec(log, 'refinery.'), belt: rec(log, 'belt.'), miner: rec(log, 'miner.'), chest: rec(log, 'chest.'),
    descend(cb) { if (autoCine) q.push([1.1, cb]); }, eruptFinale(cb) { if (autoCine) q.push([3, cb]); },
  });
  const fx = rec(log, 'fx.', {
    vein: rec(log, 'vein.'), magnet: rec(log, 'magnet.'), chest: rec(log, 'fxchest.'),
    stream(from, to, color, n, o = {}) { log.count['fx.stream'] = (log.count['fx.stream'] || 0) + 1; if (o.onEach && !dropStreams) for (let i = 0; i < n; i++) q.push([(o.time || 1) * (0.6 + 0.4 * i / n), o.onEach]); },
  });
  const audio = rec(log, 'audio.', {
    sfx(n) { const k = 'sfx.' + n; log.count[k] = (log.count[k] || 0) + 1; },
  });
  const tick = dt => { field.update(dt); for (let i = q.length - 1; i >= 0; i--) if ((q[i][0] -= dt) <= 0) { const cb = q[i][1]; q[i] = q[q.length - 1]; q.pop(); cb(); } };
  return { world, fx, field, audio, log, tick };
}

// UI that answers dialogs at once, the way a player would
export function stubUI(log, { pick = list => list[0].id, onDone, onWin } = {}) {
  const pend = [];
  const ui = rec(log, 'ui.', {
    showMutatorChoice(list, cb) { pend.push([1.5, () => cb(pick(list))]); },
    showLayerDone(info, cb) { log.done = info; pend.push([1.5, () => { onDone?.(info); cb(); }]); },
    showWin(info, cb) { log.win = info; pend.push([1.5, () => { onWin?.(info); cb(); }]); },
    showOffline(a, cb) { log.offline = a; pend.push([0.5, cb]); },
    isBlocking: () => false,
    tick(dt) { for (let i = pend.length - 1; i >= 0; i--) if ((pend[i][0] -= dt) <= 0) { const c = pend[i][1]; pend.splice(i, 1); c(); } },
  });
  return ui;
}
