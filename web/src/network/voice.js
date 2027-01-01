/* ---------- voice: the people at an online table talk to each other as on a conference call ---------- */
// every two people have their own audio line (the lower seat, in the host's numbering, calls the higher), so no voice
// goes through the host. A line starts with a silent track; turning the microphone on puts the real one in its place,
// and turning it off only silences it, so the lines stay up. Whose microphone is on goes round through the host
// (NET.mics, host's seat numbers); who is talking is measured on each page from the sound itself.
const VC=(()=>{
  const SPK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2z"/></svg>';
  const micIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="mic-live"><rect x="9" y="2" width="6" height="12" rx="3" fill="currentColor" stroke-width="1.4"/><path d="M5 10v1a7 7 0 0 0 14 0v-1"/></g><path class="mic-off" d="M9 5a3 3 0 0 1 6 0v6M9 9v2a3 3 0 0 0 4.8 2.4M5 10v1a7 7 0 0 0 11.9 5M19 12.5V10M2.5 2.5l19 19"/><path d="M12 18v4M9 22h6"/></svg>';
  for(const b of document.querySelectorAll('.mic-switch'))b.innerHTML=micIcon;
  document.querySelectorAll('.vc').forEach(e=>e.innerHTML=SPK);
  let active=false,peers={},ac=null,blank=null,mic=null,on=false,timer=0;
  const lines=new Map(),meters=new Map(),heard=new Map(),talking=new Set(),waiting=[],buf=new Uint8Array(512);
  let lobbySeat=null,session=0,request=null;
  // Remember a deliberate mute for this room, including a page replacement
  // during an update. Never store permission grants or a microphone stream.
  const muteKey='guandan-quiet-room';
  let quietRoom='',homeMuted=false;
  try{quietRoom=sessionStorage.getItem(muteKey)||''}catch(_){}
  const room=()=>SPEC?NET.specCode:lobbyMode==='host'?(NET.peerOpen?NET.code:null):NET.lastCode;
  const isQuiet=()=>homeMuted||!!room()&&quietRoom===room();
  function quiet(value){
    if(SPEC)return;
    // Before joining, changing the switch is a preference only. It must
    // neither request a stream nor affect anyone else's microphone.
    if(!room()){homeMuted=value;if(value)return}
    else homeMuted=false;
    quietRoom=value?room():'';
    try{if(quietRoom)sessionStorage.setItem(muteKey,quietRoom);else sessionStorage.removeItem(muteKey)}catch(_){}
  }
  const me=()=>lobbySeat??(SPEC?NET.sid:toAbs(0));
  const seatOf=id=>+Object.keys(peers).find(a=>peers[a]===id);
  const notice=t=>$('#lobby').hidden?setMsg(t,true):lobbyStatus(t,true);
  const audioMode=type=>{try{if(navigator.audioSession)navigator.audioSession.type=type}catch(_){}};
  // numbers from 10 up are spectators; muted: spectators the host has switched off (their line is not played); locked: this page's own voice is off
  let muted=new Set(),locked=false;
  const ctx=()=>{if(!ac){const AC=window.AudioContext||window.webkitAudioContext;if(AC)ac=new AC()}return ac};
  function track(){
    if(mic)return mic;
    try{
      if(!blank||blank.readyState==='ended')blank=ctx()?.createMediaStreamDestination().stream.getAudioTracks()[0];
      return blank;
    }catch(_){return null}
  }
  const here=a=>active&&!!peers[a]&&a!==me()&&(lobbySeat!==null||a>=10||isHumanSeat(toLocal(a)));
  function meter(a,stream){
    try{const c=ctx(),an=c.createAnalyser();an.fftSize=512;c.createMediaStreamSource(stream).connect(an);meters.set(a,an)}catch(_){}
  }
  function drop(a){
    const ln=lines.get(a);if(!ln)return;
    lines.delete(a);meters.delete(a);talking.delete(a);
    try{ln.call.close()}catch(_){}
    if(ln.audio){ln.audio.srcObject=null;ln.audio.remove()}
  }
  function wire(call,a){
    if(lines.has(a))drop(a);
    const ln={call,audio:null,got:false,seat:a};lines.set(a,ln);
    call.on('stream',st=>{
      const a=ln.seat;
      if(lines.get(a)!==ln)return;
      ln.got=true;
      if(!ln.audio){ln.audio=document.createElement('audio');ln.audio.autoplay=true;ln.audio.setAttribute('playsinline','');ln.audio.hidden=true;document.body.appendChild(ln.audio)}
      ln.audio.srcObject=st;ln.audio.muted=muted.has(a);ln.audio.play().catch(()=>{});
      meter(a,st);
    });
    const broke=()=>{const a=ln.seat;if(lines.get(a)!==ln)return;drop(a);retry(a)};
    call.on('close',broke);call.on('error',broke);
    setTimeout(()=>{if(!ln.got)broke()},10000);
  }
  // A suspended audio context or failed media connection must never block dealing.
  function retry(a){
    const epoch=session,id=peers[a];
    if(me()<a)setTimeout(()=>{
      const seat=seatOf(id);
      if(epoch===session&&here(seat)&&me()<seat&&!lines.has(seat))dial(seat);
    },3000);
  }
  function dial(a){
    if(!NET.peer||!here(a)||lines.has(a))return;
    try{
      const t=track();
      if(t){
        const call=NET.peer.call(peers[a],new MediaStream([t]),{metadata:{seat:me()}});
        if(call){wire(call,a);return}
      }
    }catch(_){}
    retry(a);
  }
  function answer(call){
    const a=seatOf(call.peer),t=track();
    if(here(a)&&t){
      try{call.answer(new MediaStream([t]));wire(call,a);return}catch(_){}
    }
    try{call.close()}catch(_){}
  }
  // A call can beat the roster message on a different WebRTC channel.
  function incoming(call){
    if(here(seatOf(call.peer))){answer(call);return}
    waiting.push(call);
    setTimeout(()=>{
      const i=waiting.indexOf(call);
      if(i>=0){waiting.splice(i,1);try{call.close()}catch(_){}}
    },8000);
  }
  function connect(p,seat){
    const self=seat??(SPEC?NET.sid:toAbs(0));
    if(window.claude||!window.Peer||!NET.peer||!p||p[self]!==NET.peer.id||Object.keys(p).length<2){
      if(active)stop();
      return;
    }
    if(homeMuted&&room())quiet(true);
    const own=meters.get(me());
    peers=p;lobbySeat=seat;active=true;
    // Remap connections by peer id when seats are swapped or randomly drawn.
    // No interrupted call or second microphone prompt on the first deal.
    const kept=[];
    for(const [a,ln] of [...lines]){
      const dest=seatOf(ln.call.peer);
      if(!here(dest)){drop(a);continue}
      kept.push([dest,ln,meters.get(a)]);
    }
    lines.clear();meters.clear();heard.clear();talking.clear();
    for(const [dest,ln,m] of kept){
      ln.seat=dest;lines.set(dest,ln);if(m)meters.set(dest,m);
    }
    if(mic&&own)meters.set(me(),own);
    paint();
    for(const c of waiting.splice(0))answer(c);
    for(const a in peers)if(+a>me()&&!lines.has(+a))dial(+a);
    if(!timer)timer=setInterval(listen,150);
    autoJoin();
  }
  function autoJoin(){
    // A spectator arriving, or an unseated guest connecting, cannot turn a
    // player's microphone on. A declined permission needs a manual retry.
    if(!active||SPEC||locked||!myDir||!room()||!Privacy.accepted()||isQuiet()||
        document.hidden||request||mic||on||!Object.keys(peers).some(a=>+a<4&&here(+a)))return;
    toggle(true);
  }
  function lobby(p){
    if($('#lobby').hidden)return;
    const seat=Object.keys(p||{}).find(a=>p[a]===NET.peer?.id);
    connect(seat===undefined?null:p,+seat);
  }
  function start(p){
    connect(p,null);
    if(active&&on)announce();
  }
  function stop(){
    session++;request=null;active=false;peers={};lobbySeat=null;
    for(const c of waiting.splice(0)){try{c.close()}catch(_){}}
    for(const a of [...lines.keys()])drop(a);
    if(mic){mic.stop();mic=null;audioMode('playback')}
    on=false;meters.clear();heard.clear();talking.clear();clearInterval(timer);timer=0;
    Sound.duck(false);paint();
  }
  // someone left the table: their line goes; once nobody else is left, voice ends
  function prune(){
    if(!active)return;
    for(const a of [...lines.keys()])if(!here(a))drop(a);
    if(Object.keys(peers).filter(a=>+a===me()||here(+a)).length<2)stop();else paint();
  }
  // who can be called changed (a spectator came or went): lines to those gone drop, new ones are called (the lower number calls)
  function update(p){connect(p,null)}
  function setMuted(ids){
    muted=new Set(ids);
    for(const [a,ln] of lines)if(ln.audio)ln.audio.muted=muted.has(a);
    paint();
  }
  // the host switched this spectator's voice off (or on again): the microphone goes quiet and stays so
  function lock(off){
    locked=off;if(off)request=null;
    if(off&&mic){on=false;mic.enabled=false;Sound.duck(false)}
    paint();
    if(off)setMsg('房主关闭了你的语音',true);
  }
  async function swap(ln,t){
    try{
      const sender=ln.call.peerConnection?.getSenders().find(x=>!x.track||x.track.kind==='audio');
      if(!sender)throw Error('No sender');
      await sender.replaceTrack(t);
    }catch(_){
      // Force a fresh negotiation with the new track instead of showing
      // a working microphone while the remote side still hears silence.
      const a=ln.seat;
      if(lines.get(a)===ln){drop(a);retry(a)}
    }
  }
  function announce(){
    if(lobbySeat!==null)return;
    if(isHost()){NET.mics[me()]=on;broadcast({t:'mics',m:NET.mics})}
    else if(NET.hostConn?.open)NET.hostConn.send({t:'mic',on});
  }
  function ended(t){
    if(mic!==t)return;
    quiet(true);on=false;mic=null;meters.delete(me());Sound.duck(false);audioMode('playback');
    const silent=track();
    for(const ln of lines.values())swap(ln,silent);
    announce();paint();notice('麦克风已中断，点麦克风图标重新连接');
  }
  async function toggle(automatic=false){
    if(!active){
      if(!$('#lobby').hidden){quiet(!isQuiet());paint()}
      return;
    }
    if(locked){notice('房主关闭了你的语音');return}
    if(request){
      // The user can still mute while a permission prompt is pending.
      request=null;quiet(true);paint();return;
    }
    wake();
    if(!mic){
      const token=request={};paint();
      try{
        audioMode('play-and-record');
        const st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
        if(request!==token||!active||locked){st.getTracks().forEach(t=>t.stop());return}
        const t=st.getAudioTracks()[0];
        if(!t||t.readyState==='ended')throw Error('No live microphone');
        mic=t;on=true;
        t.addEventListener('ended',()=>ended(t),{once:true});
        meter(me(),st);
        for(const ln of lines.values())swap(ln,t);
        for(const a in peers)if(+a>me()&&!lines.has(+a))dial(+a);
      }catch(error){
        if(request!==token)return;
        quiet(true);
        if(!automatic)document.dispatchEvent(new Event('guandan:mic-denied'));
        notice(automatic?'未开麦，可继续打牌或点麦克风图标重试':error.name==='NotAllowedError'?'请在系统或浏览器设置中允许使用麦克风，再点麦克风图标':'麦克风暂不可用，请检查设备后重新连麦');
        return;
      }finally{
        if(request===token)request=null;
        if(!mic&&!request)audioMode('playback');
        paint();
      }
    }else on=!on;
    mic.enabled=on;quiet(!on);
    Sound.duck(on);announce();paint();wake();
  }
  // a speaker shows while the sound on someone's line (or your own microphone) is loud enough, and for a moment after
  function listen(){
    const now=Date.now();let changed=false;
    for(const [a,an] of meters){
      an.getByteTimeDomainData(buf);
      let sum=0;for(let i=0;i<buf.length;i++){const v=(buf[i]-128)/128;sum+=v*v}
      if(Math.sqrt(sum/buf.length)>.035)heard.set(a,now);
      const t=now-(heard.get(a)||0)<400&&(a===me()?on:!!NET.mics[a]);
      if(t!==talking.has(a)){t?talking.add(a):talking.delete(a);changed=true}
    }
    if(changed)paint();
  }
  function paint(){
    const ready=!active&&!isQuiet();
    $('#micState').textContent=request?'连接中':on?'已开麦':ready?'入座自动开麦':'已静音';
    for(const id of ['micBtn','lobbyMic']){
      const b=$('#'+id);
      if(id!=='lobbyMic')b.hidden=!active||lobbySeat!==null;
      const enabled=!!(on||request||(ready&&id==='lobbyMic'));
      b.classList.toggle('on',enabled);b.classList.toggle('off',locked);
      b.setAttribute('aria-pressed',String(enabled));
      b.title=locked?'房主已关闭你的语音':on?'麦克风已开启，点此静音':enabled?'入座时自动开麦，点此关闭':active?'点此开麦，房间里的人都能听到你':'入座时保持静音，点此开启自动开麦';
    }
    if(typeof syncPauseMic==='function')syncPauseMic();
    paintSpecs();
    for(let q=0;q<4;q++){
      const el=$(q?`#seat${q} .vc`:'#myVc');if(!el)continue;
      const a=toAbs(q),mine=q===0&&!SPEC?on:!!NET.mics[a];
      // (no 闭麦 label anywhere: a plate shows only a mic flashing while its player talks)
      // every person at the table has the mark in their plate: lit while their microphone is on, dim while it is off (and bouncing while they talk)
      const here=active&&isHumanSeat(q);
      el.className='vc'+(here?' show':'')+(here&&mine?' on':'')+(here&&talking.has(a)?' talk':'');
    }
  }
  // the watchers' marks, in the bar at the top right: lit while their microphone is on, dim while it is off
  function paintSpecs(){
    for(const el of document.querySelectorAll('#specBar .vc')){
      const sid=+el.dataset.sid,mine=SPEC&&sid===NET.sid?on:!!NET.mics[sid];
      el.className='vc'+(active?' show':'')+(active&&mine?' on':'')+(active&&talking.has(sid)?' talk':'');
    }
  }
  // browsers hold sound back until the page is touched: every tap wakes the listening and the lines up again
  function wake(){
    if(ac&&ac.state!=='running')try{ac.resume().catch(()=>{})}catch(_){}
    for(const ln of lines.values())if(ln.audio&&ln.audio.paused)ln.audio.play().catch(()=>{});
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)autoJoin()});
  return {spk:SPK,micIcon,lobby,start,update,stop,prune,incoming,toggle,wake,paint,setMuted,lock,info:()=>({active,me:me(),peers,lines:[...lines.keys()],muted:[...muted],locked,on})};
})();
