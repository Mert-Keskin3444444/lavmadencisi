import { LAYERS, UPGRADES, TREE, MUTATORS, SKILLS } from './config.js';

export const SAVE_VERSION = 1;
export const SAVE_KEY = 'lav-madencisi-3d';
const QUALITIES = ['auto', 'low', 'medium', 'high', 'ultra'];

export const defaultSettings = () => ({ quality: 'auto', music: 0.6, sfx: 0.8, shake: true, reducedMotion: false });

export function blankSave() {
  return {
    v: SAVE_VERSION, t: 0, money: 0, essence: 0, runs: 0, layer: 0, remaining: 1, cleared: false, won: false,
    up: Object.fromEntries(UPGRADES.map(u => [u.id, 0])),
    tree: Object.fromEntries(TREE.map(u => [u.id, 0])),
    cd: Object.fromEntries(SKILLS.map(s => [s.id, 0])),
    mutator: null, pendingMut: null, runEarned: 0, runTime: 0, anger: 0, bestLayer: 0, bestWin: 0,
    ach: [], life: {}, settings: defaultSettings(), tut: 0,
  };
}

const num = (v, d, lo = 0, hi = 1e300) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const int = (v, d, lo, hi) => Math.floor(num(v, d, lo, hi));
const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

// Whatever comes in, a valid save comes out. Returns null when the input is not a save at all.
export function sanitize(raw) {
  if (typeof raw === 'string') { try { raw = JSON.parse(raw); } catch { return null; } }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || typeof raw.v !== 'number' || raw.v > SAVE_VERSION) return null;
  const s = blankSave();
  s.t = num(raw.t, 0);
  s.money = num(raw.money, 0);
  s.essence = int(raw.essence, 0);
  s.runs = int(raw.runs, 0, 0, 1e6);
  s.layer = int(raw.layer, 0, 0, LAYERS.length - 1);
  s.remaining = num(raw.remaining, 1, 0, 1);
  s.cleared = raw.cleared === true;
  s.won = raw.won === true;
  const up = obj(raw.up), tree = obj(raw.tree), cd = obj(raw.cd), life = obj(raw.life), set = obj(raw.settings);
  for (const u of UPGRADES) s.up[u.id] = int(up[u.id], 0, 0, u.max);
  for (const u of TREE) s.tree[u.id] = int(tree[u.id], 0, 0, u.max);
  for (const k of SKILLS) s.cd[k.id] = num(cd[k.id], 0, 0, k.cooldown);
  s.mutator = MUTATORS.some(m => m.id === raw.mutator) ? raw.mutator : null;
  if (Array.isArray(raw.pendingMut)) {
    const p = [...new Set(raw.pendingMut)].filter(id => MUTATORS.some(m => m.id === id)).slice(0, 3);
    if (p.length) s.pendingMut = p;
  }
  s.runEarned = num(raw.runEarned, 0);
  s.runTime = num(raw.runTime, 0);
  s.anger = num(raw.anger, 0, 0, 0.95);
  s.bestLayer = Math.max(s.layer, int(raw.bestLayer, 0, 0, LAYERS.length - 1));
  s.bestWin = num(raw.bestWin, 0);
  if (Array.isArray(raw.ach)) s.ach = [...new Set(raw.ach.filter(a => typeof a === 'string'))].slice(0, 64);
  for (const k of Object.keys(life).slice(0, 64)) s.life[k] = num(life[k], 0);
  if (QUALITIES.includes(set.quality)) s.settings.quality = set.quality;
  s.settings.music = num(set.music, s.settings.music, 0, 1);
  s.settings.sfx = num(set.sfx, s.settings.sfx, 0, 1);
  if (typeof set.shake === 'boolean') s.settings.shake = set.shake;
  if (typeof set.reducedMotion === 'boolean') s.settings.reducedMotion = set.reducedMotion;
  s.tut = int(raw.tut, 0, 0, 99);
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
