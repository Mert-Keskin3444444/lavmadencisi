// Hand-cut letterforms: [width, outline, hole?] on a 100-high box.
const G = {
  L: [68, 'M1 1L33 -2 31 66 67 63 63 101 -2 100Z'],
  A: [96, 'M31 -1L64 1 97 101 62 99 57 83 38 84 33 101 -2 99Z', 'M47 28L40 58 55 57Z'],
  V: [98, 'M-2 1L34 -2 49 55 64 -1 99 2 66 101 32 100Z'],
  R: [80, 'M0 0L50 -2 74 14 78 38 66 57 82 99 47 101 37 68 32 68 32 101 -1 99Z', 'M32 27L45 27 47 41 32 43Z'],
  M: [110, 'M-1 100L4 1 37 -2 55 36 73 -1 105 1 111 100 78 101 75 52 62 78 48 78 35 52 33 101Z'],
  D: [84, 'M0 0L48 -1 76 14 86 37 84 66 73 88 45 101 -1 99Z', 'M31 28L43 28 53 39 52 62 42 72 30 72Z'],
  E: [66, 'M0 1L65 -2 62 27 31 28 31 37 57 36 55 63 31 63 31 72 67 70 64 101 -1 100Z'],
  N: [90, 'M-1 100L1 -1 32 0 59 46 58 1 90 -2 91 101 60 99 31 54 31 101Z'],
  C: [80, 'M46 -2L70 4 82 18 65 38 47 28 35 34 30 50 35 66 47 72 66 62 82 84 66 97 45 102 17 92 1 67 -1 35 16 9Z'],
  I: [34, 'M1 -1L34 1 33 101 -1 99Z'],
  S: [74, 'M42 -2L62 2 73 11 61 34 42 26 32 31 36 38 58 45 72 59 71 79 58 95 35 102 13 98 0 88 11 65 30 74 42 72 39 64 17 57 3 44 3 23 16 6Z'],
};
const GEM = 'M17 -42L36 -30 17 -9 -2 -30Z';

function line(word, x, y, k, gap, bend) {
  const total = [...word].reduce((s, c) => s + G[c === 'İ' ? 'I' : c][0] + gap, -gap) * k;
  let cx = x - total / 2;
  const out = [];
  [...word].forEach((c, i) => {
    const g = c === 'İ' ? 'I' : c, w = G[g][0] * k, u = (cx + w / 2 - x) / (total / 2);
    const rot = u * bend + (i % 2 ? 1.1 : -1.1);
    out.push({ g, dot: c === 'İ', t: `translate(${cx.toFixed(1)} ${(y + u * u * bend * 2.2).toFixed(1)}) rotate(${rot.toFixed(2)} ${(w / 2).toFixed(1)} ${50 * k}) scale(${k})` });
    cx += w + gap * k;
  });
  return out;
}

