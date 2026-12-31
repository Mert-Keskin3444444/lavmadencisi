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
const parse = s => { s.progs = s.progs.map(p => p.split(' ').map(k => s.chords[k])); return s; };
STYLES.forEach(parse);
const LEADS = { copper: ['kalimba', 'orbell'], gold: ['marimba', 'kalimba'], diamond: ['celesta', 'orbell'], obsidian: ['koto', 'kalimba'], heart: ['orbell', 'marimba'] };
for (const s of STYLES) s.leads = LEADS[s.id];

// other scales, used by some regions and by the guardians. pent = the notes melodies may use, sweet = those that may ring together in the effects
const MODES = {
  hicaz: parse({ sweet: [0, 4, 7, 10], pent: [0, 1, 4, 5, 7, 8, 10], minor: false, chords: { I: [0, 4, 7], bII: [1, 5, 8, 0], iv: [5, 8, 0], bvii: [10, 1, 5], VI: [8, 0, 4] }, progs: ['I bII I bvii', 'I iv bII I', 'iv I bII I', 'I I bvii bII', 'VI bII iv I'] }),
  poison: parse({ sweet: [0, 3, 5, 7, 10], pent: [0, 3, 5, 6, 7, 10], minor: true, chords: { i: [0, 3, 7, 10], IV: [5, 9, 0, 3], bII: [1, 5, 8, 0], bV: [6, 10, 1, 5], VI: [8, 0, 3, 7] }, progs: ['i IV i bV', 'i bII IV i', 'VI bV i IV', 'i VI bII i'] }),
  lydian: parse({ sweet: [0, 2, 4, 7, 9], pent: [0, 2, 4, 6, 7, 9, 11], minor: false, chords: { I: [0, 4, 7, 11, 2], II: [2, 6, 9, 0], vi: [9, 0, 4, 7], iii: [4, 7, 11, 2], V: [7, 11, 2, 6] }, progs: ['I II I iii', 'vi II I V', 'I V vi II', 'iii II I I', 'I iii II vi'] }),
  march: parse({ sweet: [0, 3, 5, 7, 10], pent: [0, 2, 3, 5, 7, 8, 10], minor: true, chords: { i: [0, 3, 7, 2], VI: [8, 0, 3, 7], VII: [10, 2, 5], iv: [5, 8, 0], V: [7, 11, 2] }, progs: ['i VI VII i', 'i iv VI V', 'VI VII i i', 'i VII VI V', 'iv i VI V'] }),
  last: parse({ sweet: [0, 3, 7], pent: [0, 2, 3, 6, 7, 8, 11], minor: true, chords: { i: [0, 3, 7, 2], V: [7, 11, 2], VI: [8, 0, 3, 7], sh: [6, 8, 0, 3], II: [2, 6, 8, 0] }, progs: ['i VI i V', 'i sh VI V', 'VI V i II', 'i II V i'] }),
  phryg: parse({ sweet: [0, 3, 5, 7, 10], pent: [0, 1, 3, 5, 7, 8, 10], minor: true, chords: { i: [0, 3, 7], bII: [1, 5, 8], VI: [8, 0, 3], bvii: [10, 1, 5], V: [7, 11, 2] }, progs: ['i i bII i'] }),
};
// what a region of ten layers does to the five styles; perc = who joins the drums
const REGIONS = [
  { perc: '' },
  { perc: 'ice', tempo: 0.95, pad: 'padGlass', arp: 'celesta', leads: ['celesta', 'orbell'], send: 0.12 },
  { perc: 'metal', tempo: 1.07, swing: 0, bass: 'bassGrit', arp: 'marimba', leads: ['marimba', 'koto'] },
  { perc: 'wood', tempo: 0.98, mode: 'poison', pad: 'padDark', arp: 'marimba', leads: ['marimba', 'kalimba'] },
  { perc: 'darbuka', mode: 'hicaz', swing: 0.04, pad: 'padWarm', arp: 'saz', leads: ['saz', 'ney'], half: false },
  { perc: 'deep', tempo: 0.93, half: true, pad: 'padDark', arp: 'kalimba', leads: ['kalimba', 'orbell'], send: 0.14 },
  { perc: 'ice', tempo: 1.02, mode: 'lydian', pad: 'padGlass', arp: 'koto', leads: ['celesta', 'koto'], send: 0.1 },
  { perc: 'march', tempo: 1.1, mode: 'march', swing: 0, half: false, bass: 'bassGrit', arp: 'koto', leads: ['koto', 'orbell'] },
  { perc: 'soft', tempo: 0.88, half: true, pad: 'padChoir', arp: 'celesta', leads: ['orbell', 'celesta'], send: 0.2 },
  { perc: 'march', tempo: 1.02, mode: 'last', pad: 'padChoir', bass: 'bassGrit', arp: 'koto', leads: ['saz', 'orbell'], send: 0.08 },
];
// guardians: their scale, tempo, theme and the figure the strings keep repeating (scale degrees)
const FOES = [['phryg', 126, 0, 0], ['last', 120, 3, 2], ['phryg', 130, 2, 1], ['last', 124, 1, 3], ['hicaz', 128, 1, 0], ['phryg', 116, 3, 3], ['last', 128, 0, 2], ['hicaz', 134, 2, 1], ['phryg', 118, 1, 2], ['hicaz', 132, 0, 1]];

export function createTheory() {
  const made = new Map();
  const pick = () => {
    const k = th.layer + 5 * th.region + (th.foe ? 100 : 0); let s = made.get(k); if (s) return s;
    const b = STYLES[th.layer], r = REGIONS[th.region];
    if (th.foe) { const [mode, bpm, theme, figure] = FOES[th.region]; s = { ...b, ...MODES[mode], id: 'foe', mode, bpm, theme, figure, swing: 0, half: false, send: 0.3, leads: ['horn'], perc: 'foe', hicaz: mode === 'hicaz' }; }
    else { s = { ...b, ...r, send: b.send + (r.send || 0), bpm: b.bpm * (r.tempo || 1) }; if (r.mode) Object.assign(s, MODES[r.mode], { hicaz: r.mode === 'hicaz' }); }
    s.lead = s.leads[0]; made.set(k, s); return s;
  };
  const th = {
    layer: 0, region: 0, foe: false, style: STYLES[0], trans: 0,
    root() { return th.style.key + th.trans; },
    // nearest scale tone (midi) to a wanted semitone offset above base root
    snap(semi, sweet) { const o = Math.floor(semi / 12), x = semi - o * 12, P = sweet ? th.style.sweet || th.style.pent : th.style.pent; let b = 0, bd = 99; for (let i = 0; i <= P.length; i++) { const p = i < P.length ? P[i] : 12, d = Math.abs(p - x); if (d < bd) { bd = d; b = p; } } return o * 12 + b; },
    // scale degree -> semitones, any integer
    deg(d, sweet) { const P = sweet ? th.style.sweet || th.style.pent : th.style.pent, n = P.length, o = Math.floor(d / n); return P[d - o * n] + 12 * o; },
    // root in the octave starting at `from`
    base(from) { return from + ((th.root() - from) % 12 + 12) % 12; },
    set(i, region = th.region) { th.layer = i; th.region = region; th.style = pick(); },
    fight(on) { th.foe = on; th.style = pick(); },
  };
  th.style = pick();
  return th;
}
