// Run on the built page. The room transport and live updates are covered in room-update.cjs.
const assert=require('node:assert/strict');
const startBrowser=require('./browser-session.cjs');

(async()=>{
  const browser=await startBrowser();
  try{
    const {send,evaluate}=await browser.page();
    async function size(width,height,touch=true){
      await send('Emulation.setTouchEmulationEnabled',{enabled:touch});
      await send('Emulation.setDeviceMetricsOverride',{width,height,screenWidth:width,screenHeight:height,deviceScaleFactor:1,mobile:touch,
        screenOrientation:width>height?{angle:90,type:'landscapePrimary'}:{angle:0,type:'portraitPrimary'}});
      await evaluate('phoneSwitch()');
      await browser.delay(260);
    }
    await size(390,844);
    assert.equal(await evaluate(`
      $('#nick').value='0x42';syncNickMax();$('#specBtn').click();
      $('#specCode').value='123';$('#specGo').click();
      !$('#specGo').disabled&&$('#lobbyStatus').textContent.includes('4 位')&&nickNow()==='0x42'
    `),true);
    await evaluate(`{
      myNick=nickNow();myDir='S';CO.hidden=true;$('#lobby').hidden=true;
      resetGame();Object.assign(NET,{mode:'guest',started:true,hostDir:'S',sid:12,specCode:'1234',
        pn:['长昵称最多八个字','SteZer0','小北','同桌'],humans:new Set([0,1,2,3]),
        specList:Array.from({length:6},(_,i)=>({sid:i+5,name:'观战席观众'+i}))});
      enterTest(true);$('#quitBtn').textContent='退出观战';$('#wantBtn').hidden=false;
      const cards=makeDeck();
      Object.assign(G,{hands:[0,1,2,3].map(p=>cards.slice(p*27,(p+1)*27)),phase:'play',round:1,turn:0,
        log:[],seen:[],trib:[],pw:[],rest:[],myOrder:[],fixed:[],last:[null,null,'pass',null]});
      render();renderSpecBar();$('#micBtn').hidden=false;
    }`);
    for(const dims of [[390,844],[844,390],[320,568],[568,320],[500,280],[375,667],[667,375],[430,932],[932,430],[390,844]]){
      await size(...dims);
      const errors=await evaluate(`(()=>{
        const errors=[];
        function within(el,box){
          const r=el.getBoundingClientRect(),b=box.getBoundingClientRect();
          return r.width>0&&r.height>0&&r.left>=b.left-1&&r.right<=b.right+1&&r.top>=b.top-1&&r.bottom<=b.bottom+1;
        }
        for(const id of ['quitBtn','optBtn','wantBtn','micBtn','rulesBtn','emoteBtn']){
          const el=$('#'+id),r=el.getBoundingClientRect();
          if(!within(el,$('#app'))||!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))errors.push(id);
        }
        const log=$('#tplays .tpb');
        if(!within(log,$('#table'))||log.clientHeight<45)errors.push('history');
        for(let p=0;p<4;p++){
          const seat=$('#seat'+p),cards=[...seat.querySelectorAll('.card')];
          if(cards.length!==27||!within(seat,$('#table'))||!within(seat.querySelector('.cnt'),seat))errors.push('seat '+p);
          if(cards.some(c=>!within(c,seat)))errors.push('hand '+p);
          if(new Set(cards.map(c=>c.getBoundingClientRect().top)).size>2)errors.push('rows '+p);
        }
        if($('#btns').offsetHeight||$('#playBtn').offsetWidth)errors.push('controls');
        return errors;
      })()`);
      assert.deepEqual(errors,[],dims+' mobile spectator layout');
    }
    await evaluate(`G.log=Array.from({length:60},(_,i)=>({p:i%4,cards:null}));testPlays();$('#emoteBtn').click()`);
    assert(await evaluate(`(()=>{
      const log=$('#tplays .tpb'),r=$('#emotePanel').getBoundingClientRect();
      return log.scrollTop>0&&log.scrollHeight-log.scrollTop<=log.clientHeight+1&&r.width>0&&r.top>=0&&r.bottom<=innerHeight;
    })()`),'history scrolls to the latest play and the emote panel fits');
    await evaluate("$('#emoteBtn').click()");
    await size(1280,900,false);
    assert(await evaluate("!phoneSpectator()&&$('#app>.handwrap #hand .card')&&$('#seat0 #msg')!==null"));
    assert.equal(await evaluate("localStorage.getItem('guandan-lastError')"),null);
    console.log('Mobile spectator: full hands, six watchers, rotation, emotes, controls, history and desktop transition passed');
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
