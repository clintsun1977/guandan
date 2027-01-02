// Run after web/build.py with Node 22+ and Chrome. Only the loopback server supplies modules and weights.
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const startBrowser=require('./browser-session.cjs');
const root=path.join(__dirname,'..'),catalog=require('../bot/models.json');
const models={danmcai:'029',guanzero:'058'};
const choices=['clint',...Object.keys(models)];

// Run in the built game's own script context, including lobby selection and the round recorder.
async function play(id){
  const p=2,L=7;
  const button=document.querySelector('[data-rule="bot"][data-val="'+id+'"]');
  if(!button)throw Error('Missing lobby option '+id);
  button.click();loadRules();
  if(botId()!==id)throw Error('Lobby selection did not persist: '+id);
  Object.assign(NET,{mode:'host',hostDir:'S',names:{0:'Host',1:'Guest',3:'Guest2'},humans:new Set([0,1,3])});
  resetGame();
  const deck=makeDeck(),hands=[0,1,2,3].map(s=>deck.filter(c=>c.id%4===(s+1)%4));
  Object.assign(G,{round:1,phase:'play',turn:p,hands,L,levels:[7,9],log:[],clock:null,seen:[],myOrder:[],fixed:[],rest:[]});
  recDeal();recStart(3);
  // Seat 3 leads a two, then three, four, five and three passes. Seat 2 must lead again.
  for(const s of [3,0,1,2]){
    const c=hands[s].shift();
    G.log.push({p:s,cards:[c],type:'single',value:val(c,L),n:1,lead:s===3});
  }
  for(const s of [3,0,1])G.log.push({p:s,cards:null});
  // The bot may see the other seats' counts but cannot inspect any hidden card, even its rank.
  const hidden=new Proxy({},{get(){throw Error('Hidden card read by '+id)}});
  G.hands=hands.map((h,s)=>s===p?h:Array(h.length).fill(hidden));
  botStart(p);
  const nn=G.nn;
  if(id==='clint'){
    if(nn||botLabel()!=='Clint 规则机器人')throw Error('Clint must use the built-in rules');
  }else{
    if(!nn||nn.id!==id)throw Error('Wrong policy '+nn?.id);
    while(!nn.done&&performance.now()-nn.at<botWaitMs())await new Promise(resolve=>setTimeout(resolve,20));
    if(nn.err)throw nn.err;
  }
  const move=aiMove(p);
  G.hands=hands;
  if(BOT_USED[p]!==id||!move||botFailed)throw Error('Unexpected fallback for '+id);
  const {cards,type,value,n}=move,ids=cards.map(c=>c.id);
  if(new Set(ids).size!==cards.length||!cards.every(c=>G.hands[p].includes(c))||
     !analyze(cards,L).some(s=>s.type===type&&s.value===value&&s.n===n&&beats(s,null)))throw Error('Illegal move');
  act(playEvt(p,move));
  if(G.turn!==3||G.hands[p].length!==26-ids.length)throw Error('Game rejected bot move');
  G.clock=null;
  const rec=REC.byGame.get(G).rec;
  return{ids,seat:rec.seats[p].bot,action:rec.actions.at(-1)};
}

// The coach must match a direct 029 evaluation even when GuanZero plays the other seats.
// Exercise both sides of the old search cutoffs, including selection and the last move.
async function checkCoach(){
  myNick='stezer0';
  RULES.coach=false;
  if(botId()!=='guanzero')throw Error('Expected GuanZero at the table');
  const results=[];
  for(const n of [27,6,4]){
    resetGame();
    const deck=makeDeck(),hands=[0,1,2,3].map(s=>deck.filter(c=>c.id%4===s));
    const log=[];
    // Each seat takes a turn leading singles and gets three passes. Leave one seat
    // with the lead by having it beat the previous seat's last single.
    if(n<27){
      for(let j=0;j<4;j++){
        const p=(j+1)%4;
        hands[p].sort((a,b)=>val(b,7)-val(a,7));
        for(let i=0;i<27-n;i++){
          const card=hands[p].splice(i===27-n-1&&p!==0?-1:0,1)[0];
          log.push({p,cards:[card],lead:!j||!!i,type:'single',n:1,value:val(card,7)});
          if(i<27-n-1||!p)for(let k=1;k<4;k++)log.push({p:(p+k)%4,cards:null});
        }
      }
    }
    Object.assign(G,{phase:'play',round:1,turn:0,levels:[7,9],L:7,log,hands,clock:null,fixed:[]});
    sel.clear();
    CO.topOpen=true;
    renderCoach();
    const s=CO.turn,deadline=performance.now()+15000;
    while(!s.values&&!s.error&&performance.now()<deadline)await new Promise(r=>setTimeout(r,20));
    if(s.error||!s.values)throw Error('Coach failed at '+n);
    const direct=await NeuralBot.rate('danmcai',botView(0));
    const ranked=NeuralBot.ranked(direct.actions,direct.values,G.L,null,5);
    if(JSON.stringify(s.values)!==JSON.stringify(direct.values)||JSON.stringify(s.ranked)!==JSON.stringify(ranked))
      throw Error('Coach differs from danMCai 029 at '+n);
    const best=ranked[0];
    sel=new Set(best.ids);
    renderCoach();
    coachRemember(best.shape);
    G.turn=1;
    renderCoach();
    if(!$('#coachLast').textContent.includes('100%'))throw Error('Wrong last move score');
    G.turn=0;
    renderCoach();
    const rows=[...document.querySelectorAll('#coachTop .coach-choice')];
    if(!$('#coachNow').textContent.includes('100%')||rows.length!==ranked.length||
       !rows.every((row,i)=>row.querySelector('b').textContent.startsWith(NeuralBot.relativeRating(s.values,ranked[i].value).percent+'%')))
      throw Error('Wrong Top 5 or current score at '+n);
    results.push([n*4,rows.length]);
  }
  return {title:$('#coachTopName').textContent,results};
}

