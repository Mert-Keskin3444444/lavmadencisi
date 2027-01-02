// The Süpernova on screen: the window that asks before it, the choice between three universes in front of the nebula, and small portraits of the universes.
// Texts stay in both languages side by side, so this file is copied to en/ as it is.
import { EN } from '../atlas.js';
import { LAWS, universeName } from '../adlar.js';
import { offered, skyOf } from '../evren.js';
import { fmtLg } from '../numbers.js';
import { el, esc, txt } from './dom.js';
import { icon } from './icons.js';

const t = (tr, en) => (EN ? en : tr), law = (id) => (typeof id === 'string' ? LAWS.find((l) => l.id === id) : id);
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), cl = (x) => Math.min(1, Math.max(0, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };

// ---------- the world of a universe, painted once: a ball of its own stuff with glowing veins, some with a ring
const shots = new Map();
function* paint(n, size) {
  const o = skyOf(n), A = rgb(o.a), B = rgb(o.b), C = rgb(o.c), seed = n * 37.7, R = size * 0.33, m = size / 2, x2 = document.createElement('canvas').getContext('2d'); x2.canvas.width = x2.canvas.height = size;
  const h = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7 + seed) * 43758.5453; return v - Math.floor(v); }, vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; }, fb = (x, y) => vn(x, y) * 0.55 + vn(x * 2.1 + 7, y * 2.1) * 0.29 + vn(x * 4.3, y * 4.3 + 3) * 0.16;
  const img = x2.createImageData(size, size), D = img.data, ring = n % 3 !== 1, tilt = 0.24 + (n % 5) * 0.03, bands = n % 2 === 0, dark = mix([14, 8, 26], A, 0.16), rock = mix([52, 34, 66], A, 0.5), lit = mix(A, C, 0.55);
  for (let j = 0, k = 0; j < size; j++, yield) for (let i = 0; i < size; i++, k += 4) {
    const px = (i + 0.5 - m) / R, py = (j + 0.5 - m) / R, r = Math.hypot(px, py); let c = [0, 0, 0], a = 0;
    if (r < 1.02) {
      const z = Math.sqrt(Math.max(0, 1 - r * r)), u = Math.atan2(px, z) * 1.5, v = Math.asin(cl((py + 1) / 2) * 2 - 1) * 1.7, w = fb(u * 1.6 + 9, v * 1.6), q = bands ? fb(u * 0.6 + w * 1.4, v * 3.4) : fb(u * 2.3 + w, v * 2.3 + 4), e = Math.abs(fb(u * 1.9 + 20, v * 1.9 + w * 1.5) - 0.5), light = cl(-px * 0.52 - py * 0.6 + z * 0.62);
      c = mix(mix(dark, rock, ss(0.25, 0.7, q)), lit, ss(0.55, 0.85, q) * 0.8); c = c.map((s) => s * (0.16 + 1.25 * light)); const g = ss(0.032, 0.004, e) * (0.4 + 0.6 * w), glow = ss(0.15, 0, e) * 0.34; c = mix(c, C, g * 0.95); c = c.map((s, l) => s + B[l] * glow + A[l] * Math.pow(1 - z, 3) * 0.75); a = 1 - ss(0.985, 1.02, r);
    }
    if (a < 1) { const f = Math.exp(-(r - 1) * 5.2) * 0.62 * ss(1.5, 1.05, r); if (f > a) { c = a > 0.01 ? mix(A, c, a) : A; a = Math.max(a, f); } }
    if (ring) { const s = px * 0.94 + py * 0.34, y = (py * 0.94 - px * 0.34) / tilt, q = Math.hypot(s, y); if (q > 1.22 && q < 1.62 && (y > 0 || r > 1)) { const b = ss(1.22, 1.27, q) * ss(1.62, 1.57, q) * (0.55 + 0.45 * Math.sin(q * 46 + n)) * (0.5 + 0.5 * cl(1 - s * 0.4)); c = mix(c, mix(C, B, ss(1.3, 1.6, q)), b); a = Math.max(a, b * 0.92); } }
    D[k] = c[0]; D[k + 1] = c[1]; D[k + 2] = c[2]; D[k + 3] = a * 255;
  }
  x2.putImageData(img, 0, 0); return x2.canvas;
}
const keyOf = (n, size) => n + ':' + size, keep = (key, c) => { if (shots.size > 24) shots.clear(); shots.set(key, c); return c; }, open = new Map();
export function planet(n, size = 200) {
  const key = keyOf(n, size); let c = shots.get(key); if (!c) { const g = open.get(key) || paint(n, size); open.delete(key); let r; do r = g.next(); while (!r.done); c = keep(key, r.value); } return copy(c);
}
// paints them ahead of time, a few rows a frame, so that the window with the three universes opens without a pause
export function ahead(list, size = 200) {
  for (const n of list) { const key = keyOf(n, size); if (!shots.has(key) && !open.has(key)) open.set(key, paint(n, size)); }
  const go = () => { const end = performance.now() + 3; for (const [key, g] of open) { let r; do r = g.next(); while (!r.done && performance.now() < end); if (r.done) { open.delete(key); keep(key, r.value); } if (performance.now() >= end) break; } if (open.size) requestAnimationFrame(go); }; requestAnimationFrame(go);
}
const copy = (c) => { const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; o.getContext('2d').drawImage(c, 0, 0); return o; };

