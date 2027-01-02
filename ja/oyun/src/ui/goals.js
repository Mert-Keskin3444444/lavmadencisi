// The achievements window (rows of stars that never end) and the window with the tasks of the day.
// Texts stay in both languages side by side, so this file is copied to en/ as it is.
import { EN } from '../atlas.js';
import { FAMILIES, goalText, gainOf, metal, show } from '../ach.js';
import { el, txt, esc } from './dom.js';
import { icon } from './icons.js';
import { fmt, dec, essence } from './format.js';

const t = (tr, en) => (EN ? en : tr);
const plus = (n) => t(`+%${fmt(n)}`, `+${fmt(n)}%`), track = (k) => `<div class="track"><div class="fillb" style="transform:translate3d(${(Math.max(0, Math.min(1, k)) - 1) * 100}%,0,0)"></div></div>`;
const count = (f, n) => (!f.show && n < 100 && !Number.isInteger(n) ? dec(Math.floor(n * 10) / 10) : show(f, n));

export function openAchievements(ctx, modals) {
  const s = ctx.getState(), S = s.stars; if (!S) return; S.sync();
  // what is closest comes first: there is always something nearly done
  const rows = S.rows.map((r, i) => ({ r, i, f: FAMILIES[i], m: metal(r.star), k: r.full ? -1 : r.have / r.goal })).sort((a, b) => b.k - a.k), one = [...S.single].sort((a, b) => !!b.done - !!a.done);
  modals.open({ id: 'ach', title: t('Başarımlar', '実績'), ic: 'trophy', cls: 'wide', build(b) {
    b.append(el('div', 'st-sum', `<div><i class="star5"></i><b>${fmt(S.total)}</b><span>${t('yıldız', '個の星')}</span></div><div><b>${plus(S.percent)}</b><span>${t('bütün kazancına', '全収入に加算')}</span></div>`));
    b.append(el('ul', 'ach fam', rows.map(({ r, i, f, m, k }) => `<li class="${r.star ? 'done' : ''}" style="--mc:${m.color}"><span class="a-ic">${icon(f.ic)}</span><div><b>${esc(S.title(i))}</b><span class="st-r" role="img" aria-label="${t(`${r.star} yıldız`, `星${r.star}個`)}">${[1, 2, 3, 4, 5].map((n) => `<i class="star5${n <= m.lit ? '' : ' off'}"></i>`).join('')}${r.star > 5 ? `<em>${esc(m.name)}</em>` : ''}</span>${r.full ? `<small>${t('Şimdilik hepsi sende', 'いまはすべて達成済み')}</small>` : `<small>${esc(goalText(f, r.goal))}</small><span class="st-p">${track(k)}<span>${count(f, r.have)} / ${show(f, r.goal)}</span></span>`}</div>${r.full ? '' : `<span class="st-g">${plus(gainOf(f, r.star))}</span>`}</li>`).join('')));
    b.append(el('h3', 'st-h', t('Bir kerelik başarımlar', '一度きりの実績')));
    b.append(el('ul', 'ach', one.map((a) => `<li class="${a.done ? 'done' : ''}"><span class="a-ic">${icon(a.done ? 'trophy' : 'lock')}</span><div><b>${esc(a.name)}</b><small>${esc(a.desc)}</small></div></li>`).join('')));
  } });
}

export function openDaily(ctx, modals) {
  let list, head, row, foot, last = '';
  const upd = (s) => {
    const d = s.daily, key = JSON.stringify(d); if (key === last || !list) return; last = key;
    txt(head, !d.set ? (d.streak ? t(`${d.streak} gündür aksatmadın. Üçünü de bitir, seri sürsün`, `${d.streak}日連続。3つともクリアして続けよう`) : t('Üçünü de bitir, seriyi başlat', '3つともクリアして連続記録を始めよう'))
      : t(`Bugünlük bitti, ${d.streak} günlük seri güvende. İstersen ek görevlerle devam et`, `今日の分は完了、${d.streak}日連続です。もっと遊ぶなら追加ミッションをどうぞ`));
    list.innerHTML = d.tasks.map((q) => `<li class="${q.done ? 'done' : ''}"><span class="a-ic">${icon(q.done ? 'check' : 'daily')}</span><div><b>${esc(q.text)}</b>${track(q.have / q.goal)}</div><span class="dy-n">${fmt(q.have)} / ${fmt(q.goal)}</span></li>`).join('');
    txt(foot, d.set ? t(`Bu üçü için: +${essence(d.reward)} Magma Özü`, `この3つで：マグマエッセンス+${essence(d.reward)}`) : t(`Üçü için: +${essence(d.reward)} Magma Özü`, `3つ全部で：マグマエッセンス+${essence(d.reward)}`));
    row.innerHTML = d.next.map((n, i) => `<li class="${i ? '' : 'now'}"><small>${i || d.set ? t(`${n.day}. gün`, `${n.day}日目`) : t('Bugün', '今日')}</small><b>+${essence(n.e)}</b>${icon('essence')}</li>`).join('') + '<li class="more" aria-hidden="true">…</li>';
  };
  modals.open({ id: 'daily', title: t('Günün görevleri', 'デイリーミッション'), ic: 'daily', cls: 'mid', build(b) {
    head = el('p', 'lead'); list = el('ul', 'ach dy'); foot = el('p', 'dy-f'); row = el('ul', 'dy-row'); b.append(head, list, foot, el('h3', 'st-h', t('Seri uzadıkça ödül büyür', '続けるほど報酬が大きくなる')), row, el('p', 'note', t('Her görev para da kazandırır. Bir gün atlarsan seri baştan başlar.', 'どのミッションもお金がもらえる。1日休むと連続は最初から。'))); upd(ctx.getState());
  }, update: upd });
}