const first = () => line('LAVA', 400, 100, 1.54, 5, 3.2);
// the lava word alone, white hot: laid over the logo and faded in and out
export const logoHeat = () => `<svg class="ti-heat" viewBox="0 0 800 440" aria-hidden="true"><g fill="#ffd84a">${first().map((l) => `<g transform="${l.t}"><use href="#lg-${l.g}"/></g>`).join('')}</g></svg>`;
export function logoSVG() {
  const top = first(), low = line('MİNER', 408, 300, 1.12, 16, 3.2);
  const use = (ls, extra = '') => ls.map((l) => `<g transform="${l.t}"><use href="#lg-${l.g}"/>${l.dot ? `<path d="${GEM}"/>` : ''}${extra}</g>`).join('');
  const solid = (ls) => ls.map((l) => `<g transform="${l.t}"><use href="#lg-${l.g}o"/>${l.dot ? `<path d="${GEM}"/>` : ''}</g>`).join('');
  const face = (ls, fill, cut) => ls.map((l, i) => `<g transform="${l.t}"><use href="#lg-${l.g}" fill="${fill}"/><g clip-path="url(#lgc-${l.g})">${cut(l, i)}</g>${l.dot ? `<path d="${GEM}" fill="${i > 6 ? '#ff3f7e' : '#46d8ff'}"/><path d="M17 -42L36 -30 26 -30 17 -36 8 -30 -2 -30Z" fill="#fff" opacity=".75"/><path d="M8 -30H26L17 -9Z" fill="#fff" opacity=".28"/>` : ''}</g>`).join('');
  const lavaCut = (l, i) => `<path d="M-10 -10H120V${22 + i * 5}L88 30 70 19 48 36 27 22 -10 38Z" fill="#fff" opacity=".34"/><path d="M-10 74L18 63 34 78 58 66 80 82 120 64V120H-10Z" fill="#b3101c" opacity=".42"/><path d="M-10 88L22 80 44 94 70 82 120 92V120H-10Z" fill="#6d0820" opacity=".45"/>`;
  const boneCut = (l, i) => `<path d="M-10 -10H130V${34 + (i % 3) * 7}L84 42 58 30 30 48 -10 36Z" fill="#fff" opacity=".6"/><path d="M-10 ${70 + (i % 2) * 6}L30 78 62 66 96 80 130 70V120H-10Z" fill="#d9731f" opacity=".5"/><path d="M-10 92L40 86 80 95 130 88V120H-10Z" fill="#8e2c1c" opacity=".5"/>`;
  const drip = (x, y, w, h) => `M${x} ${y}c${w * 0.2} 6 ${w * 0.17} ${h * 0.3} ${w * 0.17} ${h * 0.62}a${w * 0.33} ${w * 0.36} 0 0 0 ${w * 0.66} 0c0 -${h * 0.32} 0 -${h * 0.56} ${w * 0.17} -${h * 0.62}`;
  const drips = [drip(166, 246, 34, 40), drip(212, 247, 24, 22), drip(330, 246, 26, 30), drip(478, 246, 36, 44)];
  const crystal = (x, y, r, k, a, b, c) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})" stroke="#16060f" stroke-width="7" stroke-linejoin="round"><path d="M-18 0L-20 -70 0 -104 19 -72 17 0Z" fill="${a}"/><g stroke="none"><path d="M-18 0L-20 -70 0 -104 -3 -62 -5 0Z" fill="${b}"/><path d="M0 -104L19 -72 -3 -62Z" fill="${c}"/></g></g>`;
  return `<svg class="logo" viewBox="0 0 800 440" role="img" aria-label="Lava Miner">
<defs>
${Object.entries(G).map(([k, g]) => `<path id="lg-${k}" d="${g[1]}${g[2] || ''}" fill-rule="evenodd"/><path id="lg-${k}o" d="${g[1]}"/><clipPath id="lgc-${k}"><path d="${g[1]}${g[2] || ''}" clip-rule="evenodd"/></clipPath>`).join('')}
<linearGradient id="lgLava" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2a4"/><stop offset=".3" stop-color="#ffcf33"/><stop offset=".62" stop-color="#ff8416"/><stop offset="1" stop-color="#ee2e18"/></linearGradient>
<linearGradient id="lgBone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset=".55" stop-color="#ffe3a6"/><stop offset="1" stop-color="#f2a043"/></linearGradient>
<linearGradient id="lgDrip" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b3201e"/><stop offset=".5" stop-color="#e8391a"/><stop offset="1" stop-color="#ff8a24"/></linearGradient>
</defs>
<g>${crystal(716, 290, 24, 1.12, '#2fa9ea', '#8ff0ff', '#e8fdff')}${crystal(688, 290, 7, 1.75, '#3dc4f7', '#9bf3ff', '#f0feff')}${crystal(660, 290, -14, 1.05, '#2f8fe0', '#7fe0ff', '#d6faff')}</g>
<g transform="translate(96 176) rotate(-20)" stroke="#16060f" stroke-width="9" stroke-linejoin="round"><path d="M-9 -84L10 -84 13 122 -11 122Z" fill="#a85a2a"/><path d="M-9 -84H-1V122H-11Z" fill="#d98440" stroke="none"/><path d="M-98 -62C-62 -112 -22 -112 -16 -112H16C22 -112 62 -112 98 -62 62 -84 40 -84 18 -80H-18C-40 -84 -62 -84 -98 -62Z" fill="#c4cbe4"/><path d="M-98 -62C-62 -112 -22 -112 -16 -112H16C22 -112 62 -112 98 -62 60 -98 -60 -98 -98 -62Z" fill="#fff" stroke="none"/><rect x="-19" y="-117" width="38" height="42" rx="7" fill="#ffb52e"/><path d="M-13 -111H-3V-81H-13Z" fill="#ffe692" stroke="none"/></g>
<g fill="#16060f" stroke="#16060f" stroke-linejoin="round"><g stroke-width="34">${solid(low)}</g><g transform="translate(0 13)" stroke-width="34">${solid(low)}</g><g stroke-width="21">${solid(top)}</g><g transform="translate(0 14)" stroke-width="21">${solid(top)}</g></g>
<g fill="#8e2418" stroke="#8e2418" stroke-linejoin="round" transform="translate(0 9)"><g stroke-width="12">${use(low)}</g></g>
<g fill="#ffb23c" stroke="#ffb23c" stroke-linejoin="round"><g stroke-width="5">${use(low)}</g></g>
${face(low, 'url(#lgBone)', boneCut)}
<g fill="#7d0f1c" stroke="#7d0f1c" stroke-linejoin="round" transform="translate(0 10)"><g stroke-width="8">${use(top)}</g></g>
<g stroke="#16060f" stroke-width="11" stroke-linejoin="round">${drips.map((d) => `<path d="${d}"/>`).join('')}</g>
<g fill="#ffe27a" stroke="#ffe27a" stroke-linejoin="round"><g stroke-width="4.2">${use(top)}</g></g>
${face(top, 'url(#lgLava)', lavaCut)}
<g fill="url(#lgDrip)" stroke="#ffe27a" stroke-width="4" stroke-linecap="round">${drips.map((d) => `<path d="${d}"/>`).join('')}</g>
</svg>`;
}

