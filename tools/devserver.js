/* 本地调试服务器：静态托管 assets/www，并把页面里的 bridge 调用转发到新教育接口。
   用法：node tools/devserver.js  （然后浏览器打开 http://localhost:8787 ） */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..', 'app', 'src', 'main', 'assets', 'www');
const PORT = Number(process.env.PORT || 8787);
const API = 'https://www.xinjiaoyu.com';
const KEY = Buffer.from('6f0c5ba452b24fa28989e9524d77407a', 'utf8');
const md5 = s => crypto.createHash('md5').update(s).digest('hex');
const aesEnc = s => { const c = crypto.createCipheriv('aes-256-ecb', KEY, null); return Buffer.concat([c.update(s, 'utf8'), c.final()]).toString('base64'); };
const aesDec = b64 => { const d = crypto.createDecipheriv('aes-256-ecb', KEY, null); return Buffer.concat([d.update(Buffer.from(b64, 'base64')), d.final()]).toString('utf8'); };
const CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

const S = { csid: Date.now() + Array.from({ length: 10 }, () => CH[Math.floor(Math.random() * 62)]).join(''), safeCode: null, token: null, accessToken: null, info: null, creds: null, notify: false };

async function ensureCode() {
  if (S.safeCode) return;
  const t = Date.now();
  const r = await fetch(API + '/api/v3/server_system/system/code', { headers: { clientSession: S.csid, client: 'front', t: String(t), encrypt: md5('front' + S.csid + t), platformType: '1', deviceType: 'web', device: 'web' } });
  const j = await r.json();
  S.safeCode = aesDec(j.data);
}
function headers(t) {
  const h = { clientSession: S.csid, client: 'front', t: String(t), encrypt: md5(S.safeCode + t + S.csid + 'front'), platformType: '1', deviceType: 'web', device: 'web', 'Content-Type': 'application/json' };
  if (S.token) { h.Authorization = 'JBY ' + S.token; h.accessToken = S.accessToken || ''; }
  return h;
}
async function login(u, p) {
  await ensureCode();
  const t = Date.now();
  const r = await fetch(API + '/api/v3/server_system/auth/login', { method: 'POST', headers: headers(t), body: JSON.stringify({ username: aesEnc(u), password: aesEnc(p), t }) });
  const j = await r.json();
  if (j.code === 200 && j.data) {
    S.token = j.data.token; S.accessToken = j.data.accessToken; S.info = j.data.info; S.creds = [u, p];
    return { code: 200, data: { info: j.data.info } };
  }
  return j;
}
async function call(method, p, query, body) {
  if (!S.token) return { code: 401, msg: '未登录' };
  await ensureCode();
  let url = API + p;
  if (query) { const qs = new URLSearchParams(); Object.keys(query).forEach(k => { if (query[k] !== null && query[k] !== undefined) qs.append(k, query[k]); }); const q = qs.toString(); if (q) url += '?' + q; }
  const t = Date.now();
  const r = await fetch(url, { method: method || 'GET', headers: headers(t), body: (method && method !== 'GET') ? (typeof body === 'string' ? body : JSON.stringify(body || {})) : undefined });
  return await r.text();
}
function readBody(req) { return new Promise(res => { let b = ''; req.on('data', c => b += c); req.on('end', () => res(b)); }); }

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml' };

