// Real navigation, one room (four tabs) and one solo game. Only PeerJS transport and the update server are local doubles.
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const startBrowser=require('./browser-session.cjs');

function localPeers(){
  // Never request access to a real microphone during local navigation tests.
  if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Test denial','NotAllowedError')};
  sessionStorage.setItem('loads',Number(sessionStorage.getItem('loads'))+1);
  function trace(t){
    if(t==='close'||t?.startsWith('update-'))sessionStorage.trace=(sessionStorage.trace||'')+' '+t;
  }
  class Emitter{
    constructor(){this.events={}}
    on(k,f){(this.events[k]??=[]).push(f)}
    emit(k,x){for(const f of this.events[k]||[])f(x)}
  }
  class Connection extends Emitter{
    constructor(owner,peer){super();this.owner=owner;this.peer=peer;owner.lines.set(peer,this)}
    post(t,data){trace(data?.t||t);this.owner.bus.postMessage({from:this.owner.id,to:this.peer,t,data})}
    send(data){if(this.open)this.post('data',data)}
    close(notify=true){
      if(!this.open)return;
      if(notify)this.post('close');
      this.open=false;this.owner.lines.delete(this.peer);this.emit('close');
    }
  }
  // The matching server can still hold the old room ID, and guests can arrive before the host.
  function failOnce(key){
    if(sessionStorage.getItem('loads')==='1'||sessionStorage.getItem(key))return false;
    sessionStorage.setItem(key,'1');return true;
  }
  window.Peer=class extends Emitter{
    constructor(id){
      super();
      const host=typeof id==='string';
      this.id=host?id:crypto.randomUUID();this.lines=new Map();
      if(host&&failOnce('occupied')){queueMicrotask(()=>this.emit('error',{type:'unavailable-id'}));return}
      this.bus=new BroadcastChannel('test-peerjs');
      this.bus.onmessage=({data:{from,to,t,data}})=>{
        if(to!==this.id)return;
        trace(data?.t||t);
        if(t==='connect'){
          const c=new Connection(this,from);
          this.emit('connection',c);c.open=true;c.post('open');c.emit('open');return;
        }
        const c=this.lines.get(from);if(!c)return;
        if(t==='close'){c.close(false);return}
        if(t==='open')c.open=true;
        c.emit(t,data);
      };
      addEventListener('pagehide',()=>this.destroy());
      queueMicrotask(()=>this.emit('open',this.id));
    }
    connect(id){
      const c=new Connection(this,id);
      if(!failOnce('early'))c.post('connect');
      setTimeout(()=>{if(!c.open&&!this.destroyed)this.emit('error',{type:'peer-unavailable'})},500);
      return c;
    }
    call(){}
    destroy(){
      if(this.destroyed)return;
      this.destroyed=true;for(const c of this.lines.values())c.close();this.bus?.close();
    }
  };
}

