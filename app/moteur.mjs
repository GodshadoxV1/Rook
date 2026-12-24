// node moteur.mjs: on a Mac, installs the whole Stockfish in Safari, whose engine is the one of the program for new Macs, as that program does. Then opens the page again:
// it must start from what was kept, with no download. essai.sh only sees that the files are kept, not that they start
import http from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
const root = new URL('..', import.meta.url), type = { html: 'text/html', js: 'text/javascript', svg: 'image/svg+xml', webp: 'image/webp' };
http.createServer((q, r) => {
  const f = new URL('.' + new URL(q.url, 'http://x').pathname, root); // the page, taken for the one of a program
  if (!f.pathname.startsWith(root.pathname) || f.pathname.endsWith('/') || !existsSync(f)) return r.writeHead(404).end();
  let b = readFileSync(f); if (f.pathname.endsWith('index.html')) b = b.toString().replace("location.hostname=='tauri.localhost'", "location.hostname=='localhost'");
  r.writeHead(200, { 'content-type': type[f.pathname.split('.').pop()] || 'application/octet-stream' }).end(b);
}).listen(8123);
const driver = spawn('safaridriver', ['-p', '8124'], { stdio: 'inherit' }), wait = ms => new Promise(ok => setTimeout(ok, ms));
const ask = async (path, body) => { const a = await (await fetch('http://localhost:8124' + path, { method: body ? 'POST' : 'GET', body: body && JSON.stringify(body) })).json(); if (a.value?.error) throw Error(a.value.message); return a.value };
let good = 0;
try {
  await wait(3000);
  const { sessionId } = await ask('/session', { capabilities: { alwaysMatch: { browserName: 'safari' } } }), run = script => ask(`/session/${sessionId}/execute/sync`, { script, args: [] });
  for (const round of ['first opening', 'second opening']) {
    const start = Date.now(); await ask(`/session/${sessionId}/url`, { url: 'http://localhost:8123/index.html' });
    let said, seen = ''; do { await wait(1000); said = await run("return document.getElementById('engine').textContent"); if (/%/.test(said)) seen = said } while (!/complet\.|pu être/.test(said) && Date.now() - start < 240000);
    const far = await run("return performance.getEntriesByType('resource').filter(e=>/moteur\\/fort/.test(e.name)).length");
    console.log(round, Math.round((Date.now() - start) / 1000) + ' s', said, '| last progress:', seen, '| downloads:', far);
    if (/19 complet\./.test(said) && (round[0] == 'f' || !far)) good++;
  }
} catch (e) { console.log(e) }
driver.kill(); process.exit(good == 2 ? 0 : 1);
