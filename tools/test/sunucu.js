// Test sunucusu: oyun klasörünü kökten verir, /tools/ altını bu klasörden. Başka bir oyun klasörünü denemek için ROOT=<klasör>.
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(process.env.ROOT || path.join(__dirname, '../../oyun')), mt = { js: 'text/javascript', mjs: 'text/javascript', html: 'text/html', css: 'text/css', json: 'application/json', woff2: 'font/woff2', png: 'image/png' };
const file = (u) => { const p = path.normalize(decodeURIComponent(u.split('?')[0])); return p.startsWith('/tools/') ? path.join(__dirname, p.slice(7)) : path.join(root, p.startsWith('/oyun/') ? p.slice(6) : p); };
exports.root = root;
exports.serve = async (headers = {}) => { const sv = http.createServer((r, s) => { const f = file(r.url); fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': mt[f.split('.').pop()] || 'application/octet-stream', ...headers }); s.end(d); }); }); await new Promise((r) => sv.listen(0, '127.0.0.1', r)); return sv; };