// "2.0" cut from the same stone, for the arrival shot and the badge on the title screen.
const N = [
  ['M4 30L26 3 56 -2 80 12 85 36 70 57 48 71 87 70 84 102 1 100 -1 74 40 47 49 35 41 26 31 28 25 42Z', '', 0],
  ['M1 70L31 68 33 101 -1 102Z', '', 98],
  ['M42 -2L70 5 86 28 87 66 72 93 45 102 17 95 1 71 -1 33 15 7Z', 'M43 25L32 34 31 64 42 75 54 66 55 35Z', 142],
];
export function twoSVG(id = 'n2') {
  const g = (fn) => N.map(([d, h, x], i) => `<g transform="translate(${34 + x} 34) rotate(${[-3, 0, 3][i]} 42 50)">${fn(d, h, i)}</g>`).join('');
  return `<svg class="two0" viewBox="0 0 298 176" aria-hidden="true"><defs><linearGradient id="${id}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffbd6"/><stop offset=".3" stop-color="#ffd640"/><stop offset=".62" stop-color="#ff8416"/><stop offset="1" stop-color="#e8281a"/></linearGradient>${N.map(([d, h], i) => `<clipPath id="${id}c${i}"><path d="${d}${h}" clip-rule="evenodd"/></clipPath>`).join('')}</defs>
<g fill="#16060f" stroke="#16060f" stroke-width="30" stroke-linejoin="round">${g((d) => `<path d="${d}"/>`)}<g transform="translate(0 12)">${g((d) => `<path d="${d}"/>`)}</g></g>
<g fill="#7d0f1c" stroke="#7d0f1c" stroke-width="13" stroke-linejoin="round" transform="translate(0 10)">${g((d, h) => `<path d="${d}${h}" fill-rule="evenodd"/>`)}</g>
<g fill="#ffe98a" stroke="#ffe98a" stroke-width="9" stroke-linejoin="round">${g((d, h) => `<path d="${d}${h}" fill-rule="evenodd"/>`)}</g>
${g((d, h, i) => `<path d="${d}${h}" fill="url(#${id}a)" fill-rule="evenodd"/><g clip-path="url(#${id}c${i})"><path d="M-10 -10H120V${26 + i * 5}L88 34 66 20 46 38 26 24 -10 42Z" fill="#fff" opacity=".42"/><path d="M-10 78L18 66 36 80 58 68 80 84 120 66V120H-10Z" fill="#b3101c" opacity=".5"/></g>`)}
</svg>`;
}
