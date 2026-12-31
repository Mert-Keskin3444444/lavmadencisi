// Carries players from the old address to the new one together with their progress: a browser keeps saves per address.
// Old address: when the new one answers, the page opens there and hands the save over behind the "#", which never reaches a server.
// New address: takes the save in before the game reads it. The old copy stays where it was.
// Runs first in <head>, on its own, in old browsers too. The new address is written here by tools/adres.mjs; while it is empty nothing happens.
(function () {
  var OLD = 'mert-keskin3444444.github.io', ROOT = '/lavmadencisi/', NEW = 'lavaminer.com.tr';
  var SAVE = 'lav-madencisi-3d', TAG = '#tasi=', LAST = 'lm-gelen', here = location.hostname;
  var KEYS = [SAVE, 'lav-madencisi-rank', 'lm-surum', 'lm-gorus', 'lm-sure', 'lm-sayac-z', 'lm-sayac-o', 'lm-panel'];
  if (!NEW || (here !== OLD && here !== NEW)) return;

  // is the game really there, over https? A missing certificate, a parked page or no network all count as no
  function there(yes) {
    var off = window.AbortController && new AbortController(), late = false;
    var clock = setTimeout(function () { late = true; if (off) off.abort(); }, 2500);
    fetch('https://' + NEW + '/oyun/surum.json', { cache: 'no-store', credentials: 'omit', signal: off ? off.signal : undefined })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (m) { clearTimeout(clock); if (!late && m && m.v && m.files) yes(); }).catch(function () {});
  }
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  if (here === OLD) {
    // inside another site the game stays: a browser would not let the save through there
    if (window.top !== window || location.pathname.indexOf(ROOT) || !window.fetch || /[?&]eski\b/.test(location.search)) return;
    // reopened by a live update in the middle of a game: next time
    try { if (JSON.parse(sessionStorage.getItem('lm-guncel')).play) return; } catch (e) { /* a normal visit */ }
    var at = location.hash; // read now: the home page takes "#oyna" away when it opens the game
    there(function () {
      if (at !== '#oyna' && /\boyunda\b/.test(document.documentElement.className)) return; // already playing on the home page: next time
      var d = {}, any = false, hash = at;
      KEYS.forEach(function (k) { var v = get(k); if (v) { d[k] = v; any = true; } });
      if (any) try { hash = TAG + btoa(unescape(encodeURIComponent(JSON.stringify({ h: at, d: d })))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); } catch (e) { return; }
      location.replace('https://' + NEW + '/' + location.pathname.slice(ROOT.length) + location.search + hash);
    });
    return;
  }

  if (location.protocol === 'http:') { there(function () { location.replace('https:' + location.href.slice(5)); }); return; }
  if (location.hash.indexOf(TAG)) return;
  var raw = location.hash.slice(TAG.length), got = null;
  try { got = JSON.parse(decodeURIComponent(escape(atob(raw.replace(/-/g, '+').replace(/_/g, '/'))))); } catch (e) { /* cut short on the way: the old address still has it */ }
  var hash = got && /^#[\w-]{1,40}$/.test(got.h) ? got.h : '';
  history.replaceState(null, '', location.pathname + location.search + hash);
  if (!got || !got.d) return;
  // only the old address may hand over a save. Some browsers hide where a visitor comes from: then only when there is nothing here to lose
  var from = ''; try { from = new URL(document.referrer).hostname; } catch (e) { /* hidden */ }
  if (from ? from !== OLD : get(SAVE)) return;

  // how far a save got: digits of everything ever earned, then the time it was stored
  function far(s) {
    try {
      var v = JSON.parse(s), l = v.life || {};
      return typeof v.v === 'number' ? [Math.max(Number(l.lgEarned) || 0, Math.log(1 + (Number(l.earned) || 0)) / Math.LN10), Number(v.t) || 0] : null;
    } catch (e) { return null; }
  }
  var mine = get(SAVE), a = far(got.d[SAVE]), b = far(mine), id = a && a.join('/');
  var win = !!a && id !== get(LAST) && (!b || a[0] > b[0] + 1e-9 || (Math.abs(a[0] - b[0]) <= 1e-9 && a[1] > b[1])); // the same save never comes twice, so starting over here stays that way
  try {
    if (win) {
      if (mine) localStorage.setItem('lm-yedek', mine);
      localStorage.setItem(SAVE, got.d[SAVE]);
    }
    if (a) localStorage.setItem(LAST, id);
    KEYS.forEach(function (k) {
      var v = got.d[k];
      if (k !== SAVE && typeof v === 'string' && (get(k) === null || (win && k === 'lav-madencisi-rank'))) localStorage.setItem(k, v);
    });
  } catch (e) { /* storage full or blocked: the old address still has everything */ }
})();
