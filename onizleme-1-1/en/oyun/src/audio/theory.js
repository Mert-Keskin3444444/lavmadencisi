// Shared harmony: the music and the pitched effects always agree on the key.
export const STYLES = [
  { id: 'copper', key: 50, bpm: 92, swing: 0.17, pent: [0, 3, 5, 7, 10], lead: 'kalimba', arp: 'marimba', pad: 'padWarm', bass: 'bassSoft', send: 0.34, minor: true, half: false,
    chords: { i: [0, 3, 7, 10, 2], IV: [5, 9, 0, 3, 7], III: [3, 7, 10, 2], VII: [10, 2, 5, 9], v: [7, 10, 2, 5] },
    progs: ['i IV i III', 'III VII i v', 'i VII IV IV', 'v i III IV', 'i i IV VII'] },
  { id: 'gold', key: 53, bpm: 102, swing: 0.22, pent: [0, 2, 4, 7, 9], lead: 'marimba', arp: 'kalimba', pad: 'padGold', bass: 'bassSoft', send: 0.28, minor: false, half: false,
    chords: { I: [0, 4, 7, 11, 2], vi: [9, 0, 4, 7], ii: [2, 5, 9, 0, 4], IV: [5, 9, 0, 4], V: [7, 0, 2, 5], iii: [4, 7, 11, 2] },
    progs: ['I vi ii V', 'IV iii ii V', 'I IV vi V', 'IV V iii vi', 'I iii IV V'] },
  { id: 'diamond', key: 57, bpm: 80, swing: 0.06, pent: [0, 2, 4, 7, 9], lead: 'celesta', arp: 'celesta', pad: 'padGlass', bass: 'bassSoft', send: 0.62, minor: false, half: true,
    chords: { I: [0, 4, 7, 11, 2], II: [2, 6, 9, 11], vi: [9, 0, 4, 7], iii: [4, 7, 11, 2], V: [7, 11, 2, 6] },
    progs: ['I II I iii', 'vi II I I', 'iii vi II I', 'V II vi I', 'I V vi II'] },
  { id: 'obsidian', key: 48, bpm: 86, swing: 0.1, pent: [0, 3, 5, 7, 10], lead: 'koto', arp: 'koto', pad: 'padDark', bass: 'bassGrit', send: 0.42, minor: true, half: true,
    chords: { i: [0, 3, 7, 10, 2], VI: [8, 0, 3, 7], iv: [5, 8, 0, 3, 7], v: [7, 10, 2, 5], bII: [1, 5, 8, 0], III: [3, 7, 10, 2] },
    progs: ['i VI iv v', 'i i bII i', 'iv i VI VI', 'III VI iv bII', 'i v VI iv'] },
  { id: 'heart', key: 55, bpm: 108, swing: 0.05, pent: [0, 2, 4, 7, 9], lead: 'orbell', arp: 'kalimba', pad: 'padChoir', bass: 'bassGrit', send: 0.46, minor: false, half: false,
    chords: { I: [0, 4, 7, 2], vi: [9, 0, 4, 7, 11], IV: [5, 9, 0, 4, 7], V: [7, 11, 2, 9], iii: [4, 7, 11, 2], VII: [10, 2, 5, 9] },
    progs: ['vi IV I V', 'IV V vi I', 'vi iii IV VII', 'I iii IV V', 'IV I VII I'] },
];
for (const s of STYLES) s.progs = s.progs.map(p => p.split(' ').map(k => s.chords[k]));

export function createTheory() {
  const th = {
    layer: 0, style: STYLES[0], trans: 0,
    root() { return th.style.key + th.trans; },
    // nearest scale tone (midi) to a wanted semitone offset above base root
    snap(semi) { const o = Math.floor(semi / 12), x = semi - o * 12, P = th.style.pent; let b = 0, bd = 99; for (let i = 0; i <= P.length; i++) { const p = i < P.length ? P[i] : 12, d = Math.abs(p - x); if (d < bd) { bd = d; b = p; } } return o * 12 + b; },
    // scale degree -> semitones, any integer
    deg(d) { const P = th.style.pent, n = P.length, o = Math.floor(d / n); return P[d - o * n] + 12 * o; },
    // root in the octave starting at `from`
    base(from) { return from + ((th.root() - from) % 12 + 12) % 12; },
    set(i) { th.layer = i; th.style = STYLES[i]; },
  };
  return th;
}
