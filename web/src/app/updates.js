/* A release waits for the whole match (2 through A), never interrupting a round or its result animation. */
const AppUpdates=(()=>{
  const valid=hash=>typeof hash==='string'&&/^c1977[0-9a-f]{5}$/.test(hash);
  const supported=()=>/^https?:$/.test(location.protocol)&&APP_HASH!=='dev';
  let pending=null,checking=false,reloadRequested=false,reloading=false;
  const isSafe=()=>!G||G.phase==='start'||G.phase==='over'&&(reloadRequested||$('#panel')?.dataset.kind==='result');
  function alreadyTried(hash){
    try{const a=JSON.parse(sessionStorage.getItem('guandan-update-attempt')||'null');return a?.hash===hash&&Date.now()-a.at<120000}catch(_){return false}
  }
  function accept(value){
    if(!valid(value?.hash)||value.hash===APP_HASH||alreadyTried(value.hash))return false;
    pending={hash:value.hash,version:String(value.version||'').slice(0,24)};return true;
  }
  function atBoundary(){
    if(!pending||reloading||!isSafe()||TEST&&!SPEC||NET.mode==='guest'&&!reloadRequested)return false;
    reloading=true;
    const note=document.createElement('div');note.className='app-update-note';note.setAttribute('role','status');
    note.textContent=G?.phase==='over'?'这一把已结束，正在更新到最新版…':'正在更新到最新版…';document.body.appendChild(note);
    if(NET.mode==='host')broadcast({t:'update-reload',...pending});
    setTimeout(()=>{
      try{sessionStorage.setItem('guandan-update-attempt',JSON.stringify({hash:pending.hash,at:Date.now()}))}catch(_){}
      const url=new URL(location.href);url.searchParams.set('v',pending.hash);location.replace(url.href);
    },3000);
    return true;
  }
  async function check(){
    if(!supported()||checking||reloading)return;
    checking=true;
    try{
      const url=new URL('version.json',location.href);url.searchParams.set('_',Date.now());
      const response=await fetch(url,{cache:'no-store'});
      if(!response.ok)return;
      if(!accept(await response.json()))return;
      if(NET.mode==='host')broadcast({t:'update-pending',...pending});
      else if(NET.mode==='guest'&&NET.hostConn?.open)NET.hostConn.send({t:'update-check'});
      atBoundary();
    }catch(_){}finally{checking=false}
  }
  function receive(message){
    if(!['update-pending','update-reload'].includes(message?.t)||!accept(message))return;
    if(message.t==='update-reload')reloadRequested=true;
    atBoundary();
  }
  // The next match cannot begin while the host has already scheduled the completed match's update.
  function beforeNext(){if(pending&&isSafe()&&(!TEST||SPEC)&&(NET.mode!=='guest'||reloadRequested)){atBoundary();return true}return false}
  setTimeout(check,15000);setInterval(check,60000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
  addEventListener('online',check);
  return{check,receive,atBoundary,beforeNext};
})();