(async()=>{
  const browser=await startBrowser(),tabs=[];
  const current=require('../version.json'),old={hash:current.hash==='c197700000'?'c197711111':'c197700000',version:'old'};
  const page=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').replace(/<script src="https:[^"]+"><\/script>/g,'');
  const original=page.replace("const APP_HASH='"+current.hash+"'","const APP_HASH='"+old.hash+"'")
    .replace("const VERSION='"+current.version+"'","const VERSION='old'");
  let released=false;
  const server=http.createServer((req,res)=>{
    const url=new URL(req.url,'http://127.0.0.1');
    res.setHeader('Cache-Control','no-store');
    if(url.pathname==='/version.json')return res.end(JSON.stringify(released?current:old));
    if(url.pathname!=='/'){res.writeHead(404).end();return}
    res.setHeader('Content-Type','text/html; charset=utf-8');
    res.end(released?page:original);
  });
  async function wait(tab,expr,ms=12000){
    const end=Date.now()+ms;
    while(Date.now()<end){
      // Navigation destroys the old execution context between CDP commands.
      if(await tab.evaluate(expr).catch(()=>false))return;
      await browser.delay(100);
    }
    throw Error('Timed out waiting for tab '+tabs.indexOf(tab)+' to satisfy '+expr);
  }
  async function tap(tab,selector){
    const point=await tab.evaluate(`(()=>{
      const el=$('${selector}'),r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
      return el.contains(document.elementFromPoint(x,y))?{x,y}:null;
    })()`);
    assert.ok(point,selector+' must be visible and tappable');
    await tab.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
    await tab.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  try{
    await new Promise((resolve,reject)=>server.on('error',reject).listen(0,'127.0.0.1',resolve));
    const url='http://127.0.0.1:'+server.address().port+'/';
    const names=['小东','小北','小西','观众甲','单机'],dirs=['E','N','W'];
    for(const name of names){
      const tab=await browser.page();tabs.push(tab);
      // These are five independent players' screens, all in the foreground.
      await tab.send('Emulation.setFocusEmulationEnabled',{enabled:true});
      if(name===names[3]){
        await tab.send('Emulation.setTouchEmulationEnabled',{enabled:true});
        await tab.send('Emulation.setDeviceMetricsOverride',{width:390,height:844,screenWidth:390,screenHeight:844,
          deviceScaleFactor:1,mobile:true,screenOrientation:{angle:0,type:'portraitPrimary'}});
      }
      await tab.send('Page.addScriptToEvaluateOnNewDocument',{source:'('+localPeers+')()'});
      await tab.send('Page.navigate',{url});
      await wait(tab,"location.protocol==='http:' && APP_HASH==='"+old.hash+"' && G.phase==='start'");
      await tab.evaluate("$('#nick').value='"+name+"'");
    }
    const [host,north,west,spec,solo]=tabs,room=tabs.slice(0,4);
    const consent="localStorage.getItem('guandan-online-consent')";
    await host.evaluate("$('#privacyLobby').click();$('#privacyCancel').click()");
    assert.equal(await host.evaluate(consent),null);
    await host.evaluate("setMode('host')");
    assert.equal(await host.evaluate("$('#privacyDialog').open&&!NET.peer"),true);
    await host.evaluate("$('#privacyCancel').click()");
    assert.equal(await host.evaluate("!$('#privacyDialog').open&&!NET.peer&&lobbyMode==='solo'"),true);
    assert.equal(await host.evaluate(consent),null);
    await north.evaluate("setMode('join');$('#roomCode').value='1234';$('#joinBtn').click()");
    assert.equal(await north.evaluate("$('#privacyDialog').open&&$('#joinPad').hidden&&!NET.peer"),true);
    await north.evaluate("$('#privacyCancel').click()");
    assert.equal(await north.evaluate("!$('#joinPad').hidden&&!NET.peer"),true);
    assert.equal(await north.evaluate(consent),null);
    await host.evaluate("setMode('host');$('#privacyAccept').click()");
    assert.equal(await host.evaluate(consent),'rounds-nick-room-v1');
    await wait(host,'NET.peerOpen');
    const code=await host.evaluate("Object.assign(RULES,{aFail:'once',bot:'danmcai-reason',prepSec:30,playMode:'20+60'});$('.seat-btn[data-seat=E]').click();NET.code");
    for(const [i,tab] of [[1,north],[2,west]]){
      await tab.evaluate("setMode('join');$('#roomCode').value='"+code+"';$('#joinBtn').click()");
      // These tabs share the same browser profile and origin.
      assert.equal(await tab.evaluate("!$('#privacyDialog').open&&Privacy.accepted()"),true);
      await wait(tab,'NET.lobby.E && NET.hostConn.open');
      await tab.evaluate("$('.seat-btn[data-seat="+dirs[i]+"]').click()");
      await wait(tab,"myDir==='"+dirs[i]+"'");
    }
    // The room follows the host's Clint choice. Joining players cannot override it.
    await host.evaluate("$('.rule-btn[data-val=clint]').click()");
    for(const tab of [north,west]){
      await wait(tab,"botId()==='clint' && $('.rule-btn[data-val=clint]').classList.contains('on')");
      assert.equal(await tab.evaluate("$('.rule-btn[data-val=clint]').disabled"),true);
    }
    // Skip to the last move of round 8. East/West are on their last attempt at A.
    const state=await host.evaluate(`
      $('#sitBtn').click();removeDeck();
      Object.assign(G,{tok:G.tok+1,phase:'play',round:8,clock:null,turn:3,deck:[],out:[1,0],
        hands:[[],[],[makeDeck()[1]],[makeDeck()[2]]],levels:[14,7],aFails:[2,0],lvlTeam:0,L:14});
      mlMatch();ML.base=3;render();snapG()`);
    for(const tab of [north,west]){
      await wait(tab,"G.phase==='shuffle'");
      await tab.evaluate("removeDeck();Object.assign(G,loadSnap("+JSON.stringify(state)+",NET.off),{tok:G.tok+1});mlMatch();render()");
    }
    // A direct .click() would let this pass even with the phone's 观战 button hidden.
    assert.equal(await spec.evaluate("phoneDevice() && phoneRows() && $('#specRow').hidden"),true);
    await tap(spec,'#specBtn');
    await wait(spec,"!$('#specRow').hidden");
    await tap(spec,'#specCode');
    await wait(spec,"document.activeElement===$('#specCode')");
    await spec.send('Input.insertText',{text:code});
    await tap(spec,'#specGo');
    await wait(spec,"SPEC && G.phase==='play' && $('#lobby').hidden && $('#quitBtn').textContent==='退出观战'");
    await host.evaluate("hostSpecMute(NET.specList[0].sid)");
    await wait(spec,'VC.info().locked');
    const match=await host.evaluate('[ML.id,ML.seats,ML.base]');
    // The independent solo game has just passed A. Its original level selection is single-use.
    await solo.evaluate(`
      RULES.bot='guanzero';RULES.lvSN=8;$('.seat-btn[data-seat=S]').click();$('#sitBtn').click();removeDeck();
      Object.assign(G,{tok:G.tok+1,phase:'play',round:13,clock:null,turn:2,deck:[],out:[0,1],
        hands:[[],[],[makeDeck()[2]],[makeDeck()[1]]],levels:[14,12],lvlTeam:0,L:14});
      mlMatch();render()`);
    released=true;
    await host.evaluate('AppUpdates.check()');
    await solo.evaluate('AppUpdates.check()');
    assert.equal(await host.evaluate("G.phase==='play'&&!document.querySelector('.app-update-note')"),true);
    // The real final play must drive settlement, a single reload and the subsequent automatic return.
    await solo.evaluate("act({k:'play',p:2,ids:[2],type:'single',value:4,n:1})");
    await host.evaluate("act({k:'play',p:3,ids:[2],type:'single',value:4,n:1})");
    for(const tab of room)await wait(tab,"G.phase==='roundEnd' && APP_HASH==='"+old.hash+"'");
    await wait(solo,"G.phase==='over' && document.querySelector('.fx-champ') && APP_HASH==='"+old.hash+"'");
    await browser.delay(1000);
    await solo.evaluate("dispatchEvent(new PointerEvent('pointerdown'))");
    await Promise.all(room.map(tab=>wait(tab,"APP_HASH==='"+current.hash+"' && G.phase==='roundEnd' && $('#panel').dataset.kind==='result' && NET.humans.size===3 && NET.specList?.length===1",40000)));
    for(const [i,tab] of room.entries()){
      const odd=i===1;
      assert.deepEqual(await tab.evaluate(`({
        nick:myNick,mode:NET.mode,spec:SPEC,hostDir:NET.hostDir,off:NET.off,humans:[...NET.humans].map(toAbs).sort(),
        code:SPEC?NET.specCode:NET.mode==='host'?NET.code:NET.lastCode,spectator:NET.specList[0].name,
        round:G.round,L:G.L,levels:G.levels,lvlTeam:G.lvlTeam,aFails:G.aFails,aOut:G.aOut,shown:G.shown,
        prevOut:G.prevOut.map(toAbs),order:G.result.order.map(toAbs),rest:G.rest.map(r=>[toAbs(r.p),r.cards[0].id]),ready:G.nextReady,
        rules:[RULES.aFail,RULES.prepSec,RULES.playMode,RULES.bot],inGame:$('#lobby').hidden,
        retried:sessionStorage.getItem(NET.mode==='host'?'occupied':'early')
      })`),{
        nick:names[i],mode:i?'guest':'host',spec:i===3,hostDir:'E',off:i===3?0:i,humans:[0,1,2],
        code,spectator:names[3],round:8,L:14,levels:odd?[9,14]:[14,9],lvlTeam:odd?0:1,aFails:odd?[0,3]:[3,0],aOut:odd?1:0,
        shown:{levels:odd?[7,14]:[14,7],aFails:odd?[0,2]:[2,0],lvlTeam:odd?1:0,aOut:null},
        prevOut:[1,0,3,2],order:[1,0,3,2],rest:[[2,1]],ready:[],rules:['once',30,'20+60','clint'],inGame:true,retried:'1'
      });
      if(i!==3)assert.equal(await tab.evaluate('myDir'),dirs[i]);
    }
    await wait(spec,'VC.info().locked');
    assert.equal(await spec.evaluate("!Privacy.accepted()&&!$('#privacyDialog').open"),true);
    // A new tab, no return ticket, and a new build. Simply opening the game
    // must not flush old records. The first online action uses the saved choice.
    const reopened=await browser.page();
    await reopened.send('Page.navigate',{url});
    await wait(reopened,"location.protocol==='http:' && APP_HASH==='"+current.hash+"' && G.phase==='start'");
    assert.equal(await reopened.evaluate("!Privacy.accepted()&&!$('#privacyDialog').open"),true);
    await reopened.evaluate("openRoom=()=>{};setMode('host')");
    assert.equal(await reopened.evaluate("Privacy.accepted()&&!$('#privacyDialog').open&&lobbyMode==='host'"),true);
    await reopened.evaluate("setMode('solo');$('#privacyLobby').click()");
    assert.equal(await reopened.evaluate("!$('#privacyForget').hidden"),true);
    await reopened.evaluate("$('#privacyForget').click();$('#privacyCancel').click();setMode('host')");
    assert.equal(await reopened.evaluate(consent),null);
    assert.equal(await reopened.evaluate("!Privacy.accepted()&&$('#privacyDialog').open"),true);
    await reopened.evaluate("$('#privacyCancel').click()");
    await spec.evaluate("$('#wantBtn').click()");
    assert.equal(await spec.evaluate("$('#privacyDialog').open&&!$('#wantBtn').disabled"),true);
    await spec.evaluate("$('#privacyCancel').click()");
    assert.equal(await spec.evaluate("!Privacy.accepted()&&!$('#wantBtn').disabled"),true);
    for(const tab of [host,north,west])assert.equal(await tab.evaluate('Privacy.accepted()'),true);
    assert.deepEqual(await host.evaluate('[mlMatch().id,ML.seats,ML.base]'),match);
    await host.evaluate("$('#nextBtn').click()");
    await north.evaluate("$('#nextBtn').click()");
    await wait(host,"G.phase==='roundEnd' && G.nextReady.length===2");
    await west.evaluate("$('#nextBtn').click()");
    for(const tab of room){
      await wait(tab,"G.round===9 && G.phase==='shuffle'");
      assert.deepEqual(await tab.evaluate("[G.L,toAbs(G.cutter),toAbs(G.shuffler),G.prevOut.map(toAbs),localStorage.getItem('guandan-lastError')]"),
        [9,1,0,[1,0,3,2],null]);
    }
    await wait(solo,"APP_HASH==='"+current.hash+"' && G.phase==='over' && $('#panel').dataset.kind==='result'");
    assert.deepEqual(await solo.evaluate("[myNick,myDir,NET.mode,RULES.bot,G.levels,G.result.win,G.round,$('#lobby').hidden]"),
      [names[4],'S','solo','guanzero',[14,12],true,13,true]);
    await spec.evaluate("$('#wantBtn').click();$('#privacyAccept').click()");
    await wait(host,"NET.specList[0].want");
    assert.equal(await spec.evaluate("Privacy.accepted()&&$('#wantBtn').disabled"),true);
    await solo.evaluate("$('#nextBtn').click()");
    await wait(solo,'G.round===1');
    assert.deepEqual(await solo.evaluate('[G.levels,G.prevOut,G.L]'),[[2,2],null,2]);
    for(const tab of tabs)assert.equal(await tab.evaluate("sessionStorage.getItem('loads')"),'2');
    console.log('Room update: host retry, two returning seats, mobile spectator, levels, A attempts, match ID, next deal and solo rematch passed');
  }catch(error){
    for(const tab of tabs)console.error(await tab.evaluate(`[location.href,APP_HASH,NET.mode,myNick,myDir,G?.phase,G?.round,NET.humans.size,
      $('#panel')?.dataset.kind,document.querySelector('.app-update-note')?.textContent,NET.specList,sessionStorage.trace,AppUpdates.reloading(),
      $('#lobbyStatus')?.textContent,localStorage.getItem('guandan-lastError'),Date.now(),performance.now(),$('#panel')?.textContent,
      sessionStorage.early,sessionStorage.occupied,NET.peer?.id,NET.hostConn?.open]`).catch(()=>null));
    throw error;
  }finally{server.close();await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
