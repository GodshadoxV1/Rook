// node essai.mjs <port>: plays essai.js in the page of a debug apk, reached through adb forward tcp:<port> localabstract:webview_devtools_remote_<pid>
import{readFileSync}from'node:fs';
let page;for(let i=0;!page;i++){try{page=(await(await fetch(`http://127.0.0.1:${process.argv[2]}/json`)).json()).find(p=>p.type=='page')}catch(e){if(i>30)throw e}if(!page){if(i>30)throw Error('no page');await new Promise(r=>setTimeout(r,1000))}} // a slow emulator opens the program before its page answers
const ws=new WebSocket(page.webSocketDebuggerUrl);
ws.onopen=()=>ws.send(JSON.stringify({id:1,method:'Runtime.evaluate',params:{expression:`(async()=>{${readFileSync(new URL('../essai.js',import.meta.url),'utf8')}\n})()`,awaitPromise:true,returnByValue:true}}));
ws.onmessage=e=>{const{id,result}=JSON.parse(e.data);if(id==1){console.log('ESSAI',result.result.value??JSON.stringify(result));process.exit(/"ok":true/.test(result.result.value)?0:1)}};
ws.onclose=()=>{console.log('ESSAI KO: the page has gone');process.exit(1)};
