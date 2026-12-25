// node test.mjs : checks the rules engine inside index.html against known move counts
import{readFileSync}from'node:fs';
import{createHash}from'node:crypto';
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
// two men of one kind that could go to the same square are told apart: by the column, else the row, else both. A pinned one does not count
const says=(f,u)=>{const s=fen(f,''),m=E.legal(s).find(m=>E.sqName(m.f)+E.sqName(m.t)==u);assert.ok(m,u);return E.san(s,m)};
for(const[f,u,t]of[['7k/8/8/8/8/5N2/8/1N2K3','b1d2','Cbd2'],['7k/8/8/8/8/5N2/3p4/1N2K3','f3d2','Cfxd2'],['7k/8/8/R7/8/8/8/R3K3','a1a3','T1a3'],['8/k7/8/8/4Q2Q/8/8/K6Q','h4e1','Dh4e1'],['4r2k/8/8/8/8/8/4N3/1N2K3','b1c3','Cc3'],['7k/8/8/8/8/8/8/R3K3','a1a3','Ta3']])assert.equal(says(f,u),t,u);
// online, a game is written with two or three signs a move and reads back the same
const cut=(a,b)=>page.slice(page.indexOf(a),page.indexOf(b,page.indexOf(a))),moves=Array.from({length:64},(_,f)=>({m:{f,t:63-f,p:'qnrb'[f%5]}}));
const{pack,unpack}=new Function('log',`${cut("const PROMO=",'\nconst token=')};return{pack,unpack}`)(moves);
assert.deepEqual(unpack(pack()).map(([f,t,p])=>[f,t,p||undefined]),moves.map(({m})=>[m.f,m.t,m.p]));
// a position in one line reads back the same
const{fen:line,board}=new Function('sqName',`${cut('const fen=s=>','\n// two signs')};return{fen,board}`)(E.sqName);
for(const f of['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1','4k3/8/8/pP6/8/8/8/4K3 w - a6 0 1'])assert.equal(line(board(f)),f);
// the rating: 100 at the start and never less, any order of the games, the free ones left out
const{replay,tier}=new Function(`${cut('const LOW=100','\n// end of the rating')};return{replay,tier}`)();
const day=864e5,g=(t,q,r,more)=>({t:t*day,m:'ai',q,r,...more}),games=[g(1,100,1),g(2,250,1),g(3,800,0),g(4,400,.5),g(5,3200,1,{u:1})];
const a=replay(games),e=games.map(x=>x.e);assert.equal(replay([]).r,100);assert.equal(replay([g(1,100,0)]).r,100);
assert.ok(games[0].d>0&&games[1].d>0&&games[2].d<=0&&games[4].d===null&&a.rd<300&&Math.round(a.r)==e[3]);
assert.equal(replay([...games].reverse()).r,a.r);
const many=Array.from({length:200},(_,i)=>g(i/9,1000,i%2)),m=replay(many);assert.ok(Math.abs(m.r-1000)<90,'half of the points against 1000: about 1000, got '+m.r);
assert.ok(m.v>0&&m.v<=.1&&replay(Array.from({length:60},(_,i)=>g(i+1,3200,1))).r<4000);
assert.deepEqual([100,399,400,1299,2500,3500].map(r=>tier(r).name),['Bois','Bois','Pierre','Argent','Légende','Légende']);
// every exercise can be played to its end, and the mates are mates
const read=(s,u)=>{const m=E.legal(s).find(m=>E.sqName(m.f)+E.sqName(m.t)==u.slice(0,4));assert.ok(m,u);return u[4]?{...m,p:u[4]}:m};
const pbs=cut('const PB=`','`.split').slice(10).split('\n');assert.ok(pbs.length>100);
for(const p of pbs){const[k,f,...us]=p.split('|');let s=board(f+' 0 1');for(const u of us)s=E.make(s,read(s,u));assert.equal(us.length%2,0,p);if(k=='m')assert.ok(!E.legal(s).length&&E.inCheck(s),p)}
// an account read back: a photo only when it is one, a face that exists, nothing else gets in
const{clean,merge}=new Function('LOW','ID','ENDS','HOW','BOTS',`${cut('const FACES=[','\nconst ENDS=')};return{clean,merge}`)(100,/^\w{8}$/,[],{mat:1},{6:{rank:100}}),acct=(more)=>clean({id:'abcdefgh',name:'Zoé',face:3,games:[],...more});
const jpeg='data:image/jpeg;base64,'+'A'.repeat(400);assert.equal(acct({pic:jpeg}).pic,jpeg);
for(const pic of['data:image/svg+xml;base64,'+'A'.repeat(400),'https://example.com/a.jpg',jpeg+'" onerror="x',jpeg.repeat(200),7])assert.equal(acct({pic}).pic,undefined);
assert.equal(acct({face:99}).face,0);assert.equal(clean({id:'<b>',games:[]}),null);
// two devices of one account: the same thing whichever way they are put together, and a game taken back on one stays away
const won=t=>({t,m:'ai',b:6,c:'w',r:1,why:'mat',h:'4D7C'}),K='ABCDEFGHJKLMNPQRSTUV',one=acct({games:[won(3),won(1)],at:5,key:K}),two=acct({games:[won(2),won(1)],off:[3],name:'Léo',at:9,key:'2'+K.slice(1)}),both=merge(one,two);
assert.deepEqual(both,merge(two,one));assert.deepEqual(both.games.map(x=>x.t),[2,1]);assert.equal(both.name,'Léo');assert.equal(both.key,'2'+K.slice(1));assert.deepEqual(clean(both),both);assert.equal(acct({key:'court'}).key,undefined);
// the QR code: these squares were read back by a real decoder (jsQR)
const qr=new Function(`${cut('function qr(','// end of the qr')};return qr`)();assert.equal(createHash('sha1').update(qr('https://godshadoxv1.github.io/rook/#relier-K7M2QX').flat().join('')).digest('hex').slice(0,12),'d4aee92f855b');
// every bot has something to say in every situation
const VOICE=new Function(`${cut('const VOICE=','\nconst MINE=')};return VOICE`)(),faces=[...page.matchAll(/\{face:'(\w+)',name/g)].map(x=>x[1]);assert.equal(faces.length,10);
for(const f of faces){assert.deepEqual(Object.keys(VOICE[f]),Object.keys(VOICE.poussin),f);for(const[k,l]of Object.entries(VOICE[f]))for(const t of l.split('|'))assert.ok(t&&t.length<70&&!/\{(?![mpco]\})/.test(t)&&(!t.includes('{p}')||k=='prise'||k=='aie')&&(!t.includes('{o}')||k=='livre'),f+' '+k+' '+t)}
// two functions of one name: the last one silently takes the place of the first
const names=[...page.matchAll(/^(?:async )?function (\w+)/gm)].map(x=>x[1]);assert.deepEqual(names.filter((n,i)=>names.indexOf(n)!=i),[]);
// the scripts of the page can be read whole: a name declared twice stops everything
for(const[,t]of page.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(t);
// the frame of a photo: it never shows past an edge, whatever the shape, the place and the size asked for
const{frame}=new Function(`${cut('const frame=(w,h','\n// end of the frame')};return{frame}`)();
for(const[w,h]of[[900,600],[600,900],[300,300],[900,90]])for(const z of[-1,1,1.7,9])for(const x of[-9,-.2,0,9])for(const y of[-9,.3,9]){const q=frame(w,h,{z,x,y});assert.ok(q.left>-1e-6&&q.top>-1e-6&&q.left+q.n<w+1e-6&&q.top+q.n<h+1e-6&&q.z>=1&&q.z<=4,JSON.stringify([w,h,z,x,y,q]))}
assert.equal(frame(900,600,{z:2,x:0,y:0}).left,300);
// every set of men of the list is there, whole
const{SETS,bare,own,solid}=new Function(`${cut('const SETS=','\nlet set=')}
;return{SETS,bare,own,solid}`)();
for(const v of SETS.flatMap(([,l])=>l.split(' ')).map(bare))if(own(v))for(const c of'wb')for(const k of'pnbrqk')readFileSync(new URL(`${v=='marbre'?v:'pieces/'+v}/${c+k}.${solid(v)?'webp':'svg'}`,import.meta.url));
console.log('ok');
