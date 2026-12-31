import { el, cls } from './dom.js';
import { icon } from './icons.js';

const T = {
  move: ['Move the scoop', 'Move your mouse, the scoop follows you.', 'Drag your finger, the scoop follows you.', 'scoop', 'hand'],
  dig: ['Hold to dig', 'Hold the mouse button over the pile to lower the scoop.', 'Hold your finger over the pile to lower the scoop.', 'pile', 'hand'],
  // answers to a mistake (game.js teach)
  hold: ['Don’t click, hold', 'Keep the mouse button down, the scoop digs until it is full.', 'Keep your finger down, the scoop digs until it is full.', 'pile', 'hand'],
  more: ['Wait a little longer', 'You let go before it was full. Hold until the ring reaches the green.', null, 'gate', 'ptr'],
  late: ['Let go a little sooner', 'Release as soon as the ring reaches the green. Too late and the load spills, then melts.', null, 'gate', 'ptr'],
  edge: ['Dig higher up', 'Near the bottom the lava is close and the scoop overheats before it is full.', null, 'heat', 'ptr'],
  release: ['Let go on green', 'Let go when the ring reaches the green at the top. A perfect load pays more.', null, 'gate', 'ptr'],
  unload: ['Take it to the hopper', 'Move the scoop over the hopper on the right, it unloads by itself.', 'Now tap the hopper, the scoop goes and unloads.', 'hopper', 'ptr'],
  heat: ['Mind the heat', 'If the bottom of the ring fills up red, your load melts. Don’t wait too long, the scoop cools in the air.', null, 'heat', 'ptr'],
  upgrade: ['Your first upgrade', 'You can afford it! Click the glowing card, hold to keep buying.', 'You can afford it! Tap the glowing card, hold to keep buying.', 'card', 'ptr'],
  anger: ['The volcano is getting angry', 'When this bar fills, lava bombs rain down. Stay away from the rings on the ground!', null, 'anger', 'ptr'],
  vein: ['Glowing vein', 'Dig under the light: that ore is worth five times more.', null, 'spot', 'ptr'],
  chest: ['Treasure chest', 'Dig it up. It holds money and a short power-up.', null, 'spot', 'ptr'],
  erupt: ['Avoid the rings!', 'Bombs land in the middle of a ring. In trouble? Press Q and Frost Wave freezes everything.', 'Bombs land in the middle of a ring. In trouble? Tap Frost Wave to freeze everything.', 'skill', 'ptr'],
  robot: ['Robot down', 'Click it to get it back on its feet.', 'Tap it to get it back on its feet.', 'spot', 'ptr'],
  ult: ['Lava Tornado ready!', 'Click the glowing orb or press R. Sweep the tornado over the pile and it throws the ore into the hopper.', 'Tap the glowing orb. Sweep the tornado over the pile with your finger and it throws the ore into the hopper.', 'orb', 'ptr'],
  // things without an end, each told once (game.js endless)
  star: ['A star is coming', 'Every star makes this upgrade twice as strong. Nearly there!', null, 'star', 'ptr'],
  ring: ['A new ring on the tree', 'Fill a ring and the next one opens above it, without an end. Look here.', null, 'ess', 'ptr'],
  stars: ['Your achievement stars add up', 'Every one raises all your income, and there is always another. Find them in Achievements.', null, 'trophy', 'ptr'],
};

const FIXED = { card: 1, star: 1, anger: 1, skill: 1, orb: 1, ess: 1, trophy: 1 }, TOP = { anger: 1, ess: 1, trophy: 1 };

