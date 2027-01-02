import { UPGRADES, TREE, SKILLS, LAW, lawsFit } from './config.js';
import { nodeOf } from './magma.js';
import { isRule } from './kurallar.js';

import { COUNT } from './atlas.js';
import { packDeep, readDeep } from './deep.js';
import { DAILY_IDS } from './daily.js';
import { offered } from './evren.js';

export const SAVE_VERSION = 1;
export const SAVE_KEY = 'lav-madencisi-3d';
const QUALITIES = ['auto', 'low', 'medium', 'high', 'ultra'];

export const defaultSettings = () => ({ quality: 'auto', music: 0.6, sfx: 0.8, shake: true, reducedMotion: false, auto: false, autoBuy: true });

export function blankSave() {
  return {
    v: SAVE_VERSION, t: 0, money: 0, essence: 0, runs: 0, layer: 0, remaining: 1, cleared: false, won: false,
    up: Object.fromEntries(UPGRADES.map(u => [u.id, 0])),
    tree: Object.fromEntries(TREE.map(u => [u.id, 0])),
    cd: Object.fromEntries(SKILLS.map(s => [s.id, 0])),
    rules: {}, // how often each rule of a volcano was picked (kurallar.js); a save without it starts every rule at its first strength
    mutator: null, pendingMut: null, runEarned: 0, runTime: 0, anger: 0, bestLayer: 0, vent: 0, bestWin: 0,
    ach: [], life: {}, settings: defaultSettings(), tut: 0, daily: { d: '', t: [], streak: 0, last: '', n: 0 }, relics: [],
    deep: '', // the museum below layer 100, see packDeep in deep.js
    big: null, // amounts past 1e250: { u, m, r } money and earnings of the run in units of 10^u, { e, s } essence in units of 10^e. The plain fields then hold the closest number a double can, for older copies of the game
    // the universe: n Süpernovas so far, u = the number of this universe (its sky and name), dust = log10 of the stardust, lg = log10 of what this universe earned before the present run, from = the record when it began, best = its own record, laws, pick = the three pairs of laws still to choose from.
    // bestLayer stays the record of all universes. A save without this is in the first universe
    nova: { n: 0, u: 0, dust: 0, lg: 0, from: 0, best: 0, laws: [], pick: null },
    ult: 0, form: -1, seen: false, // 2.0: charge of the Lava Tornado, the form of the machine last shown (-1: none yet), whether the opening scene has played
  };
}

const num = (v, d, lo = 0, hi = 1e300) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const int = (v, d, lo, hi) => Math.floor(num(v, d, lo, hi));
const MANY = 1e9, DEEPEST = 1e9; // levels and layers: no game gets there, but a broken save must not either
const exp = v => 3 * Math.floor(num(v, 0, 0, 1e12) / 3);
const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

