// Uygulamayı bağlı telefonda (ya da sanal telefonda) dener: node telefon.mjs <apk> <resim klasörü>   (Node 22, adb)
import { execFileSync, execSync } from 'node:child_process';
import fs from 'node:fs';
const [, , apk, out = 'cikti'] = process.argv, P = 'tr.com.lavaminer.deneme', LOG = [];
fs.mkdirSync(out, { recursive: true });
const adb = (...a) => execFileSync('adb', a, { maxBuffer: 1 << 28, timeout: 90000 }), sh = c => adb('shell', c).toString().trim(), soft = c => { try { return sh(c); } catch (e) { return String(e.stdout ?? ''); } };
const wait = s => new Promise(r => setTimeout(r, s * 1000)), shot = n => { try { fs.writeFileSync(`${out}/${n}.png`, adb('exec-out', 'screencap', '-p')); } catch (e) { console.log('resim yok', n); } };
// whatever happens, the phone's own log is kept
const end = () => { try { fs.writeFileSync(`${out}/log.txt`, adb('logcat', '-d')); } catch { /* no phone left */ } fs.writeFileSync(`${out}/sonuc.txt`, LOG.join('\n')); process.exit(bad ? 1 : 0); };
process.on('uncaughtException', e => { console.log('HATA', e.message); bad++; end(); }); setTimeout(() => { console.log('HATA süre doldu'); bad++; end(); }, 14 * 60000);
let bad = 0; const want = (t, ok, x = '') => { if (!ok) bad++; const l = `${ok ? 'ok  ' : 'HATA'} ${t} ${x}`; LOG.push(l); console.log(l); };
// a fresh connection for every question: the page may have been reopened in between
async function js(code) {
  const pid = soft(`pidof ${P}`); if (!pid) return null;
  adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid}`);
  try {
    const t = (await (await fetch('http://127.0.0.1:9333/json', { signal: AbortSignal.timeout(5000) })).json()).find(x => x.type === 'page'), w = new WebSocket(t.webSocketDebuggerUrl);
    return await new Promise(r => { const c = setTimeout(() => { w.close(); r(null); }, 20000); w.onerror = () => r(null); w.onopen = () => w.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: code, awaitPromise: true, returnByValue: true, userGesture: true } })); w.onmessage = m => { const d = JSON.parse(m.data); if (d.id !== 1) return; clearTimeout(c); w.close(); r(d.result?.result?.value ?? null); }; });
  } catch { return null; }
}
const until = async (f, s = 180) => { for (const e = Date.now() + s * 1000; Date.now() < e;) { const v = await f(); if (v) return v; await wait(1.5); } return null; };
const start = () => sh(`am start -W -n ${P}/tr.com.lavaminer.MainActivity`), opened = () => until(() => js(`!!window.__lmStarted && !document.getElementById('boot') && location.href`));
const front = () => new RegExp(P).test(soft('dumpsys activity activities').split('\n').filter(l => /ResumedActivity/.test(l)).join());
const modal = () => js(`[...document.querySelectorAll('.modal h2')].map(e=>e.textContent).join('|')`), save = () => js(`localStorage['lav-madencisi-3d'] || ''`);
const net = async on => { soft(`cmd connectivity airplane-mode ${on ? 'disable' : 'enable'}`); for (let i = 0; i < 20; i++) { const up = !/100% packet loss|unreachable|unknown host/i.test(soft('ping -c1 -W2 8.8.8.8 2>&1; true')) && !/Active default network: none/.test(soft('dumpsys connectivity | grep "Active default"')); if (up === on) return true; await wait(1); } return false; }, version = () => js(`fetch('surum.json').then(r=>r.json()).then(m=>m.v)`);

const api = +sh('getprop ro.build.version.sdk'); console.log('API', api);
soft('settings put global window_animation_scale 0'); soft('settings put secure immersive_mode_confirmations confirmed'); adb('install', '-r', apk); want('uçak modu', await net(false)); sh('logcat -c');
if (/ranchu|goldfish/.test(sh('getprop ro.hardware'))) { sh('wm size 540x1200'); sh('wm density 210'); await wait(2); } // a software graphics card needs a minute for a full screen
start();
const old = await until(async () => { const u = soft('dumpsys package com.google.android.webview | grep versionName') || soft('dumpsys package com.android.webview | grep versionName') || '999'; return +(/versionName=(\d+)/.exec(u)?.[1] ?? 999); }, 30);
console.log('WebView', old);
if (old < 89) {
  await wait(6); shot('eski'); soft('uiautomator dump /sdcard/u.xml'); want('eski WebView uyarısı', /too old/.test(soft('cat /sdcard/u.xml'))); end();
}
want('internetsiz açılıyor', await opened() === 'https://lavaminer.com.tr/en/oyun/', await js(`JSON.stringify([location.href, document.getElementById('bootText')?.textContent, document.getElementById('bootBar')?.style.transform, performance.now() | 0])`)); const v = await version(); await wait(3); shot('1-acilis'); if (bad) end();
want('ekranın tamamı oyunun', await js('innerWidth*innerHeight*devicePixelRatio**2') > .97 * sh('wm size').match(/(\d+)x(\d+)\s*$/).slice(1).reduce((a, b) => a * b), await js('[innerWidth,innerHeight,devicePixelRatio,getComputedStyle(document.documentElement).getPropertyValue("--st")].join()'));
const tap = async q => { const r = await js(`(()=>{const r=document.querySelector(${JSON.stringify(q)})?.getBoundingClientRect();return r&&[(r.left+r.width/2)*devicePixelRatio,(r.top+r.height/2)*devicePixelRatio].map(Math.round).join(' ')})()`); if (r) sh('input tap ' + r); return !!r; };
want('Oyna düğmesi', await tap('.play')); want('oyun başladı', await until(() => js(`!document.querySelector('.title')`), 20));
await until(() => js(`!document.querySelector('.cine') && !!document.querySelector('.lm .card')`), 90); await wait(8); const [W, H] = sh('wm size').match(/(\d+)x(\d+)\s*$/).slice(1).map(Number);
sh(`input swipe ${W * .4 | 0} ${H * .5 | 0} ${W * .42 | 0} ${H * .5 | 0} 1500`); await wait(6); shot('2-oyun');
// back: break menu, then out; the progress survives a killed app
sh('input keyevent 4'); const m = await until(modal, 8); want('geri tuşu mola menüsünü açıyor', !!m, m); await wait(.5); shot('3-geri'); await wait(2.5);
sh('input keyevent 4'); await wait(1.5); want('geri tuşu menüyü kapatıyor', await modal() === '' && front());
sh('input keyevent 4'); await wait(.4); sh('input keyevent 4'); await wait(2.5); want('iki kez geri çıkarıyor', !front());
const was = await save(); want('çıkarken kaydediyor', was?.length > 50); await wait(6); soft(`am kill ${P}`); await wait(1); if (soft(`pidof ${P}`)) sh(`am force-stop ${P}`); start(); await opened();
const now = JSON.parse(await save() || '{}'); want('kapatılınca kayıt duruyor', now.runTime >= JSON.parse(was).runTime && now.runTime > 0, now.runTime); want('kaldığı yerden devam', await js(`!!document.querySelector('.ti-now')`) === now.runTime > 5);
await js(`navigator.share({text:'deneme',url:'https://lavaminer.com.tr/'})`); want('paylaşma penceresi', await until(() => /Chooser|Resolver/i.test(soft('dumpsys activity activities | grep ResumedActivity')), 10)); sh('input keyevent 4'); await wait(1);
// the site holds another version than this build: the app fetches it and the game reopens with the lava
await js('window.eski=1'); want('internet geldi', await net(true)); const live = await until(async () => { try { return (await (await fetch('https://lavaminer.com.tr/en/oyun/surum.json')).json()).v; } catch { return 0; } }, 20);
want('sitedeki sürüm farklı', v && v !== live, v + ' ' + live); sh('input keyevent 3'); await wait(2); start();
want('yeni sürüm indi', await until(async () => await version() === live, 120));
want('oyun yeni sürümle yeniden açıldı', await until(() => js(`!window.eski && !!window.__lmStarted && !document.getElementById('boot')`), 120)); shot('4-guncel');
await net(false); sh(`am force-stop ${P}`); start(); await opened(); want('inen sürüm internetsiz de açılıyor', await version() === live); want('kayıt güncellemeden sonra duruyor', JSON.parse(await save() || '{}').runTime > 0);
// language and a turned screen
if (api >= 33) for (const [l, y] of [['tr-TR', 'oyun/'], ['pt-BR', 'pt/oyun/']]) { sh(`cmd locale set-app-locales ${P} --locales ${l}`); await wait(2); start(); want('dil ' + l, await until(async () => await opened() === 'https://lavaminer.com.tr/' + y, 60)); await wait(2); shot('5-' + l); }
soft('settings put system accelerometer_rotation 0'); soft('settings put system user_rotation 1'); await wait(4); want('yan tutuş', await js('innerWidth>innerHeight') === true); shot('6-yan');
const log = adb('logcat', '-d').toString(); want('çökme yok', !/FATAL EXCEPTION[^]{0,200}lavaminer|Renderer process \(\d+\) crash/.test(log)); end();