http.createServer(async (req, res) => {
  try {
    if (req.method === 'POST' && req.url === '/__bridge') {
      const b = JSON.parse(await readBody(req) || '{}');
      let out;
      if (b.m === 'login') out = JSON.stringify(await login(b.u, b.p));
      else if (b.m === 'call') { const t = await call(b.method, b.path, b.query ? JSON.parse(b.query) : null, b.body ? JSON.parse(b.body) : null); out = typeof t === 'string' ? t : JSON.stringify(t); }
      else if (b.m === 'relogin') { out = S.creds ? JSON.stringify(await login(S.creds[0], S.creds[1])) : '{"code":401}'; }
      else if (b.m === 'logout') { S.token = null; S.accessToken = null; S.info = null; S.creds = null; out = '{"code":200}'; }
      else if (b.m === 'session') out = JSON.stringify({ loggedIn: !!S.token, info: S.info });
      else if (b.m === 'getImage') {
        const r = await fetch(b.url, { headers: { Referer: 'https://www.xinjiaoyu.com/' } });
        const buf = Buffer.from(await r.arrayBuffer());
        out = JSON.stringify({ code: r.status === 200 ? 200 : r.status, data: 'data:image/jpeg;base64,' + buf.toString('base64') });
      } else if (b.m === 'getImageData') {
        const r = await fetch(b.url, { headers: { Referer: 'https://www.xinjiaoyu.com/' } });
        const buf = Buffer.from(await r.arrayBuffer());
        out = JSON.stringify({ code: r.status === 200 ? 200 : r.status, data: 'data:image/jpeg;base64,' + buf.toString('base64') });
      } else if (b.m === 'installApk') {
        // 模拟应用内下载：打印进度后直接返回成功（真机上由原生下载并拉起安装）
        let urls = []; try { urls = JSON.parse(b.urls || '[]'); } catch (e) { }
        console.log('[installApk]', b.name, urls.length + ' 个候选地址');
        let p = 0;
        const timer = setInterval(() => { p = Math.min(100, p + 20); console.log('[installApk] 进度', p + '%'); }, 300);
        setTimeout(() => {
          clearInterval(timer);
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ code: 200, msg: '（调试）模拟下载完成' }));
        }, 1600);
        return;
      } else if (b.m === 'httpGet') {
        try {
          if (process.env.XJY_MOCK_UPD && /version\.json/.test(String(b.url))) {
            out = JSON.stringify({ code: 200, body: fs.readFileSync(process.env.XJY_MOCK_UPD, 'utf8') });
          } else if (process.env.XJY_MOCK_UPD && /\/apk\//.test(String(b.url))) {
            out = JSON.stringify({ code: 200, body: 'MOCK_APK_BODY_' + 'x'.repeat(2000) });
          } else {
            const r = await fetch(b.url, { headers: { 'User-Agent': 'XinJiaoYuPlus' }, signal: AbortSignal.timeout(12000) });
            if (r.status !== 200) out = JSON.stringify({ code: -1, msg: 'HTTP ' + r.status });
            else out = JSON.stringify({ code: 200, body: await r.text() });
          }
        } catch (e) { out = JSON.stringify({ code: -1, msg: '网络错误：' + e.message }); }
      } else if (b.m === 'notify') { console.log('[notify]', b.title, '|', b.text); out = '{"code":200}'; }
      else if (b.m === 'notifyState') out = JSON.stringify({ granted: true, enabled: !!S.notify });
      else if (b.m === 'setNotify') { S.notify = !!b.on; console.log('[setNotify]', S.notify); out = '{"code":200}'; }
      else if (b.m === 'setTheme') { console.log('[setTheme]', !!b.dark); out = '{"code":200}'; }
      else if (b.m === 'syncSeen') { out = '{"code":200}'; }
      else if (b.m === 'saveWidget') { console.log('[widget]', b.json); out = '{"code":200}'; }
      else if (b.m === 'saveImage') {
        try {
          const b64 = String(b.dataUrl || '').replace(/^data:image\/\w+;base64,/, '');
          const buf = Buffer.from(b64, 'base64');
          const f = path.join(require('os').tmpdir(), 'xjy_export_' + Date.now() + '.png');
          fs.writeFileSync(f, buf);
          console.log('[saveImage]', f, buf.length, 'bytes');
          out = JSON.stringify({ code: 200, msg: '（调试）已保存到 ' + f + '（' + buf.length + ' B）' });
        } catch (e) { out = JSON.stringify({ code: -1, msg: '保存失败：' + e.message }); }
      } else if (b.m === 'shareText') {
        try {
          const f = path.join(require('os').tmpdir(), 'xjy_share_' + Date.now() + '.txt');
          fs.writeFileSync(f, String(b.text || ''), 'utf8');
          console.log('[shareText]', f, String(b.text || '').length, 'chars');
          out = JSON.stringify({ code: 200, msg: '（调试）已写入 ' + f });
        } catch (e) { out = JSON.stringify({ code: -1, msg: '导出失败：' + e.message }); }
      } else out = '{"code":-1,"msg":"unknown"}';
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(out);
      return;
    }
    let p = decodeURIComponent((req.url || '/').split('?')[0]);
    if (p === '/') p = '/index.html';
    const file = path.join(ROOT, path.normalize(p).replace(/^(\.\.[\/\\])+/, ''));
    if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  } catch (e) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('devserver error: ' + (e && e.message));
  }
}).listen(PORT, () => console.log('新教育++ 调试服务: http://localhost:' + PORT));