(async()=>{
  const served=new Set(),types={'.mjs':'text/javascript','.wasm':'application/wasm','.onnx':'application/octet-stream'};
  const server=http.createServer((req,res)=>{
    const file=new URL(req.url,'http://127.0.0.1').pathname.slice(1)||'index.html';
    const type=file==='index.html'?'text/html; charset=utf-8':file==='version.json'?'application/json':
      file.startsWith('bot/')&&types[path.extname(file)];
    if(!type||!fs.existsSync(path.join(root,file))){res.writeHead(404).end();return}
    served.add(file);
    res.writeHead(200,{'Content-Type':type,'Content-Security-Policy':"connect-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; worker-src 'self' blob:"});
    fs.createReadStream(path.join(root,file)).pipe(res);
  });
  const browser=await startBrowser();
  try{
    await new Promise((resolve,reject)=>server.on('error',reject).listen(0,'127.0.0.1',resolve));
    const tab=await browser.page();
    await tab.send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/?test=1'});
    for(let i=0;i<100;i++){
      if(await tab.evaluate("location.protocol==='http:' && typeof AppUpdates==='object' && G?.phase==='start'").catch(()=>false))break;
      await browser.delay(100);
    }
    assert.equal(await tab.evaluate('location.protocol'),'http:');
    assert.deepEqual(await tab.evaluate('BOT_MODELS'),catalog);
    assert.deepEqual(catalog.models.map(m=>m.id).sort(),choices);
    assert.equal(await tab.evaluate('botId()'),'danmcai');
    assert.deepEqual(await tab.evaluate(`[...document.querySelectorAll('[data-rule="bot"]')].map(b=>b.dataset.val).sort()`),choices);
    for(const width of [320,375,390,640,768,820,1194,1280]){
      await tab.send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
      const buttons=await tab.evaluate(`[...document.querySelectorAll('[data-rule="bot"]')].map(b=>({
        id:b.dataset.val,text:b.innerText,width:b.clientWidth,scroll:b.scrollWidth,top:b.offsetTop
      }))`);
      for(const b of buttons){
        assert.equal(b.top,buttons[0].top,'Misaligned buttons at '+width);
        assert.ok(b.scroll<=b.width,'Model label overflow at '+width+': '+JSON.stringify(b));
        if(b.id==='clint')assert.equal(b.text,'Clint');
        else assert.ok(b.text.endsWith(models[b.id]));
      }
    }
    const clint=await tab.evaluate('('+play+')("clint")');
    const rule={id:'clint-rule',sha256:null,version:'clintsun1977-'+require('../version.json').version};
    assert.deepEqual(clint.seat,rule);assert.deepEqual(clint.action.model,rule);
    assert.equal(clint.action.actor,'bot');assert.deepEqual(clint.action.cards,clint.ids);
    assert.ok(![...served].some(x=>x.startsWith('bot/')),'Clint should play without a model download');
    console.log('Clint',clint.action.type,clint.ids,'legal move, no model download, hidden cards and record passed');
    for(const [id,release] of Object.entries(models)){
      const m=catalog.models.find(x=>x.id===id);
      const identity={id:m.guandanaiId,sha256:m.sha256,version:m.source.version};
      assert.equal(identity.id,release);
      const r=await tab.evaluate('('+play+')('+JSON.stringify(id)+')');
      assert.deepEqual(r.seat,identity);assert.deepEqual(r.action.model,identity);
      assert.equal(r.action.actor,'bot');assert.deepEqual(r.ids,r.action.cards);
      assert.ok(served.has('bot/'+m.path),'Missing request for '+m.path);
      console.log(id,release,r.action.type,r.ids,'legal move, hidden cards and recorded model passed');
    }
    const coach=await tab.evaluate('('+checkCoach+')()');
    assert.equal(coach.title,'danMCai 029');
    assert.equal(coach.results[0][1],5);
    console.log('danMCai 029 current and last ratings and Top 5 match direct inference:',coach.results);
    assert.ok([...served].some(x=>x.startsWith('bot/neural/vendor/')&&x.endsWith('.wasm')));
  }finally{server.close();await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
