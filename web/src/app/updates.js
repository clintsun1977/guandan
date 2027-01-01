/* Finish the current deal and show the result on every page before replacing any of them. */
const AppUpdates=(()=>{
  const valid=hash=>typeof hash==='string'&&/^c1977[0-9a-f]{5}$/.test(hash);
  const supported=()=>/^https?:$/.test(location.protocol)&&APP_HASH!=='dev';
  const settled=()=>['roundEnd','over'].includes(G?.phase)&&!$('#overlay').hidden&&$('#panel').dataset.kind==='result';
  const idle=()=>G?.phase==='start'&&!NET.peer&&!$('#lobby').hidden;
  let pending=null,checking=false,departure=null,leaving=false,note;
  function alreadyTried(hash){
    try{const a=JSON.parse(sessionStorage.getItem('guandan-update-attempt')||'null');return a?.hash===hash&&Date.now()-a.at<120000}catch(_){return false}
  }
  function status(text){
    if(!note){
      note=document.createElement('div');note.className='app-update-note';note.setAttribute('role','status');
      document.body.appendChild(note);
    }
    note.textContent=text;
    const button=$('#nextBtn');
    if(button&&settled())button.disabled=!!departure||leaving||G.nextReady?.includes(0);
  }
  function reload(){
    leaving=true;
    const hash=pending.hash;
    status(departure?'正在更新，稍后自动回到原牌桌…':'正在更新到最新版…');
    setTimeout(()=>{
      // A player may have taken a seat since the idle lobby check.
      if(!departure&&!idle()){leaving=false;note.remove();note=null;return}
      try{sessionStorage.setItem('guandan-update-attempt',JSON.stringify({hash,at:Date.now()}))}catch(_){}
      try{NET.peer?.destroy()}catch(_){}
      const url=new URL(location.href);url.searchParams.set('v',hash);location.replace(url.href);
    },3000);
  }
  function cancel(){
    if(leaving)return;
    if(departure?.contacts){
      for(const conn of departure.contacts.keys())if(conn.open){
        try{conn.send({t:'update-cancel',tableId:departure.tableId})}catch(_){}
      }
    }
    TableReturn.clear();
    departure=null;pending=null;
    status('暂时无法保存全桌进度，已推迟更新，可以继续打牌');
    const n=note;note=null;setTimeout(()=>n.remove(),4000);
    if(settled())setTimeout(startNextIfReady,0);
  }
  function disconnect(conn){
    if(departure&&!leaving&&(conn===NET.hostConn||departure.contacts?.has(conn)))cancel();
  }
  function commit(){
    const {contacts,tableId}=departure;
    if([...contacts.keys()].some(c=>!c.open)||NET.swap||NET.swapIn||
       NET.mode==='host'&&[...NET.conns.values(),...NET.specs.values()].some(v=>(v.dir||v.sid)&&!contacts.has(v.conn))){
      cancel();return;
    }
    for(const conn of contacts.keys())conn.send({t:'update-reload',tableId,...pending});
    reload();
  }
  function reply(conn,d){
    if(leaving||!departure?.contacts?.has(conn)||d.tableId!==departure.tableId)return;
    if(!d.ok){cancel();return}
    departure.contacts.get(conn).ready=true;
    if([...departure.contacts.values()].every(v=>v.ready))commit();
  }
  function atBoundary(){
    if(leaving||!pending||TEST&&!SPEC)return;
    if(idle()){reload();return}
    if(!settled())return;
    if(NET.mode==='guest'){
      if(departure&&!departure.ready&&NET.hostConn?.open){
        departure.ready=true;
        NET.hostConn.send({t:'update-ready',tableId:departure.tableId,ok:true});
        status('已保留座位，等待全桌更新…');
      }
      return;
    }
    if(departure||NET.swap||NET.swapIn||NET.resumeQ?.length||NET.returnSeats?.size||
       [...NET.specs.values()].some(s=>!s.ready))return;
    try{
      const plan=departure=TableReturn.prepare(pending.hash);
      if(!plan.contacts.size){commit();return}
      status('正在保存牌局，等待所有人结算…');
      for(const [conn,seat] of plan.contacts){
        conn.send({t:'update-prepare',tableId:plan.tableId,...pending,...seat});
      }
      setTimeout(()=>{if(departure===plan&&!leaving)cancel()},20000);
    }catch(_){cancel()}
  }
  async function check(){
    if(!supported()||checking||leaving||departure||TEST&&!SPEC)return;
    checking=true;
    try{
      const url=new URL('version.json',location.href);url.searchParams.set('_',Date.now());
      const response=await fetch(url,{cache:'no-store'});
      if(!response.ok)return;
      const value=await response.json();
      if(departure||leaving||!valid(value?.hash)||value.hash===APP_HASH||alreadyTried(value.hash))return;
      pending={hash:value.hash,version:String(value.version||'').slice(0,24)};
      if(NET.mode==='guest'&&NET.hostConn?.open)NET.hostConn.send({t:'update-check'});
      atBoundary();
    }catch(_){}finally{checking=false}
  }
  function receive(m){
    if(NET.mode!=='guest'||leaving)return;
    if(m.t==='update-cancel'&&departure&&m.tableId===departure.tableId){cancel();return}
    if(!valid(m.hash)||!m.tableId)return;
    // Even a spectator already on the target build must reconnect to the new host.
    if(m.t==='update-prepare'&&!departure){
      try{TableReturn.reserve(m)}catch(_){
        NET.hostConn.send({t:'update-ready',tableId:m.tableId,ok:false});return;
      }
      pending={hash:m.hash};
      const plan=departure={tableId:m.tableId};
      setTimeout(()=>{if(departure===plan&&!leaving)cancel()},30000);
      atBoundary();
    }else if(m.t==='update-reload'&&departure?.ready&&m.tableId===departure.tableId&&m.hash===pending.hash)reload();
  }
  function beforeNext(){
    if(!departure&&!leaving)atBoundary();
    return !!departure||leaving;
  }
  setTimeout(check,15000);setInterval(check,60000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
  addEventListener('online',check);
  return{check,receive,reply,disconnect,atBoundary,beforeNext,reloading:()=>leaving&&!!departure};
})();
