// Cartoon fire for small canvases: tongues that rise and shrink, painted in flat layers from a dark outline to a pale core.
export const FIRE = { ember: ['#d92b16', '#ff7a1c', '#ffd35a'], gold: ['#f0601a', '#ffb52e', '#fff3b0'], plasma: ['#8a1fd0', '#ff3f9e', '#ffd9f2'] };
const LAYERS = [[1, 0], [0.7, 0.1], [0.42, 0.26]]; // size, how far below the middle

export function createFlame(n) {
  const X = new Float32Array(n), Y = new Float32Array(n), U = new Float32Array(n), V = new Float32Array(n), A = new Float32Array(n), M = new Float32Array(n), R = new Float32Array(n), q = { x: 0, y: 0, u: 0, v: 0, r: 1, life: 1 };
  let next = 0, debt = 0, live = 0;
  return {
    get live() { return live; },
    // rate = blobs per second, emit(q) fills in where a new one starts
    step(dt, rate, emit) {
      live = 0;
      for (let i = 0; i < n; i++) if (A[i] > 0) { A[i] -= dt; if (A[i] > 0) { X[i] += U[i] * dt; Y[i] += V[i] * dt; U[i] *= 1 - dt * 1.6; live++; } }
      debt = Math.min(6, debt + rate * dt);
      while (debt >= 1) { debt--; emit(q); X[next] = q.x; Y[next] = q.y; U[next] = q.u; V[next] = q.v; R[next] = q.r; A[next] = M[next] = q.life; next = (next + 1) % n; live++; }
    },
    draw(g, col, edge) {
      if (!live) return;
      for (let l = edge > 0 ? -1 : 0; l < 3; l++) {
        const k = l < 0 ? 1 : LAYERS[l][0], up = l < 0 ? 0 : LAYERS[l][1], add = l < 0 ? edge : 0;
        g.fillStyle = l < 0 ? '#14060f' : col[l]; g.beginPath();
        for (let i = 0; i < n; i++) {
          if (!(A[i] > 0)) continue;
          const f = A[i] / M[i], r = R[i] * k * (f > 0.8 ? 1 - (f - 0.8) * 2 : f / 0.8) + add; if (r < 0.4 || l === 2 && f < 0.45) continue;
          const x = X[i], y = Y[i] + R[i] * up * f, h = r * (l < 0 ? 2.1 : 2.35), lean = U[i] * 0.12;
          g.moveTo(x - r, y); g.quadraticCurveTo(x - r * 0.95, y - r, x + lean, y - h); g.quadraticCurveTo(x + r * 0.95, y - r, x + r, y); g.arc(x, y, r, 0, 3.1416);
        }
        g.fill();
      }
    },
    clear() { A.fill(0); live = 0; debt = 0; },
  };
}
