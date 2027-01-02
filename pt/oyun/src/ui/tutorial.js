import { el, cls } from './dom.js';
import { icon } from './icons.js';

const T = {
  move: ['Mova a caçamba', 'Mexa o mouse e a caçamba segue você.', 'Arraste o dedo e a caçamba segue você.', 'scoop', 'hand'],
  dig: ['Segure para cavar', 'Segure o botão do mouse sobre o monte para descer a caçamba.', 'Segure o dedo sobre o monte para descer a caçamba.', 'pile', 'hand'],
  // answers to a mistake (game.js teach)
  hold: ['Não clique, segure', 'Mantenha o botão do mouse apertado: a caçamba cava até encher.', 'Mantenha o dedo na tela: a caçamba cava até encher.', 'pile', 'hand'],
  more: ['Espere mais um pouco', 'Você soltou antes de encher. Segure até o anel chegar ao verde.', null, 'gate', 'ptr'],
  late: ['Solte um pouco antes', 'Solte assim que o anel chegar ao verde. Se demorar, a carga transborda e depois derrete.', null, 'gate', 'ptr'],
  edge: ['Cave mais no alto', 'Lá embaixo a lava está perto e a caçamba superaquece antes de encher.', null, 'heat', 'ptr'],
  release: ['Solte no verde', 'Solte quando o anel chegar ao verde, lá no topo. Uma carga perfeita paga mais.', null, 'gate', 'ptr'],
  unload: ['Leve até o funil', 'Leve a caçamba até o funil, à direita, e ela descarrega sozinha.', 'Agora toque no funil e a caçamba vai lá descarregar.', 'hopper', 'ptr'],
  heat: ['Cuidado com o calor', 'Se a parte de baixo do anel ficar toda vermelha, a carga derrete. Não demore: a caçamba esfria no ar.', null, 'heat', 'ptr'],
  upgrade: ['Sua primeira melhoria', 'O dinheiro já dá! Clique no cartão brilhante e segure para continuar comprando.', 'O dinheiro já dá! Toque no cartão brilhante e segure para continuar comprando.', 'card', 'ptr'],
  anger: ['O vulcão está ficando bravo', 'Quando esta barra encher, vai chover bomba de lava. Fique longe dos círculos no chão!', null, 'anger', 'ptr'],
  vein: ['Veio brilhante', 'Cave debaixo da luz: esse minério vale cinco vezes mais.', null, 'spot', 'ptr'],
  chest: ['Baú do tesouro', 'Cave em cima dele. Dentro há dinheiro e um poder que dura pouco.', null, 'spot', 'ptr'],
  erupt: ['Fuja dos círculos!', 'As bombas caem no meio do círculo. Apertou? Use a tecla Q e a Onda Gélida congela tudo.', 'As bombas caem no meio do círculo. Apertou? Toque na Onda Gélida e congele tudo.', 'skill', 'ptr'],
  robot: ['Robô caído', 'Clique nele para levantá-lo.', 'Toque nele para levantá-lo.', 'spot', 'ptr'],
  ult: ['Tornado de Lava pronto!', 'Clique na esfera brilhante ou aperte R. Passe o tornado pelo monte e ele joga o minério no funil.', 'Toque na esfera brilhante. Passe o tornado pelo monte com o dedo e ele joga o minério no funil.', 'orb', 'ptr'],
  // things without an end, each told once (game.js endless)
  star: ['Vem aí uma estrela', 'Cada estrela dobra a força desta melhoria. Falta pouco!', null, 'star', 'ptr'],
  ring: ['Um novo anel na árvore', 'Complete um anel e outro se abre acima dele, sem fim. Olhe aqui.', null, 'ess', 'ptr'],
  stars: ['Suas estrelas de conquista se somam', 'Cada uma aumenta todos os seus ganhos, e sempre há mais uma. Elas ficam em Conquistas.', null, 'trophy', 'ptr'],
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
