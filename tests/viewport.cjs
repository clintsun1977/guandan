// Run after python3 web/build.py. No network connection or public room.
const assert=require('node:assert/strict');
const startBrowser=require('./browser-session.cjs');
const sizes=[[320,568],[375,667],[390,844],[430,932],[500,280],[560,315],[568,320],[667,375],[844,390],[600,760],[768,1024],[820,1180],[1024,768],[1366,1024],[1280,720],[1920,1080]];
(async()=>{
  const browser=await startBrowser();
  try{
    const {evaluate,send}=await browser.page();
    async function resize(width,height){
      const touch=Math.min(width,height)<=500;
      await send('Emulation.setTouchEmulationEnabled',{enabled:touch});
      await send('Emulation.setDeviceMetricsOverride',{width,height,screenWidth:width,screenHeight:height,deviceScaleFactor:1,mobile:touch,
        screenOrientation:width>height?{angle:90,type:'landscapePrimary'}:{angle:0,type:'portraitPrimary'}});
      await evaluate('phoneSwitch()');
    }
    async function check(label,selector){
      await evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))');
      const errors=await evaluate(`(()=>{
        const errors=[];
        for(const e of document.querySelectorAll('${selector}')){
          const r=e.getBoundingClientRect();
          if(r.width&&r.height&&(r.left< -1||r.right>innerWidth+1||r.top< -1||r.bottom>innerHeight+1))
            errors.push([e.id||e.className,r.left,r.right,r.top,r.bottom]);
        }
        for(const e of [document.scrollingElement,$('#lobby')]){
          e.scrollTo(99,99);
          if(e.scrollLeft||e.scrollTop)errors.push(['scroll',e.id,e.scrollLeft,e.scrollTop]);
        }
        return errors;
      })()`);
      assert.deepEqual(errors,[],label+' must fit without scrolling');
    }
    await evaluate("$('#nick').value='玩家昵称测试八字';openRoom=()=>{$('#roomInfo').hidden=false;$('#roomCodeShow').textContent='8888';lobbyStatus('房间已开好，等朋友进来')}");
    for(const size of sizes){
      await resize(...size);
      for(const mode of ['solo','host','join']){
        await evaluate(`setMode('${mode}');if($('#privacyDialog').open)$('#privacyAccept').click();if(lobbyMode!=='join'){myDir='S';renderLobby()}`);
        await check(size+' '+mode,'.lobby-box,.seat-btn,.mode-btn,#sitBtn,.lobby-testbox,#nick,#roomInfo,#lobbyMic,#joinPad,.rule-btn,#privacyLobby,.lobby-status');
        assert(await evaluate("(()=>{const b=$('#lobbyMic'),m=b.getBoundingClientRect(),n=$('#nick').getBoundingClientRect();return m.width>0&&n.width>50&&m.left>=n.right-1&&document.elementFromPoint(m.x+m.width/2,m.y+m.height/2)===b})()"),size+' '+mode+' home mic next to nickname');
      }
      await evaluate("$('#privacyLobby').click()");
      await check(size+' privacy','#privacyDialog');
      assert(await evaluate("$('#privacyDialog').open&&$('#joinPad').hidden&&$('#privacyAccept').hidden"));
      await evaluate("$('#privacyCancel').click()");
      assert(await evaluate("!$('#privacyDialog').open&&!$('#joinPad').hidden"));
      for(const [tool,input] of [['spec','specCode'],['test','testPw']]){
        await evaluate("$('#"+tool+"Btn').click()");
        await check(size+' '+tool,'.lobby-testbox,.lobby-box,#specBtn,#testBtn,#specCode,#testPw,#specGo,#testGo');
        assert(await evaluate(`document.activeElement===$('#${input}')&&['${tool}Btn','${input}','${tool}Go'].every(id=>{
          const el=$('#'+id),r=el.getBoundingClientRect();
          return r.width>0&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        })`),size+' '+tool+' controls must be reachable');
      }
      await evaluate("$('#testBtn').click()");
      assert(await evaluate("$('#specRow').hidden&&$('#testRow').hidden"));
    }
    await evaluate("setMode('solo');myDir='S';renderLobby();$('#sitBtn').click();finishDeal()");
    assert.equal(await evaluate("G.hands[0].length"),27);
    // Include the in-game microphone in the narrowest layout, without any microphone access.
    await evaluate("$('#micBtn').hidden=false");

    for(const size of sizes){
      await resize(...size);
      await evaluate("placeSideTools()");
      await check(size+' table','#app,.bar .link,.meinfo,#myName,#mebar .link,.seat .who,#hand .card,#btns .btn,#readyBtn');
      assert(await evaluate("(()=>{const b=$('#micBtn'),r=b.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b})()"),size+' mic must be tappable');
      assert(await evaluate(`(()=>{
        const b=$('#micBtn'),[o,r,p,q,m]=['optBtn','rulesBtn','pauseBtn','quitBtn','micBtn'].map(id=>$('#'+id).getBoundingClientRect());
        const aligned=(a,b)=>Math.abs((a.left+a.right-b.left-b.right)/2)<1;
        return !b.textContent&&b.querySelector('svg')&&b.getAttribute('aria-label')==='开麦'&&
          Math.abs(o.top-r.top)<1&&Math.abs(p.top-q.top)<1&&aligned(o,p)&&aligned(r,q)&&aligned(q,m)&&m.top-q.bottom>=10;
      })()`),size+' action grid and microphone gap');
    }
    assert.equal(await evaluate("localStorage.getItem('guandan-lastError')"),null);
    console.log('Viewport checks passed');
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
