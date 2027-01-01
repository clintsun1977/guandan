// Test automatic capture and deliberate mute without access to physical devices.
const assert=require('node:assert/strict');
const startBrowser=require('./browser-session.cjs');
(async()=>{
  const browser=await startBrowser();
  try{
    const {evaluate,send}=await browser.page();
    await send('Emulation.setFocusEmulationEnabled',{enabled:true});
    await evaluate(`
      window.Peer=class{};
      window.requests=0;window.eventsDenied=0;window.mode='denied';
      document.addEventListener('guandan:mic-denied',()=>eventsDenied++);
      window.mockCtx=new AudioContext();
      navigator.mediaDevices.getUserMedia=async()=>{
        requests++;
        if(mode==='denied')throw new DOMException('Test denial','NotAllowedError');
        const stream=mockCtx.createMediaStreamDestination().stream;
        window.sourceTrack=stream.getAudioTracks()[0];
        if(mode==='pending')await new Promise(r=>window.grant=r);
        return stream;
      };
      window.seats={0:'host',1:'guest'};
      window.sit=()=>VC.lobby(seats);
      openRoom=()=>{NET.code='1234';NET.peer={id:'host',call:()=>null};NET.peerOpen=true;myDir='S';VC.paint()};
      window.pressed=()=>$('#lobbyMic').getAttribute('aria-pressed')==='true';
    `);
    assert(await evaluate("pressed()&&$('#lobbyMic').offsetWidth>0&&requests===0"));
    await evaluate("$('#lobbyMic').click();setMode('join');setMode('solo')");
    assert(await evaluate("!pressed()&&requests===0"));
    await evaluate(`
      setMode('host');
    `);
    assert(await evaluate("$('#privacyDialog').open&&requests===0"));
    await evaluate("$('#privacyAccept').click();VC.lobby({0:'host'})");
    assert(await evaluate("requests===0&&!pressed()&&$('#micState').textContent==='已静音'"));
    await evaluate("sit()");
    assert(await evaluate("requests===0&&!VC.info().on&&$('#lobbyMic').textContent===''&&$('#lobbyMic').querySelector('svg')!==null&&$('#lobbyMic').getAttribute('aria-label')==='开麦'"));
    await evaluate("VC.stop();NET.code='2234';sit()");
    assert(await evaluate("requests===1&&eventsDenied===0&&!VC.info().on"));
    await evaluate("sit();VC.stop();sit()");
    assert(await evaluate("requests===1"));
    await evaluate("$('#lobbyMic').click()");
    assert(await evaluate("requests===2&&eventsDenied===1"));
    await evaluate("mode='ok';$('#lobbyMic').click()");
    assert(await evaluate("requests===3&&VC.info().on&&sourceTrack.enabled&&$('#micState').textContent==='已开麦'"));
    await evaluate("$('#lobbyMic').click();sit()");
    assert(await evaluate("!sourceTrack.enabled&&!VC.info().on"));
    await evaluate("VC.stop();sit()");
    assert(await evaluate("requests===3&&!VC.info().on&&sourceTrack.readyState==='ended'"));
    await evaluate("VC.stop();NET.code='3234';mode='pending';sit();sit()");
    assert(await evaluate("requests===4"));
    await evaluate("$('#lobbyMic').click();grant()");
    assert(await evaluate("!VC.info().on&&sourceTrack.readyState==='ended'"));
    await evaluate("VC.stop();NET.code='4234';sit();VC.stop();grant()");
    assert(await evaluate("requests===5&&!VC.info().on&&sourceTrack.readyState==='ended'"));
    await evaluate("mode='ok';NET.code='5234';sit()");
    assert(await evaluate("requests===6&&VC.info().on&&sourceTrack.enabled"));
    await evaluate("VC.stop();SPEC=true;NET.sid=10;NET.peer.id='watcher';VC.start({...seats,10:'watcher'})");
    assert(await evaluate("requests===6&&!VC.info().on"));
    assert.equal(await evaluate("localStorage.getItem('guandan-lastError')"),null);
    console.log('Voice passed: auto join, prior mute, denial, retry, mute across reconnection, pending consent, leave, spectator');
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
