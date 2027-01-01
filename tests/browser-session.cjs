const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process');
const {pathToFileURL}=require('node:url');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
module.exports=async()=>{
  const profile=fs.mkdtempSync(path.join(os.tmpdir(),'guandan-browser-test-'));
  const chrome=spawn(process.env.CHROME_BIN||(process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'/usr/bin/chromium'),
    ['--headless','--disable-gpu','--no-first-run','--no-default-browser-check','--disable-background-networking',
      '--host-resolver-rules=MAP * 127.0.0.1','--user-data-dir='+profile,'--remote-debugging-port=0','about:blank'],{stdio:'ignore'});
  let port;const sockets=[];
  chrome.on('error',()=>{});
  const close=async()=>{for(const ws of sockets)ws.close();chrome.kill();await delay(200);
    try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:3})}catch(_){}};
  try{
    for(let i=0;i<100;i++){try{port=fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0];break}catch(_){await delay(100)}}
    if(!port)throw Error('Chrome did not start; set CHROME_BIN to its executable');
    async function page(){
      const target=await(await fetch('http://127.0.0.1:'+port+'/json/new?about:blank',{method:'PUT'})).json();
      const ws=new WebSocket(target.webSocketDebuggerUrl);sockets.push(ws);
      await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject});
      let seq=0;const pending=new Map();
      ws.onmessage=e=>{const value=JSON.parse(e.data),p=pending.get(value.id);if(p){pending.delete(value.id);value.error?p.reject(Error(JSON.stringify(value.error))):p.resolve(value.result)}};
      const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}))});
      const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
        if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
      await send('Page.enable');
      await send('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
      await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
      await send('Page.navigate',{url:pathToFileURL(path.join(__dirname,'../index.html')).href});
      for(let i=0;i<100;i++){if(await evaluate("typeof Emotes==='object'&&typeof NewYear==='object'"))return{send,evaluate};await delay(100)}
      throw Error('Game did not initialize');
    }
    return{page,close,delay};
  }catch(e){await close();throw e}
};
