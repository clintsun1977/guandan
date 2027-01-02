/* A planned update is a hand-off between two pages of the same tab. Only the host (or solo player)
   keeps a table snapshot. Everyone else gets a ticket for their own seat or spectator connection. */
const TableReturn=(()=>{
  const KEY='guandan-update-table-v1',KEEP=10*60*1000;
  const isCode=s=>typeof s==='string'&&/^\d{4}$/.test(s);
  function clear(){try{sessionStorage.removeItem(KEY)}catch(_){}}
  function save(data){
    const match=ML.g===G?{id:ML.id,seats:ML.seats,base:ML.base}:null;
    sessionStorage.setItem(KEY,JSON.stringify({...data,at:Date.now(),nick:myNick,match,privacyNotice:NET.privacyNotice}));
  }
  function prepare(hash){
    if(!DIRS.includes(myDir))throw Error('Seat missing');
    const contacts=new Map(),tableId=crypto.randomUUID();
    const data={hash,tableId,mode:NET.mode,dir:myDir,rules:RULES,snap:snapG()};
    if(NET.mode==='host'){
      const seats=[],specs=[];
      for(const v of NET.conns.values()){
        if(!v.dir)continue;
        const ticket=crypto.randomUUID();
        seats.push([v.dir,ticket]);
        contacts.set(v.conn,{dir:v.dir,ticket});
      }
      for(const v of NET.specs.values()){
        const ticket=crypto.randomUUID();
        specs.push({ticket,sid:v.sid,quiet:!!v.quiet,muted:!!v.muted,want:!!v.want});
        contacts.set(v.conn,{spectator:true,ticket});
      }
      if(!isCode(NET.code)||seats.length!==NET.humans.size-1)throw Error('Room is changing');
      Object.assign(data,{code:NET.code,names:NET.names,humans:[...NET.humans],seats,specs});
    }
    save(data);
    return{contacts,tableId};
  }
  function reserve(m){
    const code=SPEC?NET.specCode:NET.lastCode;
    if(!isCode(code)||!!m.spectator!==SPEC||(!SPEC&&m.dir!==myDir)||!m.ticket)throw Error('Seat changed');
    save({mode:'guest',hash:m.hash,tableId:m.tableId,code,dir:myDir,spectator:SPEC,ticket:m.ticket});
  }
  function restored(o){
    if(o.match)Object.assign(ML,o.match,{g:G});
    clear();
  }
  function restoreTable(o){
    lobbyMode=o.mode;
    myDir=o.dir;
    applyTableRules(o.rules);
    if(o.mode==='host'){
      Object.assign(NET,{started:true,peerOpen:true,code:o.code,names:o.names,returnId:o.tableId,
        returnSeats:new Map(o.seats),returnSpecs:new Map(o.specs.map(s=>[s.ticket,s])),
        specSeq:Math.max(9,...o.specs.map(s=>s.sid))});
      enterOnline('host',myDir,o.names);
      setHumans(o.humans,o.names);
      // Seats held during the update still count towards the next deal. As after an ordinary
      // disconnect, a player who never came back can rejoin a computer-controlled seat later.
      setTimeout(expireReservations,60000);
    }else{
      $('#myName').textContent=myNick;
      $('#lobby').hidden=true;
    }
    restoreSnap(o.snap);
    G.nextReady=[];
    restored(o);
    render();showResult();botPreload();
  }
  function expireReservations(){
    const wasFull=spectatorSlotsFull();
    NET.returnSpecs.clear();
    if(wasFull&&!spectatorSlotsFull())broadcastSpecs();
    if(!NET.returnSeats.size)return;
    const missing=new Set([...NET.returnSeats.keys()].map(dir=>absOf(dir,NET.hostDir)));
    const list=[...NET.humans].filter(a=>!missing.has(a));
    NET.returnSeats.clear();
    act({k:'humans',list,names:NET.names});
    if($('#panel').dataset.kind==='result')showResult();
    setMsg('未连回的座位暂由电脑接替，玩家仍可回到原座位');
  }
  // PeerJS can take a while to release the old ID. Never allocate a new number, and never
  // send a ticket or join a different table which happens to have acquired that number.
  function connect(o){
    const host=o.mode==='host',until=Date.now()+120000;
    $('#lobby').hidden=true;
    showPanel('<h2>正在回到 '+o.code+' 号房间</h2><p class="muted">正在恢复座位和牌局进度…</p>');
    function attempt(){
      if(Date.now()>until||!window.Peer){
        showPanel('<h2>暂时无法回到 '+o.code+' 号房间</h2><p class="muted">请检查网络后重试。</p>'+
          '<div class="btns"><button class="btn primary" id="retryReturn">重试</button><button class="btn" id="cancelReturn">回到大厅</button></div>');
        $('#retryReturn').onclick=()=>location.reload();
        $('#cancelReturn').onclick=()=>{clear();location.reload()};
        return;
      }
      let peer,done=false,conn,requested=false;
      const timer=setTimeout(retry,12000);
      function retry(){
        if(done)return;
        done=true;clearTimeout(timer);
        NET.peer=null;NET.hostConn=null;
        try{peer?.destroy()}catch(_){}
        setTimeout(attempt,1800);
      }
      function opened(){
        done=true;clearTimeout(timer);keepSignal(peer);
      }
      try{peer=host?new Peer(ROOM_PREFIX+o.code,PEER_OPTS):new Peer(PEER_OPTS)}catch(_){retry();return}
      NET.peer=peer;
      peer.on('error',retry);
      if(host)hostListen(peer);
      else peer.on('call',c=>VC.incoming(c));
      peer.on('open',()=>{
        if(done||conn)return;
        if(host){opened();restoreTable(o);return}
        const onData=o.spectator?specOnData:guestOnData;
        try{conn=peer.connect(ROOM_PREFIX+o.code,{reliable:true})}catch(_){retry();return}
        if(!conn){retry();return}
        NET.hostConn=conn;
        conn.on('close',()=>{if(!done)retry();else if(NET.hostConn===conn)hostGone(true)});
        conn.on('data',d=>{
          if(NET.hostConn!==conn||!d)return;
          if(done){onData(d);return}
          if(d.t==='lobby'){
            if(requested||!d.started||d.tableId!==o.tableId||d.hash!==APP_HASH){retry();return}
            requested=true;
            conn.send({t:o.spectator?'watch':'sit',name:o.nick,dir:o.dir,ticket:o.ticket,ver:VERSION});
          }else if(requested&&d.t===(o.spectator?'spec':'resume')){
            if(!o.spectator&&d.dir!==o.dir){retry();return}
            opened();
            if(o.spectator)NET.specCode=o.code;
            else{NET.lastCode=o.code;lobbyMode='join'}
            onData(d);
            restored(o);
          }
        });
      });
    }
    attempt();
  }
  function restore(){
    try{
      const o=JSON.parse(sessionStorage.getItem(KEY)||'null');
      if(!o)return false;
      const url=new URL(location.href);
      if(!(Date.now()-o.at<KEEP)||url.searchParams.get('v')!==o.hash||
         !['host','guest','solo'].includes(o.mode)||(o.mode!=='solo'&&!isCode(o.code))||
         (!o.spectator&&!DIRS.includes(o.dir))){clear();return false}
      // A CDN may publish version.json before the new page reaches this browser.
      // Bypass a stale entry once without dropping the saved table or looping.
      if(APP_HASH!==o.hash&&!o.retried){
        sessionStorage.setItem(KEY,JSON.stringify({...o,retried:true}));
        url.searchParams.set('_',Date.now());location.replace(url.href);return true;
      }
      myNick=o.nick;$('#nick').value=myNick;
      if(o.mode==='solo')restoreTable(o);
      else if(o.spectator)connect(o);
      else Privacy.online(()=>connect(o),clear,o.privacyNotice);
      return true;
    }catch(_){clear();return false}
  }
  return{prepare,reserve,restore,clear};
})();