export function createNovaUI(ctx, modals) {
  const { actions, getState } = ctx, btn = (l, c, fn, focus) => { const b = el('button', 'btn ' + c, l); b.addEventListener('click', () => { ctx.click(); fn(); }); if (focus) b.dataset.focus = ''; return b; };
  // what a universe is called and what it does, for the pause menu
  const line = (u) => { const L = (u?.laws || []).map(law).filter(Boolean); if (!u?.n && !L.length) return null; const e = el('div', 'unl', `<b>${esc(universeName(u.u))}</b>${L.map((l) => `<span><i>${esc(l.name)}:</i> ${esc(l.good)}. ${esc(l.bad)}.</span>`).join('')}`); e.style.setProperty('--a', skyOf(u.u).a); e.prepend(planet(u.u, 96)); return e; };

  function ask() {
    const s = getState(), N = s.nova || {}, quick = Math.round((N.faster || 0) * 100); if (modals.stack.some((m) => m.id === 'nova')) return;
    if (N.open) ahead(offered((N.n || 0) + 1), ctx.big ? 240 : 150);
    modals.open({ id: 'nova', title: t('Süpernova', 'Supernova'), ic: 'nova', cls: 'mid novam', build(b, m) {
      if (!N.open) {
        const at = N.at || 50, have = Math.min(at, (N.best || 0) + 1);
        b.append(el('p', 'lead', t(`Volkan patlar, evren kalır. Süpernovada evrenin kendisi patlar, külünden yenisi doğar. ${at}.\u00a0katmana ulaşınca açılır.`, `Quando o vulcão explode, o universo fica. Na supernova é o próprio universo que explode, e outro nasce das cinzas. Ela abre na Camada\u00a0${at}.`)));
        b.append(el('div', 'nv-p', `<div class="track"><div class="fillb" style="transform:translate3d(${(have / at - 1) * 100}%,0,0)"></div></div><b>${have} / ${at}</b>`)); const f = el('div', 'md-f'); f.append(btn(t('Kazmaya devam', 'Continuar cavando'), 'go', () => m.close(), true)); b.append(f); return;
      }
      b.append(el('div', 'bigwin nv-w', `${icon('nova')}<b>x${esc(fmtLg(N.gain || 0))}</b><span>${t('kalıcı kazanç', 'nos ganhos, para sempre')}</span>`));
      b.append(el('div', 'two', `<div class="lose"><h3>${icon('minus')}${t('Evrenle yanar', 'Queima com o universo')}</h3><p>${t('Paran, yükseltmelerin, Magma Özün, ağacın ve bu evrendeki katmanın', 'Seu dinheiro, melhorias, Essência de Magma, a árvore dela e sua camada neste universo')}</p></div><div class="keep"><h3>${icon('plus')}${t('Seninle gelir', 'Vai com você')}</h3><p>${t('Müzen, başarımların, makinenin formu, günlük serin ve sıralamadaki rekorun', 'Seu museu, conquistas, forma da máquina, sequência de dias e recorde no ranking')}</p></div>`));
      b.append(el('p', 'note', t(`Yeni katmanlar da kalıcı olarak ${quick ? `%${quick} ` : ''}daha kısa sürer. Ardından üç evrenden birini seçersin: gökyüzü, lavı ve yasaları başka.`, `Além disso, novas camadas passam a levar ${quick ? `${quick}% ` : ''}menos tempo. Depois você escolhe um de três universos, cada um com céu, lava e leis próprias.`)));
      const f = el('div', 'md-f'); f.append(btn(t('Biraz daha kazayım', 'Cavar mais um pouco'), 'ghost', () => m.close()), btn(t('Süpernova!', 'Supernova!'), 'go big nv-go', () => { modals.closeAll(); actions.supernova?.(); }, true)); b.append(f);
    } });
  }

  // three worlds hang in front of the nebula; the one under the finger colours the sky
  function choose(list, cb) {
    list = (list || []).map((o) => ({ ...o, laws: (o.laws || []).map(law).filter(Boolean) })); if (!list.length || modals.stack.some((m) => m.id === 'uni')) return;
    modals.open({ id: 'uni', title: t('Yeni evrenini seç', 'Escolha seu novo universo'), cls: 'wide unim', closable: false, build(b, m) {
      const g = el('div', 'unis'); let lean = -1, from = Infinity; requestAnimationFrame(() => { from = performance.now(); }); // counted from the first frame that shows the worlds, however long they took to paint
      list.forEach((o, i) => {
        const S = skyOf(o.n), c = el('button', 'uni', `<b class="un-n">${esc(universeName(o.n))}</b>${o.laws.map((l) => `<span class="un-l"><i>${esc(l.name)}</i><span class="g">${icon('plus')}<span>${esc(l.good)}</span></span><span class="b">${icon('minus')}<span>${esc(l.bad)}</span></span></span>`).join('')}${o.pace ? `<span class="un-l pc"><span class="${o.time < 1 ? 'g' : 'b'}">${icon(o.time < 1 ? 'plus' : 'minus')}<span>${esc(o.pace)}</span></span></span>` : ''}<span class="mc-go">${t('Burada doğ', 'Começar aqui')}</span>`), p = el('span', 'un-p'); p.append(planet(o.n, ctx.big ? 240 : 150)); c.prepend(p); c.style.setProperty('--a', S.a); c.style.setProperty('--b', S.b); c.style.setProperty('--i', i);
        const see = () => { if (lean !== i) { lean = i; actions.lean?.(o.n); } }; c.addEventListener('pointerenter', see); c.addEventListener('focus', see);
        if (!ctx.reduced) c.animate?.([{ transform: `translateY(${i === 1 ? 90 : 40}px) scale(.35)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 620, delay: 140 * i, fill: 'backwards', easing: 'cubic-bezier(.2,1.25,.4,1)' });
        c.addEventListener('click', () => { if (m.done || performance.now() - from < 600) return; // the worlds are still flying in: a finger that was tapping through the scene must not choose one
          m.done = true; ctx.click(); see(); g.classList.add('go'); c.classList.add('me'); setTimeout(() => { m.close(true); cb?.(i); }, ctx.reduced ? 0 : 380); }); g.append(c);
      });
      b.append(g);
    } });
  }
  return { ask, choose, line };
}
