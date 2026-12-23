// Opened with ?mesure: plays each animation in several versions of the look, and shows how the device keeps up. Nothing is sent anywhere
(async()=>{
  const $=q=>document.querySelector(q),wait=ms=>new Promise(r=>setTimeout(r,ms)),css=document.head.appendChild(document.createElement('style'));
  const box=document.body.appendChild(document.createElement('pre'));
  box.style.cssText='position:fixed;z-index:999;inset:auto 0 0;margin:0;padding:10px;background:#000;color:#fff;font:11px/1.45 ui-monospace,monospace;white-space:pre-wrap';
  const say=t=>box.textContent=t;
  const run=async(act,ms=1000)=>{ // images shown per second, and the longest wait between two of them
    const gaps=[];let last=performance.now(),on=true;const f=()=>{const n=performance.now();gaps.push(n-last);last=n;if(on)requestAnimationFrame(f)};
    requestAnimationFrame(f);act();await wait(ms);on=false;await wait(120);
    return`${Math.round(gaps.length*1000/ms)}/${Math.round(Math.max(...gaps))}`};
  const click=q=>()=>$(q).dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,detail:1})),go=h=>()=>location.hash=h;
  const acts=[['Ouvrir',click('#new')],['Fermer',click('#shut')],['Pièces',go('#pieces')],['Défile',()=>{let y=0;const s=()=>{scrollTo({top:y+=9,behavior:'instant'});if(y<540)requestAnimationFrame(s)};s()}],['Jouer',go('#jouer')],['Focus',click('#zen')],['Sortie',click('#zen')]];
  const looks=[['actuel',''],['avec flou','.tabs{-webkit-backdrop-filter:blur(14px) saturate(180%)!important}'],['sans ombre','*,*::before,*::after{box-shadow:none!important}'],['sans décor','.bg svg{display:none}'],['sans pièces','.men{display:none}']];
  if(location.hash&&location.hash!='#jouer'){location.hash='#jouer';await wait(1500)}
  say('Mesure dans 3 s. Ne pas toucher.');await wait(3000);
  const rest=await run(()=>{}),out=[];
  for(const[name,look]of looks){
    css.textContent=look;await wait(500);const got=[];
    for(const[what,act]of acts){say(`Mesure : ${name}, ${what}`);got.push(what+' '+await run(act));await wait(250)}
    out.push(name.toUpperCase()+'\n '+got.join('  '))}
  css.textContent='';
  say(`ROOK, images par seconde / plus long arrêt en ms\nrepos ${rest}  écran ${innerWidth}x${innerHeight} @${devicePixelRatio}\n${out.join('\n')}\n${navigator.userAgent.replace(/.*?\((.*?)\).*?(Version\/\S+|Chrome\/\S+).*/,'$1 $2')}\nTerminé : faire une capture d’écran.`);
})();
