// node test.mjs : checks the rules engine inside index.html against known move counts
import{readFileSync}from'node:fs';
import assert from'node:assert/strict';
const page=readFileSync(new URL('index.html',import.meta.url),'utf8');
const src=page.slice(page.indexOf('function engine(){'),page.indexOf('\nconst{startState,make'));
const E=new Function(src+';return engine()')();
const perft=(s,d)=>d?E.legal(s).reduce((n,m)=>n+perft(E.make(s,m),d-1),0):1;
const fen=(rows,cr,ep=-1)=>({b:[...rows.replaceAll('/','').replace(/\d/g,n=>'.'.repeat(n))].map(c=>c=='.'?'':c),turn:'w',cr,ep});
assert.equal(perft(E.startState(),3),8902);
// castling both ways, pins and en passant
const kiwi=fen('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R','KQkq');
assert.equal(perft(kiwi,1),48);assert.equal(perft(kiwi,2),2039);assert.equal(perft(kiwi,3),97862);
// mate in one is found from level 2 up (level 1 only counts material)
const mate=fen('6k1/5ppp/8/8/8/8/5PPP/R5K1','');
for(const d of[2,3])assert.equal(E.san(mate,E.bestMove(mate,d)),'Ta8#');
// online, a game is written with two or three signs a move and reads back the same
const cut=(a,b)=>page.slice(page.indexOf(a),page.indexOf(b,page.indexOf(a))),moves=Array.from({length:64},(_,f)=>({m:{f,t:63-f,p:'qnrb'[f%5]}}));
const{pack,unpack}=new Function('log',`const PROMO='!#$%';${cut('const pack=()=>','\nconst note=')};return{pack,unpack}`)(moves);
assert.deepEqual(unpack(pack()).map(([f,t,p])=>[f,t,p||undefined]),moves.map(({m})=>[m.f,m.t,m.p]));
console.log('ok');
