// node test.mjs : checks the rules engine inside index.html against known move counts
import{readFileSync}from'node:fs';
import{createHash}from'node:crypto';
import assert from'node:assert/strict';
const page=readFileSync(new URL('index.html',import.meta.url),'utf8');
const src=page.slice(page.indexOf('function engine('),page.indexOf('\nconst{startState,make'));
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
// the mods: their rules are read from their own text, as the worker does. The numbers are those of python-chess, without the promotions to anything but a queen
const make_=new Function(src+';return engine')(),MODS=new Function(`${cut('const MODS=[','\n// end of the mods')};return MODS`)();
const under=id=>{const rules=[];MODS.find(m=>m.id==id).run({css(){},on(){},piece(){},burst(){},rules:f=>rules.push((0,eval)(`(${f})`))});return make_(rules)};
const count=(X,s,d)=>X.over(s)?+!d:d?X.legal(s).reduce((n,m)=>n+count(X,X.make(s,m),d-1),0):1;
{const X=under('quiperd'),go=(s,...l)=>l.reduce((s,u)=>X.make(s,X.legal(s).find(m=>X.sqName(m.f)+X.sqName(m.t)==u)),s);
assert.equal(count(X,X.startState(),4),153299);assert.equal(X.startState().cr,'');
assert.deepEqual(X.legal(go(X.startState(),'e2e4','d7d5')).map(m=>X.sqName(m.f)+X.sqName(m.t)),['e4d5']); // a capture has to be played
const open_=board('4k3/8/8/8/8/8/4q3/4K3 w - -');assert.equal(X.inCheck(open_),false);assert.equal(X.legal(open_).length,1);assert.equal(X.over(X.make(open_,X.legal(open_)[0])),null); // the king is a man like any other: it takes, and can be taken
assert.equal(X.over(board('8/8/8/8/8/8/4q3/8 w - -')).win,'w');assert.equal(X.over(board('8/8/8/8/8/p7/P7/8 b - -')).win,'b');assert.equal(X.over(X.startState()),null);
assert.ok(X.becomes.includes('k'));assert.equal(X.sqName(X.bestMove(board('8/8/8/8/8/8/p6K/8 w - -'),3).f),'h2');const up=X.make(board('8/P6r/8/8/8/8/8/8 w - -'),{f:8,t:0,p:'k'});assert.equal(up.b[0],'K');
assert.equal(X.gauge(board('8/8/8/8/8/8/r7/1P6 b - -')).lines.length,2);assert.equal(X.sqName(X.bestMove(board('8/8/1p6/8/3P4/8/8/8 w - -'),3).t),'d5')}
for(let i=0;i<50;i++){const s=under('melange').startState(),row=s.b.slice(0,8);assert.equal([...row].sort().join(''),'bbknnqrr');assert.equal((row.indexOf('b')+row.lastIndexOf('b'))%2,1);assert.deepEqual(s.b.slice(56),row.map(p=>p.toUpperCase()))}
// what a move takes away or moves aside is followed man by man, an explosion too
const boom=R=>{const near=(a,b)=>Math.max(Math.abs((a>>3)-(b>>3)),Math.abs((a&7)-(b&7)))<2;return{legal:s=>R.legal(s).filter(m=>!s.b[m.t]||!s.b.some((p,i)=>'kK'.includes(p||'-')&&near(i,m.t))),make(s,m){const n=R.make(s,m);return s.b[m.t]?{...n,b:n.b.map((p,i)=>near(i,m.t)&&p.toLowerCase()!='p'||i==m.t?'':p)}:n}}};
{const X=make_([boom]),{first,after}=new Function('startState','make','same','isW','rules',`${cut('const first=','\n// a position in one line')};${cut('function after(','\n/* who one can')};return{first,after}`)(X.startState,X.make,()=>'',X.isW,[1]);
let h=first(board('rn2kb1r/1pp1p2p/p2q1pp1/3P4/2P3b1/4PN2/PP3PPP/R2QKB1R b KQkq -'));for(let i=0;i<40&&!X.over(h.s);i++){const l=X.legal(h.s);if(!l.length)break;h=after(h,l.find(m=>h.s.b[m.t])||l[i*7%l.length]);h.at.forEach((v,q)=>assert.equal(v<0?'':h.k[v],h.s.b[q]));const on=h.at.filter(v=>v>=0);assert.equal(new Set(on).size,on.length)}}
// a mod that is changed while a game is on: the moves it no longer allows are kept apart, and come back with its old text
{const box={},say={},open=(bans,save)=>new Function('localStorage','history','$','bans','save',`const altered=true,signed_='m1',WHOLE='w';let log,game;const resume=d=>{const n=(d.h||[]).findIndex(m=>bans.includes(m));log=n<0?d.h||[]:d.h.slice(0,n);game={fen:''}},startState=()=>'x',fen=s=>s;${cut('function recover(','\n// end of recover')};recover(save);return log.join('')`)
({getItem:k=>box[k]??null,setItem:(k,v)=>{box[k]=v},removeItem:k=>{delete box[k]}},{replaceState(){}},()=>say,bans,save);
const g=h=>({h:[...h],fen:'x',mods:'m1'});assert.equal(open('',g('abcd')),'abcd');assert.ok(!box.w);assert.equal(open('c',g('abcd')),'ab');assert.equal(say.hidden,false);
assert.equal(open('c',g('abz')),'abz');assert.equal(open('b',g('abz')),'a');assert.equal(open('',g('a')),'abcd');assert.ok(!box.w);open('',{...g('a'),fen:'y'});assert.ok(box.w);assert.equal(open('',{}),'a');assert.ok(box.w)}
// the labels of « Bilan absurde », on positions that were weighed by hand. ev: chances of white, cp: for white
{const parts=[cut('const NAME={','\nconst named='),cut('const same=','\n// a position remembers'),cut('const FUN={','\nObject.assign(KIND'),cut('const chance=','\nfunction rate('),cut('const wins=','\n// end of the labels'),cut('const takes=','\n/* what a move is good for')].join('\n;');
const label=(f,u,best,was,now,alt,more={})=>{const s=board(f+' - -'),m=read(s,u),b=E.make(s,m);
return new Function('E','log','hist','lost',`const{legal,pseudo,make,inCheck,isW,sqName}=E,won=()=>null,other=c=>c=='w'?'b':'w',options=h=>legal(h.s),within=(v,a,b)=>Math.min(b,Math.max(a,v)),known=()=>false,has=()=>false,merit=()=>lost.merit||'',rules=[],worth=p=>WORTH[p.toLowerCase()];${parts}\nfor(const h of hist)h.ev=chance(h.cp);hist[0].alt=chance(hist[0].alt);const own=v=>hist[0].s.turn=='w'?v:100-v;log[0].lost=log[0].uci==hist[0].best?0:Math.max(0,own(hist[0].ev)-own(hist[1].ev));return joke(0)`)(E,[{m,uci:u}],[{s,cp:was,best,alt},{s:b,cp:now}],more)};
assert.equal(label('6k1/5ppp/8/8/8/8/5PPP/R5K1 w','a1b1','a1a8',9990,500,400),'crime');assert.equal(label('6k1/5ppp/8/8/8/8/5PPP/R5K1 w','a1a8','a1a8',9990,1e4,400),'');
assert.equal(label('3rk3/8/8/8/8/8/3Q4/4K3 w','d2d7','d2d8',900,-500,300),'oops');assert.equal(label('3qk3/8/8/8/8/8/3Q4/4K3 w','d2d8','d2d8',0,0,-20),'');
assert.equal(label('3rk3/8/8/8/8/8/3Q4/4K3 w','d2d7','d2d8',-1600,-2500,-1700),'oops'); // a lost game is no excuse
assert.equal(label('3qk3/8/8/8/8/8/8/3QK2R b','d8d2','d8d1',0,900,0),'oops');
assert.equal(label('r3k3/pp6/8/8/8/8/PP3PPP/3QR1K1 w','d1d8','d1d8',600,600,200),'gem');
assert.equal(label('4k3/pp3ppp/8/8/8/8/PP3PPP/R5K1 w','a1d1','a1d1',0,0,-400),'fbi');assert.equal(label('4k3/pp3ppp/8/8/8/8/PP3PPP/R5K1 w','a1d1','a1d1',0,0,-20),'');
assert.equal(label('4k3/pp3ppp/8/8/8/8/PP3PPP/R5K1 w','h2h3','a1d1',60,-10,0),'what');assert.equal(label('4k3/pp3ppp/8/8/8/8/PP3PPP/R5K1 w','h2h3','a1d1',60,-10,0,{merit:'une raison'}),'');assert.equal(label('4k3/pp3ppp/8/8/8/8/PP3PPP/R5K1 w','h2h3','a1d1',60,50,0),'')}
// the search that stands in for Stockfish: the same scale, mates included
assert.deepEqual([E.gauge(mate).best,E.gauge(mate).lines[0].cp],['a1a8',9990]);{const g=E.gauge(fen('4k3/8/8/3q4/8/8/8/3RK3',''));assert.equal(g.best,'d1d5');assert.ok(g.lines[0].cp>300&&g.lines[1].cp<0)}
// « Commentateur moqueur »: ten lines or more for each situation, short enough for the bubble, and never the same twice in a row
{const{GIBES,gibe,log}=new Function(`const log=[],hist=Array(500).fill({}),setTimeout=()=>{},weighs=()=>false,ending=()=>0,offers=()=>false,inCheck=()=>false,takes=()=>false,refresh=()=>{};${cut('const GIBES={','\n// end of the gibes')}\n;return{GIBES,gibe,log}`)();
for(const k of['gaffe','prise','echec','bon','banal']){const l=GIBES[k].split('|');assert.ok(new Set(l).size>9&&l.every(t=>t.length<=100),k)}
for(let i=0,was='';i<400;i++){log.push({kind:['bad','top','ok','ok'][i%4]});const t=gibe(i);assert.notEqual(t,was);assert.equal(gibe(i),t);was=t}}
// a game by the rules of a mod, played with the very functions of the page: what is saved comes back the same, and a step back too
const desk=(...ids)=>{const rules=[],on={};for(const id of ids)MODS.find(m=>m.id==id).run({css(){},on:(k,f)=>on[k]=f,piece(){},burst(){},rules:f=>rules.push((0,eval)(`(${f})`)),game:{}});const X=make_(rules);
return new Function('X','rules','on','ids',`const{startState,make,legal,inCheck,isW,sqName,becomes,san,over:won}=X,BOTS=[{}],ENDS=[],TITLE={},has=id=>ids.includes(id),other=c=>c=='w'?'b':'w',signed_=ids.join(' '),person=()=>null,online=()=>false,timed=()=>false,full=()=>({w:0,b:0}),rest=()=>0,turn={set(){}},document={querySelector:()=>null};
let trial=null,ex=null,bench=null,gone=null,flip=false,left=full(),since=0,game={mode:'2p',lvl:0,clock:'0',fen:''},hist,log=[];
${['const same=','const first=','const fen='].map(a=>cut(a,'\n//')).join('\n')}\n${cut('function after(','\n/* who one can')}
const cur=()=>hist[hist.length-1],options=(h=cur())=>legal(h.s),ending=()=>won(cur().s)||!options().length;
${cut('const rights=','\n// end of the cheats')}
${cut('const isPromo=','\nfunction play(')}\n${cut('let was_=null;','\nconst snap=')}\n${cut('function revive(','\nfunction resume(')}
game.fen=fen(startState());hist=[first(board(game.fen))];
return{set(f){game.fen=f;hist=[first(board(f))];log=[]},play:u=>{const m=options().find(m=>sqName(m.f)+sqName(m.t)==u.slice(0,4));if(!m)throw Error(u+' is not allowed');add(u[4]?{...m,p:u[4]}:m)},any:()=>{const l=options();if(!l.length||ending())return false;let m=l[Math.random()*l.length|0];if(has('illegal')&&!cur().s.skip){const c=rights().includes(cur().s.turn)&&Math.random()<.2?cheats(cur().s):[];m=c.length?{...c[Math.random()*c.length|0],x:1+(Math.random()<.5)}:Math.random()<.1?{...m,x:3}:m}if(has('chaos')&&m.f!=m.t&&Math.random()<.3)m={...m,x:{k:['gem','oops','crime','fbi','what'][Math.random()*5|0],r:Math.random()*1e6|0}};add(m);return true},cheats:f=>cheats(cur().s,f),undo(){hist.pop();log.pop()},over:()=>!!won(cur().s),save:()=>JSON.stringify(state()),load:t=>revive(JSON.parse(t)),get s(){return cur().s},get log(){return log},look:()=>JSON.stringify(hist.map(h=>[h.s,h.at,h.key]))}`)(X,rules,on,ids)};
const there_and_back=(...ids)=>{for(let g=0;g<12;g++){const d=desk(...ids),seen=[d.look()];for(let i=0;i<80&&d.any();i++)seen.push(d.look());
const t=d.save(),e=desk(...ids);e.load(t);assert.equal(e.look(),seen.at(-1),ids+': the save');for(let i=seen.length-1;i--;){e.undo();assert.equal(e.look(),seen[i],ids+': a step back')}}};
there_and_back('illegal');there_and_back('chaos');
{const X=under('chaos'),i=q=>'abcdefgh'.indexOf(q[0])+8*(8-q[1]),at=(f,more)=>({...board(f),...more}),go=(s,u,x)=>{const m=X.legal(s).find(m=>m.f==i(u)&&m.t==i(u.slice(2)));assert.ok(m,u);return X.make(s,{...m,...x&&{x:{k:x,r:5}}})},to=(s,q)=>X.legal(s).filter(m=>m.f==i(q)).map(m=>X.sqName(m.t)).sort()+'',lit=s=>s.fires.map(e=>X.sqName(e.q)+e.n)+'';
assert.equal(count(X,X.startState(),3),8902); // no label, no change
// fire: once the man has left, for two turns, nobody enters nor goes through
let s=go(at('4k2r/8/8/8/3Q4/8/8/4K3 w - -'),'d4h4','oops');assert.equal(lit(s),'h4-1');s=go(s,'h8h4');assert.equal(lit(s),'h44');s=go(s,'e1d1');s=go(s,'h4h8');assert.equal(lit(s),'h42');assert.ok(!to({...s,turn:'b'},'h8').includes('h4')&&to({...s,turn:'b'},'h8').includes('h5')&&!to({...s,turn:'b'},'h8').includes('h3'));s=go(s,'d1e1');s=go(s,'e8d8');assert.equal(lit(s),'');
// a fire that keeps the king of whoever has just moved out of check waits; without any other move, one passes, and in check the flames let through
s=X.make(at('k3r3/8/8/8/8/8/P7/4K3 w - -',{fires:[{q:i('e4'),n:1}]}),{f:i('a2'),t:i('a3')});assert.equal(lit(s),'e41');
s=at('8/8/8/8/8/p1k5/P7/K7 w - -');assert.equal(to(s,'a1'),'b1');s.fires=[{q:i('b1'),n:3}];assert.deepEqual(X.legal(s),[{f:i('a1'),t:i('a1')}]);
s=at('8/8/8/8/8/p1k5/P7/K6r w - -',{fires:[]});assert.equal(X.legal(s).length,0);assert.ok(X.inCheck(s));
s=at('k7/8/8/8/3b4/P7/P7/K7 w - -',{fires:[{q:i('b1'),n:3}]});assert.equal(to(s,'a1'),'b1');
// prison: three turns, then the same square, or the nearest one. Never the king
s=go(at('4k3/p7/8/8/8/8/P7/R3K3 w - -'),'a1d1','crime');assert.equal(s.b[i('d1')],'');for(const u of['e8f8','e1e2','f8e8','e2d1','e8f8'])s=go(s,u);assert.equal(s.jail[0].n,1);s=go(s,'d1d2');assert.equal(s.jail.length,0);assert.equal(s.b[i('d1')],'R');
s=go(at('4k3/p7/8/8/8/8/P7/R3K3 w - -'),'a1d1','crime');for(const u of['e8f8','e1e2','f8e8','e2d1','e8f8','a2a3'])s=go(s,u);assert.equal(s.b[i('d1')],'K');assert.equal(s.b.filter(p=>p=='R').length,1);assert.ok(['c1','e1','c2','d2','e2'].some(q=>s.b[i(q)]=='R'));
s=go(at('4k3/p7/8/8/8/8/P7/R3K3 w - -'),'e1e2','crime');assert.equal(s.b[i('e2')],'K');assert.ok(s.off);
s=X.make(at('4r1k1/8/8/8/8/8/4R3/4K3 w - -'),{f:i('e2'),t:i('e3'),x:{k:'crime',r:1}});assert.equal(s.b[i('e3')],'R');assert.ok(s.off); // the rook covers its king: it stays
s=go(at('4k3/p7/8/8/8/8/P7/R3K3 w - -'),'a1d1','fbi');assert.deepEqual(s.fbi,{c:'w',r:5});s=go(s,'a7a6');assert.equal(s.fbi.c,s.turn);s=go(s,'e1e2');assert.equal(s.fbi,null);
// whatever falls on the game: both kings are there, none is left to be taken, no pawn on the last rows, and nobody is without a move because of an effect
for(let g=0;g<40;g++){const d=desk('chaos');for(let n=0;n<90;n++){const more=d.any(),s=d.s,men=[...s.b.filter(Boolean),...s.jail||[]].length;
assert.ok(s.b.includes('K')&&s.b.includes('k')&&!X.inCheck({...s,turn:s.turn=='w'?'b':'w'}));assert.ok(men<=32&&!s.b.some((p,q)=>'pP'.includes(p||'-')&&(q<8||q>55)));if(!more){if(!X.inCheck(s)&&!d.over())assert.ok(!s.jail?.some(e=>X.isW(e.p)==(s.turn=='w')));break}}}}
{const X=under('illegal'),at=(f,sly='wbWB')=>({...board(f),sly}),i=q=>'abcdefgh'.indexOf(q[0])+8*(8-q[1]),go=(s,u,x)=>X.make(s,{f:i(u),t:i(u.slice(2)),x}),d=desk('illegal'),can=(f,u)=>{d.set(f+' 0 1');return d.cheats(i(u)).some(m=>m.t==i(u.slice(2)))};
assert.equal(count(X,X.startState(),3),8902); // honest, nothing changes
assert.ok(can('4k3/8/8/4p3/8/8/P7/R3K3 w - -','a1e5'));assert.ok(!can('4k3/8/8/8/8/8/P7/R3K3 w - -','a1e8'),'a king');assert.ok(!can('4k3/8/8/8/8/8/P7/R3K3 w - -','a1a2'),'its own man');assert.ok(!can('4k3/8/8/8/8/8/P7/R3K3 w - -','a1b1'),'an honest move');
assert.ok(!can('4r1k1/8/8/8/8/8/4R3/4K3 w - -','e2a2'),'its own king in check');assert.ok(!can('4k3/8/8/8/8/8/P7/R3K3 w - -','a2a8'),'a promotion');assert.ok(!can('4k3/8/8/8/8/8/P7/R3K3 w - -','e1c1'));
let s=go(at('4k3/8/8/4p3/8/8/P7/R3K3 w - -'),'a1e5',1);assert.equal(s.sly,'bWB');assert.equal(s.b[i('e5')],'R');
s=go(at('4k3/8/8/4p3/8/8/P7/R3K3 w Q -'),'a1e5',2);assert.deepEqual([s.b[i('a1')],s.b[i('e5')],s.turn,s.cr,s.sly,!!s.skip],['','p','b','','bWB',false]); // caught: the man goes, what it took comes back
s=go(at('4k3/8/8/4p3/8/8/P7/4K3 w - -'),'e1e4',2);assert.deepEqual([s.b[i('e1')],s.turn,!!s.skip],['K','b',false]); // a king only loses the turn
s=go(at('4k3/8/8/8/8/8/P7/R3K3 w - -'),'a1b1',3);assert.equal(s.sly,'wWB');assert.equal(go(at('4k3/8/8/8/8/8/P7/R3K3 w - -','wWB'),'a1b1',3).sly,'wW'); // a wrong accusation
s=go(at('4r1k1/8/8/8/8/8/4R3/4K3 w - -'),'e2e8',2);assert.ok(s.skip&&!s.b[i('e2')]);assert.equal(X.legal(s).length,1);s=X.make(s,X.legal(s)[0]);assert.equal(s.turn,'w');assert.ok(!s.skip&&X.inCheck(s)); // without the rook the king would hang: white plays again at once
// whatever is tried, called out or not, no king is ever left to be taken
for(let g=0;g<30;g++){const d=desk('illegal');for(let n=0;n<60&&d.any();n++)if(!d.s.skip)assert.ok(!X.inCheck({...d.s,turn:d.s.turn=='w'?'b':'w'}))}}
there_and_back('roulette');there_and_back('melange','roulette');
{const X=under('roulette'),at=(f,law)=>({...board(f),law}),to=(s,q)=>X.legal(s).filter(m=>X.sqName(m.f)==q).map(m=>X.sqName(m.t)).sort()+'';
assert.equal(count(X,X.startState(),3),8902); // as usual, until something is drawn
assert.equal(to(at('4k3/8/8/8/4P3/8/P7/4K3 w - -','recule'),'e4'),'e3,e5');assert.equal(to(at('4k3/8/8/8/4P3/8/P7/4K3 w - -','recule'),'a2'),'a3,a4');assert.equal(to(at('4k3/8/8/4p3/8/8/8/4K3 b - -','recule'),'e5'),'e4,e6');
assert.equal(to(at('4k3/8/8/8/8/8/1P6/N3K3 w - -','fous'),'a1'),'');assert.equal(to(at('4k3/8/8/8/8/2p5/8/N3K3 w - -','fous'),'a1'),'b2,c3');assert.equal(X.inCheck(at('4k3/8/8/1N6/8/8/8/4K3 b - -','fous')),true);assert.equal(X.inCheck(at('4k3/2N5/8/8/8/8/8/4K3 b - -','fous')),false);
assert.equal(to(at('4k3/8/8/8/8/8/8/R5K1 w - -','tours'),'a1'),'a2,a3,a4,b1,c1,d1');assert.equal(X.inCheck(at('R3k3/8/8/8/8/8/8/4K3 b - -','tours')),false);assert.equal(X.inCheck(at('1R2k3/8/8/8/8/8/8/4K3 b - -','tours')),true);assert.equal(X.inCheck(at('Q2Rk3/8/8/8/8/8/8/4K3 b - -','tours')),true);assert.equal(X.inCheck(at('QR3k2/8/8/8/8/8/8/4K3 b - -','tours')),false);
assert.equal(X.legal(at('4k3/8/8/3p4/4P3/8/8/4K3 w - -','prises')).length,1);assert.equal(X.legal(at('4k3/8/8/8/4P3/8/8/4K3 w - -','prises')).length,6);
// a draw comes with every tenth move and only when it is played, brings another rule, and leaves nobody in check who has just moved
const seen=new Set;for(let g=0;g<40;g++){const d=desk('roulette');for(let i=0;i<70;i++){const was=d.s;if(!d.any())break;const s=d.s;assert.equal(s.tick,i+1);if(s.tick%10)assert.equal(s.law,was.law||'');else{seen.add(s.law);if(s.law!=was.law){assert.ok(!X.inCheck({...s,turn:s.turn=='w'?'b':'w'})&&X.legal(s).length)}}}}assert.equal(seen.size,4);
for(let x=1;x<60;x++){const s=X.make({...at('1n5K/8/8/8/8/k7/8/8 b - -','tours'),tick:9},{f:40,t:32,x});assert.ok(!X.inCheck({...s,turn:'b'}))}}
there_and_back('quiperd');there_and_back('melange');there_and_back('melange','quiperd');
{const d=desk('quiperd');d.set('8/P6r/8/8/8/8/8/8 w - - 0 1');d.play('a7a8k');assert.equal(d.s.b[0],'K');const e=desk('quiperd');e.load(d.save());assert.equal(e.look(),d.look())}
console.log('ok');