// Whatever comes in, a valid save comes out. Returns null when the input is not a save at all.
export function sanitize(raw) {
  if (typeof raw === 'string') { try { raw = JSON.parse(raw); } catch { return null; } }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || typeof raw.v !== 'number' || raw.v > SAVE_VERSION) return null;
  const s = blankSave();
  s.t = num(raw.t, 0);
  s.money = num(raw.money, 0);
  s.essence = int(raw.essence, 0);
  s.runs = int(raw.runs, 0, 0, 1e12);
  s.layer = int(raw.layer, 0, 0, DEEPEST);
  s.remaining = num(raw.remaining, 1, 0, 1);
  s.cleared = raw.cleared === true;
  s.won = raw.won === true;
  const up = obj(raw.up), tree = obj(raw.tree), cd = obj(raw.cd), life = obj(raw.life), set = obj(raw.settings);
  for (const u of UPGRADES) s.up[u.id] = int(up[u.id], 0, 0, MANY);
  for (const u of TREE) s.tree[u.id] = int(tree[u.id], 0, 0, MANY);
  for (const id of Object.keys(tree)) if (nodeOf(id) && int(tree[id], 0, 0, MANY) > 0) s.tree[id] = int(tree[id], 0, 0, MANY);
  for (const k of SKILLS) s.cd[k.id] = num(cd[k.id], 0, 0, k.cooldown);
  s.mutator = isRule(raw.mutator) ? raw.mutator : null;
  const had = obj(raw.rules); for (const id of Object.keys(had)) if (isRule(id) && int(had[id], 0, 0, MANY) > 0) s.rules[id] = int(had[id], 0, 0, MANY);
  if (s.mutator) s.rules[s.mutator] ||= 1;
  if (Array.isArray(raw.pendingMut)) {
    const p = [...new Set(raw.pendingMut)].filter(isRule).slice(0, 3);
    if (p.length) s.pendingMut = p;
  }
  s.runEarned = num(raw.runEarned, 0);
  const b = obj(raw.big); if (exp(b.u) || exp(b.e)) s.big = { u: exp(b.u), m: num(b.m, 0), r: num(b.r, 0), e: exp(b.e), s: num(b.s, 0) };
  s.runTime = num(raw.runTime, 0);
  s.anger = num(raw.anger, 0, 0, 0.95);
  s.bestLayer = Math.max(s.layer, int(raw.bestLayer, 0, 0, DEEPEST));
  const nv = obj(raw.nova), N = s.nova, pair = p => Array.isArray(p) && p.length === 2 && p.every(id => typeof id === 'string' && Object.hasOwn(LAW, id)) && lawsFit(p[0], p[1]);
  N.n = int(nv.n, 0, 0, MANY); N.best = s.bestLayer;
  if (N.n) {
    N.dust = num(nv.dust, 0, 0, 1e15); N.lg = num(nv.lg, 0, 0, 1e15); N.from = int(nv.from, s.bestLayer, 0, s.bestLayer); N.best = int(nv.best, s.layer, s.layer, s.bestLayer);
    if (pair(nv.laws)) N.laws = [...nv.laws]; if (Array.isArray(nv.pick) && nv.pick.length === 3 && nv.pick.every(pair)) { N.pick = nv.pick.map(p => [...p]); N.laws = []; }
    N.u = int(nv.u, 0, 0, MANY) || (N.pick ? 0 : offered(N.n)[0]);
  }
  s.vent = Math.min(N.best, int(raw.vent, N.best, 0, DEEPEST)); // the record at the last eruption; saves from before the pressure start without any
  s.bestWin = num(raw.bestWin, 0);
  if (Array.isArray(raw.ach)) s.ach = [...new Set(raw.ach.filter(a => typeof a === 'string'))].slice(0, 1024);
  if (Array.isArray(raw.relics)) s.relics = [...new Set(raw.relics.filter(i => Number.isInteger(i) && i >= 0 && i < COUNT))].sort((a, b) => a - b);
  if (typeof raw.deep === 'string') s.deep = packDeep(readDeep(raw.deep.slice(0, 1e6), s.bestLayer));
  for (const k of Object.keys(life).slice(0, 256)) s.life[k] = num(life[k], 0);
  if (QUALITIES.includes(set.quality)) s.settings.quality = set.quality;
  s.settings.music = num(set.music, s.settings.music, 0, 1);
  s.settings.sfx = num(set.sfx, s.settings.sfx, 0, 1);
  if (typeof set.shake === 'boolean') s.settings.shake = set.shake;
  for (const k of ['reducedMotion', 'auto', 'autoBuy']) if (typeof set[k] === 'boolean') s.settings[k] = set[k];
  s.tut = int(raw.tut, 0, 0, 99);
  s.ult = num(raw.ult, 0, 0, 1); s.form = int(raw.form, -1, -1, MANY); s.seen = raw.seen === true;
  const dl = obj(raw.daily), day = v => (typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) ? v : '');
  const tasks = (Array.isArray(dl.t) ? dl.t : []).map(obj).filter(t => typeof t.id === 'string' && DAILY_IDS.includes(t.id)).slice(0, 3).map(t => ({ id: t.id, goal: int(t.goal, 1, 1, 1e12), base: num(t.base, 0), done: t.done === true }));
  if (tasks.length === 3) s.daily = { d: day(dl.d), t: tasks, streak: int(dl.streak, 0, 0, MANY), last: day(dl.last), n: int(dl.n, 0, 0, 1e4) };
  return s;
}

const store = () => { try { return globalThis.localStorage || null; } catch { return null; } };

export function readSave() {
  try { return sanitize(store()?.getItem(SAVE_KEY) ?? null); } catch { return null; }
}
export function writeSave(data) {
  try { store()?.setItem(SAVE_KEY, JSON.stringify(data)); return true; } catch { return false; }
}
export function clearSave() { try { store()?.removeItem(SAVE_KEY); } catch { /* storage blocked */ } }

// ---------- save code: carries progress to another browser or site ----------
const sum = t => { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 0x01000193); return (h >>> 0).toString(36); };
export function encodeSave(data) {
  const { settings, ...rest } = data, body = btoa(JSON.stringify(rest)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); // plain ASCII: ids and numbers only
  return `LM1.${body}.${sum(body)}`;
}
// null when the text is not a whole, unchanged code
export function decodeSave(text) {
  const m = /LM1\.([\w-]+)\.([0-9a-z]+)/.exec(String(text ?? '').replace(/\s+/g, '')); if (!m || sum(m[1]) !== m[2]) return null;
  try { return sanitize(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch { return null; }
}
