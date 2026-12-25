// One of two machines, each behind its own connection, that play each other with a code. node duel.mjs <host|guest> <relay|all> <any number, the same for both>
// "relay" forbids the straight way, as two strict networks do
import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';
const [role, way, run] = process.argv.slice(2), host = role == 'host', A = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
let n = BigInt(run) * 2n + (way == 'relay' ? 1n : 0n), code = ''; for (let i = 0; i < 6; i++) { code += A[Number(n % 31n)]; n /= 31n }
const root = new URL('../', import.meta.url), at = 'https://godshadoxv1.github.io/rook/';
const page = readFileSync(new URL('index.html', root), 'utf8'), fixed = page.replace('net:{code:token(6)', `net:{code:'${code}'`);
if (page == fixed) throw Error('the code of a game is no longer made there');
const browser = await chromium.launch({ channel: 'chrome' }), p = await browser.newPage();
p.on('pageerror', e => { console.log('page:', e.message); process.exitCode = 1 });
await p.route(at + '**', r => { const f = new URL(r.request().url()).pathname.slice(6); return f == '' ? r.fulfill({ contentType: 'text/html', body: fixed }) : r.fulfill({ path: new URL(f, root).pathname }).catch(() => r.abort()) });
await p.addInitScript(way => {
  const Real = RTCPeerConnection; window.lines = [];
  window.RTCPeerConnection = class extends Real { constructor(c) { super(way == 'relay' ? { ...c, iceTransportPolicy: 'relay' } : c); lines.push(this) } };
}, way);
await p.goto(at); await p.waitForTimeout(1500);
const since = Date.now(), text = () => p.evaluate(() => document.querySelector('.log').innerText.replace(/\s+/g, ' '));
const sees = async (what, ms) => { for (const end = Date.now() + ms; Date.now() < end; await p.waitForTimeout(200)) if (what.test(await text())) return console.log(((Date.now() - since) / 1000).toFixed(1), 's', await text()); throw Error(`${what} never came: ${await text()} | ${await p.textContent('#status')}`) };
const tap = q => p.evaluate(q => [...document.querySelectorAll('.sq')].find(e => e.getAttribute('aria-label').startsWith(q)).click(), q);
const pick = (n, v) => p.evaluate(([n, v]) => { const e = document.querySelector(`input[name=${n}][value="${v}"]`); e.checked = true; e.dispatchEvent(new Event('change', { bubbles: true })) }, [n, v]);
const met = async ms => { for (const end = Date.now() + ms; Date.now() < end; await p.waitForTimeout(200)) if (await p.evaluate(() => lines.some(l => l.connectionState == 'connected'))) return console.log(((Date.now() - since) / 1000).toFixed(1), 's connected'); throw Error('never connected: ' + await p.textContent('#status')) };
try {
  if (host) { await pick('mode', 'net'); await pick('side', 'w'); await p.evaluate(() => document.getElementById('start').click()) }
  else await p.evaluate(c => { document.getElementById('code').value = c; document.getElementById('join').click() }, code);
  await met(150000); await p.waitForTimeout(2000);
  if (host) { await tap('e2'); await tap('e4'); await sees(/e5/, 30000); await tap('g1'); await tap('f3'); await p.waitForTimeout(6000) }
  else { await sees(/e4/, 30000); await tap('e7'); await tap('e5'); await sees(/Cf3/, 30000) }
  console.log(await p.evaluate(async () => { const out = []; for (const l of lines) { const s = [...(await l.getStats()).values()], k = s.find(x => x.type == 'candidate-pair' && x.nominated && x.state == 'succeeded'); if (k) out.push(['localCandidateId', 'remoteCandidateId'].map(i => { const c = s.find(x => x.id == k[i]); return c.candidateType + ' ' + (c.relayProtocol || c.protocol) }).join(' to ') + ', ' + Math.round(k.currentRoundTripTime * 1000) + ' ms') } return 'way: ' + out }));
} catch (e) { console.log('FAILED', e.message, await p.evaluate(() => lines.map(l => l.iceGatheringState + ' ' + l.connectionState + ' ' + (l.localDescription?.sdp.match(/ typ \w+/g) || [])).join(' | '))); process.exitCode = 1 }
await browser.close();
