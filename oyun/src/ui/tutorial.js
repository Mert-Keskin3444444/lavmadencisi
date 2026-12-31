import { el, cls } from './dom.js';
import { icon } from './icons.js';

const T = {
  move: ['Kepçeyi gezdir', 'Fareyi oynat, kepçe seni takip eder.', 'Parmağını sürükle, kepçe seni takip eder.', 'scoop', 'hand'],
  dig: ['Basılı tut ve kaz', 'Yığının üstünde fareyi basılı tut, kepçe iner.', 'Yığının üstünde parmağını basılı tut, kepçe iner.', 'pile', 'hand'],
  // answers to a mistake (game.js teach)
  hold: ['Tıklama, basılı tut', 'Fare düğmesini bırakmadan bekle, kepçe dolana kadar kazar.', 'Parmağını kaldırmadan bekle, kepçe dolana kadar kazar.', 'pile', 'hand'],
  more: ['Biraz daha bekle', 'Kepçe dolmadan bıraktın. Halka yeşile gelene kadar basılı tut.', null, 'gate', 'ptr'],
  late: ['Biraz erken bırak', 'Halka yeşile gelir gelmez bırak. Geç kalırsan yük taşar, sonra erir.', null, 'gate', 'ptr'],
  edge: ['Yüksek yerden kaz', 'Alçak yerde lav yakın, kepçe dolmadan ısınır.', null, 'heat', 'ptr'],
  release: ['Yeşilde bırak', 'Halka tepedeki yeşile gelince bırak. Kusursuz yük daha çok para eder.', null, 'gate', 'ptr'],
  unload: ['Huniye taşı', 'Kepçeyi sağdaki huninin üstüne getir, yük kendiliğinden boşalır.', 'Şimdi huniye dokun, kepçe gidip yükü boşaltır.', 'hopper', 'ptr'],
  heat: ['Sıcağa dikkat', 'Halkanın altı kızarıp dolarsa yükün erir. Çok bekleme, kepçe havada soğur.', null, 'heat', 'ptr'],
  upgrade: ['İlk yükseltmen', 'Paran yetiyor! Parlayan karta tıkla, basılı tutarsan üst üste alırsın.', 'Paran yetiyor! Parlayan karta dokun, basılı tutarsan üst üste alırsın.', 'card', 'ptr'],
  anger: ['Volkan kızıyor', 'Bu çubuk dolunca lav bombaları yağar. Yerdeki halkalardan uzak dur!', null, 'anger', 'ptr'],
  vein: ['Parlayan damar', 'Işığın altını kaz: oradaki maden beş kat değerli.', null, 'spot', 'ptr'],
  chest: ['Hazine sandığı', 'Üstünü kaz. İçinden para ve kısa süreli bir güç çıkar.', null, 'spot', 'ptr'],
  erupt: ['Halkalardan kaç!', 'Bomba halkanın ortasına düşer. Sıkışırsan Q’ya bas, Buz Dalgası her şeyi dondurur.', 'Bomba halkanın ortasına düşer. Sıkışırsan Buz Dalgası’na dokun, her şey donsun.', 'skill', 'ptr'],
  robot: ['Robot devrildi', 'Üstüne tıkla, hemen ayağa kalksın.', 'Üstüne dokun, hemen ayağa kalksın.', 'spot', 'ptr'],
  ult: ['Lav Hortumu hazır!', 'Parlayan küreye tıkla ya da R’ye bas. Hortumu yığının üstünde gezdir, madeni söküp huniye atsın.', 'Parlayan küreye dokun. Hortumu parmağınla yığının üstünde gezdir, madeni söküp huniye atsın.', 'orb', 'ptr'],
  // things without an end, each told once (game.js endless)
  star: ['Yıldız geliyor', 'Bu yükseltme her yıldızda iki kat güçlenir. Az kaldı!', null, 'star', 'ptr'],
  ring: ['Ağaca yeni halka eklendi', 'Halka doldukça üstünde yenisi açılır, sonu yok. Buradan bak.', null, 'ess', 'ptr'],
  stars: ['Başarım yıldızların birikiyor', 'Her biri bütün kazancını artırır, hiç bitmez. Başarımlarda duruyorlar.', null, 'trophy', 'ptr'],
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