export function createTutorial(ctx, parent, hud) {
  const tip = el('div', 'tut'), ptr = el('div', 'tut-p', '<div class="tp-in"></div>'), pin = ptr.firstChild;
  tip.setAttribute('role', 'status'); tip.setAttribute('aria-live', 'polite');
  parent.append(ptr, tip);
  let step = null, d = null, sx = -1, sy = -1, rot = 0, fx = 0, fy = 0;
  // Only called when the step or the window changes, never per frame.
  function place() {
    if (!d || !FIXED[d[3]]) return;
    let t = d[3] === 'skill' ? hud.skills.frost.b : d[3] === 'orb' ? hud.orb.b : hud.anger;
    if (d[3] === 'card') { const s = ctx.getState(); t = (Object.values(hud.cards).find((c) => s.upgrades?.[c.u.id]?.can) || hud.cards.scoop).b; }
    if (d[3] === 'star') { t = (hud.cards[ctx.getState().tutCard] || hud.cards.scoop).b; t.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); }
    if (d[3] === 'ess') t = hud.ess;
    if (d[3] === 'trophy') t = hud.trophy.offsetWidth ? hud.trophy : hud.pause; // on a phone it is in the pause menu
    const r = t.getBoundingClientRect();
    fx = r.left + r.width / 2; fy = TOP[d[3]] ? r.bottom + 6 : r.top - 6; rot = TOP[d[3]] ? -90 : 90;
    ptr.style.transform = `translate3d(${fx}px,${fy}px,0) rotate(${rot}deg)`;
  }
  return {
    get step() { return step; },
    show(id) {
      id = T[id] ? id : null;
      if (id === 'move' && ctx.touch) id = 'dig'; // a finger moves and digs at once
      if (id === step) return;
      step = id; d = id ? T[id] : null; sx = -1;
      ctx.tip = !!d; cls(tip, 'on', !!d); cls(ctx.root, 'tut-on', !!d); const hi = d?.[3] === 'orb'; cls(tip, 'hi', hi); cls(ctx.root, 'tut-hi', hi); cls(ptr, 'on', !!(d && d[3]));
      if (!d) return;
      const body = ctx.touch && d[2] ? d[2] : d[1];
      tip.innerHTML = `<b>${d[0]}</b><span>${body}</span>`;
      const ic = d[4] === 'hand' && !ctx.touch ? 'mouse' : d[4];
      pin.innerHTML = ic ? icon(ic) : ''; ptr.className = `tut-p p-${d[3]} i-${ic}${d[3] ? ' on' : ''}`; ptr._c_on = !!d[3];
      if (!ctx.reduced) tip.animate?.([{ transform: 'translateY(24px) scale(.9)', opacity: 0 }, { transform: 'translateY(-3px) scale(1.02)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'ease-out' });
      requestAnimationFrame(place); setTimeout(place, 480); // a card that has just popped in has not reached its place yet
    },
    place,
    update(s) {
      if (step === 'ult' && s.ult?.on) { this.show(null); return; }
      if (!d || !d[3] || FIXED[d[3]]) return;
      if (d[3] === 'gate') cls(ptr, 'on', s.lowered && s.fill < 0.9);
      if (d[3] === 'pile') cls(ptr, 'on', !s.lowered);
      const p = d[3] === 'spot' || d[3] === 'pile' ? s.tutAt : d[3] === 'hopper' ? s.hopperScreen : s.scoopScreen; if (!p) return;
      const x = Math.round(p.x), y = Math.round(p.y); if (x === sx && y === sy) return;
      sx = x; sy = y;
      const R = ctx.ringR;
      let tx = x, ty = y, a = 0;
      if (d[3] === 'gate') { tx = x - R * 0.72; ty = y - R * 1.36; a = 48; }
      else if (d[3] === 'heat') { tx = x - R * 1.35; ty = y + R * 1.1; a = -38; }
      else if (d[3] === 'spot' || d[3] === 'hopper') { ty = y - (d[3] === 'spot' ? 22 : 8); a = 90; }
      else if (d[3] !== 'pile') { tx = x + R * 1.12; ty = y + R * 0.75; }
      tx = Math.max(24, Math.min(ctx.w - 24, tx)); ty = Math.max(24, Math.min(ctx.h - 24, ty));
      ptr.style.transform = `translate3d(${tx}px,${ty}px,0) rotate(${a}deg)`;
    },
  };
}
