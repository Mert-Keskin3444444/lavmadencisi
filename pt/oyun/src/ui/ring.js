import { el, cls, txt } from './dom.js';
import { icon } from './icons.js';

const TAU = Math.PI * 2, TOP = -Math.PI / 2, SWEET = 0.92, OVER = 1.021;
const HA = Math.PI * 0.86, HB = Math.PI * 0.14, SEG = 14;

// Gauge around the scoop. A small 2D canvas: repainting it never touches layout or style.
export function createRing(ctx, parent) {
  const box = el('div', 'ring'), cv = el('canvas'), g = cv.getContext('2d');
  const heatIc = el('span', 'r-flame', icon('flame'));
  const call = el('div', 'r-call'), hot = el('div', 'r-hot', 'QUENTE!');
  const combo = el('div', 'r-combo');
  box.append(cv, heatIc, call, hot, combo);
  parent.append(box);
  let R = 90, C = 130, dpr = 1, k = 1, X = -1, Y = -1, lastKey = -1, vis = false, t = 0, wasSweet = false, pop = 0, userR = 0;
  const heatCol = [];
  for (let i = 0; i < SEG; i++) { const f = i / (SEG - 1); heatCol.push(`hsl(${Math.round(48 - 52 * f)} 100% ${Math.round(62 - 6 * f)}%)`); }

  function size(w, h) {
    const ppu = Math.min(h * 0.057, w / 20.5);
    R = userR || Math.max(44, Math.min(124, 1.62 * ppu * 1.22));
    k = Math.max(0.62, R / 100);
    C = Math.ceil(R + 40 * k);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = cv.height = Math.ceil(C * 2 * dpr);
    cv.style.width = cv.style.height = C * 2 + 'px';
    cv.style.margin = `${-C}px 0 0 ${-C}px`;
    const a = HA, r = R + 24 * k;
    heatIc.style.transform = `translate(${Math.cos(a) * r - 12 * k}px,${Math.sin(a) * r - 26 * k}px) scale(${k})`;
    call.style.top = -(R + 62 * k) + 'px';
    hot.style.top = R + 34 * k + 'px'; box.style.setProperty('--up', -(R + 62 * k) + 'px'); box.style.setProperty('--dn', R + 62 * k + 'px');
    combo.style.transform = `translate(${R * 0.86}px,${-R * 1.02}px)`;
    lastKey = -1;
  }

  function arc(r, a, b, w, c, ccw) { g.beginPath(); g.arc(0, 0, r, a, b, ccw); g.lineWidth = w; g.strokeStyle = c; g.stroke(); }

  function draw(fill, heat, frost, stunned, near) {
    g.setTransform(dpr, 0, 0, dpr, C * dpr, C * dpr);
    g.clearRect(-C, -C, C * 2, C * 2);
    const w = 17 * k, a0 = TOP + SWEET * TAU, over = fill > OVER, sweet = fill >= SWEET && !over;
    const pulse = 0.5 + 0.5 * Math.sin(t * (sweet ? 26 : 13));
    g.lineCap = 'butt';
    arc(R, 0, TAU, w + 5 * k, 'rgba(22,7,18,.5)');
    arc(R, 0, TAU, w, 'rgba(26,9,24,.84)');
    // sweet spot: wider, bright, bracketed
    arc(R, a0, TOP + TAU, w + 11 * k, '#14060f');
    arc(R, a0, TOP + TAU, w + 5 * k, sweet ? '#eafff2' : near ? `rgb(${40 + pulse * 110},${200 + pulse * 55},${120 + pulse * 70})` : '#1fa566');
    if (!sweet) arc(R, a0 + 0.035, TOP + TAU - 0.035, w - 5 * k, near ? 'rgba(6,46,30,.5)' : 'rgba(6,46,30,.72)');
    for (let i = 1; i < 4; i++) arc(R, TOP + (i / 4) * TAU - 0.012, TOP + (i / 4) * TAU + 0.012, w * 0.6, 'rgba(255,230,205,.4)');
    // fill
    const f = Math.min(1, fill);
    if (f > 0.004) {
      const c = stunned || over ? '#ff3a34' : sweet ? '#2ee58b' : '#fff0cc', e = TOP + f * TAU;
      arc(R, TOP, e, w - 6 * k, c);
      arc(R - (w - 6 * k) * 0.27, TOP, e, 2.2 * k, over ? 'rgba(255,200,180,.7)' : 'rgba(255,255,255,.75)');
      if (!over) {
        g.save(); g.rotate(e + Math.PI / 2); g.translate(0, -R);
        g.beginPath(); g.roundRect(-4.5 * k, -w / 2 - 5 * k, 9 * k, w + 10 * k, 3.5 * k);
        g.fillStyle = '#fff'; g.strokeStyle = '#14060f'; g.lineWidth = 3 * k; g.stroke(); g.fill(); g.restore();
      }
    }
    if (over) {
      const e = TOP + Math.min(0.2, fill - 1) * TAU;
      arc(R, TOP, e, w + 9 * k, '#14060f'); arc(R, TOP, e, w + 3 * k, pulse > 0.5 ? '#fff' : '#ff3a34');
    }
    // gate marker at 12 o'clock
    g.beginPath(); g.moveTo(0, -R + w / 2 + 3 * k); g.lineTo(0, -R - w / 2 - 6 * k); g.lineWidth = 7 * k; g.strokeStyle = '#14060f'; g.stroke();
    g.lineWidth = 3 * k; g.strokeStyle = '#fff'; g.stroke();
    const am = TOP - (1 - SWEET) * Math.PI;
    g.save(); g.rotate(am + Math.PI / 2); g.translate(0, -R - w / 2 - (8 + (near ? pulse * 4 : 0)) * k);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(-9 * k, -12 * k); g.lineTo(9 * k, -12 * k); g.closePath();
    g.lineJoin = 'round'; g.lineWidth = 5 * k; g.strokeStyle = '#14060f'; g.stroke(); g.fillStyle = '#5ff0a4'; g.fill(); g.restore();
    // heat, along the bottom
    const hr = R + 24 * k, span = HA - HB, lit = heat * SEG;
    if (heat > 0.02 || stunned) {
      g.lineCap = 'round'; arc(hr, HA, HB, 13 * k, 'rgba(22,7,18,.84)', true); g.lineCap = 'butt';
      for (let i = 0; i < SEG; i++) {
        const s = HA - (i / SEG) * span - 0.022, e = HA - ((i + 1) / SEG) * span + 0.022, on = lit - i;
        if (on <= 0) { arc(hr, s, e, 6 * k, 'rgba(255,220,200,.15)', true); continue; }
        const c = frost > 0.05 ? '#8feaff' : heat > 0.78 && pulse > 0.55 ? '#fff' : heatCol[i];
        arc(hr, s, on < 1 ? s + (e - s) * on : e, 8 * k, c, true);
      }
    }
    if (pop > 0) { g.globalAlpha = pop; arc(R + (1 - pop) * 22 * k, 0, TAU, 5 * k * pop + 1, '#8dffc2'); g.globalAlpha = 1; }
  }

  const mode0 = (s, fill, sweet) => s.stunned || s.danger || fill > OVER || sweet;

  return {
    size,
    update(s, dt) {
      const p = s.scoopScreen, on = !!(p && p.visible && s.phase === 'play' && !s.bars && !s.ult?.on);
      if (on !== vis) { vis = on; cls(box, 'on', on); }
      if (!on) return;
      if (p.r && Math.abs(p.r * 1.2 - userR) > 3) { userR = Math.max(44, Math.min(150, p.r * 1.2)); size(innerWidth, innerHeight); }
      const x = Math.round(p.x * 2) / 2, y = Math.round(p.y * 2) / 2;
      if (x !== X || y !== Y) { X = x; Y = y; box.style.transform = `translate3d(${x}px,${y}px,0)`; }
      t += dt;
      const fill = s.fill || 0, heat = s.heat || 0, sweet = fill >= SWEET && fill <= OVER && !s.stunned && s.lowered !== false, near = fill > 0.68 && !s.stunned && s.lowered !== false;
      if (sweet && !wasSweet) pop = 1;
      wasSweet = sweet;
      if (pop > 0) pop = Math.max(0, pop - dt * 3.2);
      cls(box, 'idle', fill < 0.01 && heat < 0.05 && !s.stunned && !s.danger);
      cls(box, 'stun', s.stunned); cls(box, 'carry', s.lowered === false && fill > 0 && heat < 0.5 && !s.stunned);
      cls(call, 'under', y < R + 62 * k + (ctx.big ? 95 : 175)); cls(hot, 'over', ctx.touch && !mode0(s, fill, sweet));
      const mode = s.stunned ? 3 : s.danger && !sweet ? 4 : fill > OVER ? 2 : sweet ? 1 : 0;
      if (mode) txt(call, mode === 1 ? 'SOLTE!' : mode === 2 ? 'CHEIA DEMAIS!' : mode === 4 ? 'FUJA!' : 'DERRETEU!');
      cls(call, 'on', mode); cls(call, 'bad', mode > 1);
      cls(hot, 'on', heat > 0.7 && !s.stunned && !(s.frost > 0.05));
      cls(heatIc, 'on', heat > 0.02 || s.stunned);
      const low = s.combo > 0 && s.comboTime < 0.42;
      cls(combo, 'on', low);
      if (low) txt(combo, 'x' + s.combo);
      const anim = near || heat > 0.75 || pop > 0;
      const key = anim ? -2 : Math.round(fill * 720) * 100000 + Math.round(heat * 200) * 10 + (s.stunned ? 1 : 0) + (s.frost > 0.05 ? 2 : 0);
      if (anim || key !== lastKey) { lastKey = key; draw(fill, heat, s.frost || 0, s.stunned, near); }
    },
  };
}
