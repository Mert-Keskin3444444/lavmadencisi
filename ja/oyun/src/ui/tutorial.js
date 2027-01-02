import { el, cls } from './dom.js';
import { icon } from './icons.js';

const T = {
  move: ['バケットを動かそう', 'マウスを動かすと、バケットがついてくる。', '指をすべらせると、バケットがついてくる。', 'scoop', 'hand'],
  dig: ['長押しで掘る', '山の上でマウスのボタンを押し続けると、バケットが下りる。', '山の上に指を置き続けると、バケットが下りる。', 'pile', 'hand'],
  // answers to a mistake (game.js teach)
  hold: ['クリックではなく長押し', 'マウスのボタンを押したままにすると、いっぱいになるまで掘る。', '指を置いたままにすると、いっぱいになるまで掘る。', 'pile', 'hand'],
  more: ['もう少し待って', '満タンの前に離してしまった。輪が緑に届くまで押し続けよう。', null, 'gate', 'ptr'],
  late: ['もう少し早く離して', '輪が緑に届いたらすぐ離そう。遅れると積み荷がこぼれ、やがて溶ける。', null, 'gate', 'ptr'],
  edge: ['もっと上を掘ろう', '底のほうは溶岩が近く、満タンになる前に熱くなりすぎる。', null, 'heat', 'ptr'],
  release: ['緑で離そう', '輪が上の緑に届いたら離そう。パーフェクトなら報酬アップ。', null, 'gate', 'ptr'],
  unload: ['ホッパーへ運ぼう', '右のホッパーの上へ動かすと、自動で降ろす。', 'ホッパーをタップすると、バケットが行って降ろす。', 'hopper', 'ptr'],
  heat: ['熱に注意', '輪の下が赤くいっぱいになると積み荷が溶ける。長居は禁物。空中にいれば冷める。', null, 'heat', 'ptr'],
  upgrade: ['はじめての強化', 'お金が足りた！光るカードをクリック。長押しで続けて買える。', 'お金が足りた！光るカードをタップ。長押しで続けて買える。', 'card', 'ptr'],
  anger: ['火山が怒ってきた', 'このバーがいっぱいになると溶岩弾が降ってくる。地面の輪から離れよう！', null, 'anger', 'ptr'],
  vein: ['光る鉱脈', '光の下を掘ろう。その鉱石は5倍の価値がある。', null, 'spot', 'ptr'],
  chest: ['宝箱', '掘り出そう。お金と、短い間のパワーアップが入っている。', null, 'spot', 'ptr'],
  erupt: ['輪をよけて！', '溶岩弾は輪の真ん中に落ちる。ピンチならQキー。氷の波がすべてを凍らせる。', '溶岩弾は輪の真ん中に落ちる。ピンチなら「氷の波」をタップ。すべてを凍らせる。', 'skill', 'ptr'],
  robot: ['ロボットが倒れた', 'クリックで起こしてあげよう。', 'タップで起こしてあげよう。', 'spot', 'ptr'],
  ult: ['溶岩トルネードの準備完了！', '光る玉をクリックするかRキー。山の上をなぞると、鉱石をホッパーへ投げ込む。', '光る玉をタップ。指で山の上をなぞると、鉱石をホッパーへ投げ込む。', 'orb', 'ptr'],
  // things without an end, each told once (game.js endless)
  star: ['もうすぐ星がつく', '星がつくたび、この強化は2倍強くなる。あと少し！', null, 'star', 'ptr'],
  ring: ['ツリーに新しい輪', '輪を埋めると上に次の輪が開く。終わりはない。ここを見て。', null, 'ess', 'ptr'],
  stars: ['実績の星は積み重なる', 'ひとつごとに全収入が増え、次の星がかならずある。「実績」で見られる。', null, 'trophy', 'ptr'],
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
