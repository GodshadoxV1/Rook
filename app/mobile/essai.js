// Played in the page by the two phones, in the machines that build. What it returns is read by the workflow, which wants "ok":true
const wait = ms => new Promise(ok => setTimeout(ok, ms)), $ = id => document.getElementById(id), said = {};
const until = async (f, ms) => { for (const end = Date.now() + ms; Date.now() < end; await wait(300)) if (await f()) return true; return false };
const tap = square => [...document.querySelectorAll('.sq')].find(e => e.getAttribute('aria-label').startsWith(square)).click();
const moves = () => document.querySelector('.log').innerText.replace(/\s+/g, ' ');
said.engine = await until(() => /Stockfish 19/.test($('engine').textContent), 60000);
said.after = Math.round(performance.now() / 1000);
said.words = $('engine').textContent;
tap('e2'); tap('e4');
said.answer = await until(() => /1\. e4 [^ ?]*[a-h][1-8]/.test(moves()), 40000);
said.moves = moves().slice(0, 40);
said.missing = [...document.images].filter(i => i.getAttribute('src') && i.complete && !i.naturalWidth).map(i => i.getAttribute('src'));
said.kept = !!localStorage.getItem('roque-game');
said.save = typeof window.RookApp?.save == 'function' && !$('save-file').hidden;
said.light = $('force').hidden; // the whole Stockfish is too large for a phone
said.lines = typeof RTCPeerConnection == 'function';
location.hash = '#profil'; await wait(1500); $('move-make').click();
said.code = await until(() => /^[2-9A-Z]{6}$/.test($('move-code').textContent), 30000); // the broker has answered
said.width = document.documentElement.scrollWidth <= innerWidth;
$('pair-x').click(); location.hash = '#jouer'; await wait(1500);
said.screen = [innerWidth, innerHeight, devicePixelRatio];
said.ok = ['engine', 'answer', 'kept', 'save', 'light', 'lines', 'code', 'width'].every(k => said[k]) && !said.missing.length;
return JSON.stringify(said);
