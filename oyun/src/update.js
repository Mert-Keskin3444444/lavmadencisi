// Live updates: notices that a new version was published, downloads it while the player keeps playing,
// then saves, reopens the game at a calm moment and goes on from the same spot.
// surum.json (written by tools/surum.mjs) lists every file with its hash, so a half-published or stale copy is never used.
import { ours } from './stats.js';
import { VERSION, newsLang } from './news.js';
const KEY = 'lm-guncel', LIST = new URL('../surum.json', import.meta.url), ROOT = new URL('../', import.meta.url);
const flag = /[?&]guncel(?:=([\d.]+))?/.exec(location.search), EVERY = (Number(flag?.[1]) || 30) * 1000;
const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch { return {}; } };
const write = v => { try { sessionStorage.setItem(KEY, JSON.stringify(v)); return true; } catch { return false; } };

// Did this page open because of an update, in the middle of a game? True only once: a later reload by hand starts at the title.
export function resumed() {
  const r = read(); if (!r.play) return false;
  write({ v: r.v }); return Date.now() - r.at < 120000;
}

const url = f => (f === 'index.html' ? location.href.split('#')[0] : new URL(f, ROOT).href); // the page may be open as "oyun/" too
async function same(f, hash, cache) {
  const r = await fetch(url(f), { cache }); if (!r.ok) return false;
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', await r.arrayBuffer()));
  return [...h.subarray(0, 8)].map(b => b.toString(16).padStart(2, '0')).join('') === hash;
}
const all = async (files, cache) => (await Promise.all(files.map(([f, h]) => same(f, h, cache)))).every(Boolean);

// ready(waited ms): may the game close now?   save(): store the progress, true only when it is really stored
// playing(): past the title screen?           leaving(): the lava screen is rising, hold the game
// calm(): little motion wanted?
export function startUpdates({ ready, save, playing, leaving, calm }) {
  if (!(ours() || flag) || window.PORTAL || !globalThis.crypto?.subtle) return;
  let base = null, next = null, news = [], since = 0, busy = false, gone = false;

  // The browser may have opened this page from old cached files, so what runs is measured, not assumed.
  async function running(m) {
    if (read().v === m.v) return m.v; // already reopened for this version: never twice
    const used = new Set(performance.getEntriesByType('resource').map(e => e.name.split('?')[0]));
    return await all(Object.entries(m.files).filter(([f]) => f === 'index.html' || used.has(url(f))), 'force-cache') ? m.v : 'old';
  }
  async function look() {
    if (busy || gone || document.hidden) return; busy = true;
    try {
      const r = await fetch(`${LIST}?${Date.now()}`, { cache: 'no-store' }); if (!r.ok) return;
      const m = await r.json(); if (typeof m?.v !== 'string' || !m.files) return;
      base ??= await running(m);
      if (m.v === base) next = null;
      else if (m.v !== next) { next = null; if (await all(Object.entries(m.files), 'no-cache')) { news = await fresh(); next = m.v; since = performance.now(); } } // else: not everywhere yet, the next look tries again
    } catch { /* offline: the next look tries again */ } finally { busy = false; }
  }
  // what is new, read from the downloaded version; empty when only something small was fixed
  async function fresh() {
    let u = ''; try {
      u = URL.createObjectURL(await (await fetch(url('src/news.js'), { cache: 'force-cache' })).blob()); const n = await import(u);
      return n.VERSION === VERSION ? [] : n.NEWS[0][newsLang()].slice(0, 3).map(String);
    } catch { return []; } finally { URL.revokeObjectURL(u); }
  }
  function go() {
    const show = { head: 'YENİ SÜRÜM GELDİ!', list: news, calm: calm() };
    // no storage means a reload would lose the game: stay on this version
    if (!save() || !write({ v: next, play: playing(), at: Date.now(), show })) { gone = true; return; }
    gone = true; leaving();
    const box = document.createElement('div'); box.id = 'boot'; box.setAttribute('role', 'status');
    box.innerHTML = '<span id="bootText"></span><i><b></b></i>';
    try { window.__lmLava(box, show); box.classList.add('dip'); document.body.append(box); box.getBoundingClientRect(); setTimeout(() => box.classList.remove('dip'), show.calm ? 0 : 260); } catch { /* the update matters more than the show */ }
    setTimeout(() => location.reload(), show.calm ? 300 : 1250);
  }
  setTimeout(look, Math.min(3000, EVERY)); setInterval(look, EVERY);
  document.addEventListener('visibilitychange', look);
  setInterval(() => { if (next && !gone && !busy && ready(performance.now() - since)) go(); }, 400);
}
