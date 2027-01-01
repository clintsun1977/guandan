// Run after web/build.py with Node 22+ and Chrome. Exercise the real HTTP paths and Web Audio.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const startBrowser=require('./browser-session.cjs');
const root=path.join(__dirname,'..');
const ids=fs.readdirSync(path.join(root,'audio/mandarin')).filter(n=>n.endsWith('.mp3')).map(n=>n.slice(0,-4)).sort();

async function testSpeech(){
  const check=(pass,label)=>{if(!pass)throw Error(label)};
  const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const starts=[],stops=[];
  const proto=AudioBufferSourceNode.prototype,originalStart=proto.start,originalStop=proto.stop;
  proto.start=function(...args){
    if(this.buffer?.duration>.5)starts.push(this.buffer);
    return originalStart.apply(this,args);
  };
  proto.stop=function(...args){
    if(this.buffer?.duration>.5)stops.push(this.buffer);
    return originalStop.apply(this,args);
  };
  const until=async predicate=>{
    for(let i=0;i<100;i++){if(predicate())return;await delay(20)}
    throw Error('Audio timeout: '+predicate);
  };
  const realFetch=window.fetch,requests=[];
  let retry=true,release;
  window.fetch=(url,...args)=>{
    if(!String(url).includes('audio/mandarin/'))return realFetch(url,...args);
    requests.push(url);
    if(url.includes('/p01.')&&retry){retry=false;return Promise.resolve(new Response(null,{status:404}))}
    if(url.includes('/p02.'))return new Promise(resolve=>{release=()=>resolve(realFetch(url,...args))});
    return realFetch(url,...args);
  };
  let clock=Date.parse('2027-02-06T12:00:00-05:00');
  const NativeDate=Date;
  window.Date=class extends NativeDate{
    constructor(...args){super(...(args.length?args:[clock]))}
    static now(){return clock}
  };
  myDir='S';myNick='小南';$('#lobby').hidden=true;
  resetGame();Object.assign(G,{phase:'prep',round:1});render();
  check(NewYear.firstRound()&&!NewYear.firstRound(),'First-round deduplication');
  check(Holidays.spotlight().id==='spring','Expected the Spring Festival');
  await until(()=>starts.length===1);
  check(starts[0]===await Sound.preload('spring'),'Wrong opening');
  check(!Sound.preload('../version')&&!Sound.preload('constructor'),'Unknown speech ID');
  check(Emotes.showEmote(1,'p01'),'Remote phrase bubble');
  check(await Sound.preload('p01')===null&&starts.length===1,'Failed load must stay silent');
  Emotes.showEmote(1,'p01');
  await until(()=>starts.length===2);
  check(stops[0]===starts[0]&&starts[1]===await Sound.preload('p01'),'Phrase retry and interruption');
  $('#emoteMute').click();
  check(stops[1]===starts[1]&&!Emotes.showEmote(1,'p03'),'Mute remote phrases');
  check(Emotes.showEmote(0,'p14'),'Local phrase');
  await until(()=>starts.length===3);
  check(starts[2]===await Sound.preload('p14'),'Wrong local phrase');
  $('#emoteMute').click();
  Emotes.showEmote(1,'p02');
  Emotes.showEmote(0,'p14');
  await until(()=>starts.length===4);
  release();await Sound.preload('p02');
  check(starts.length===4&&starts[3]===starts[2],'Late clip overtook a new one');
  check(requests.filter(u=>u.includes('/p14.')).length===1,'Decoded audio not cached');
  const count=requests.length;
  $('#speechBtn').click();
  check(!Sound.prefs.speech&&Sound.prefs.sfx&&stops.length===4,'Independent speech toggle');
  check(!JSON.parse(localStorage.getItem('guandan-audio')).speech,'Toggle persistence');
  Emotes.showEmote(1,'p03');
  $('#speechBtn').click();$('#sfxBtn').click();
  Emotes.showEmote(1,'p04');
  check($('#speechBtn').disabled&&requests.length===count,'Muted clips should not load');
  $('#sfxBtn').click();
  Emotes.showEmote(1,'p05');
  $('#sfxBtn').click();
  $('#sfxBtn').click();
  await Sound.preload('p05');
  check(starts.length===4,'Pending speech resumed after mute');
  // The same host alternates the openings across the two dates, then hands over to New Year's Eve.
  NET.mode='guest';NET.humans=new Set([0,1,2,3]);
  sessionStorage.removeItem('guandan-holiday-opening');
  for(const [md,id] of [['01-28','little'],['01-28','littlesouth'],['01-30','little'],
    ['01-31','littlesouth'],['02-01','eve'],['02-06','spring'],['02-14','valentine']]){
    clock=Date.parse('2027-'+md+'T12:00:00-05:00');
    const n=starts.length;
    startRound(roundEvt(true));
    await until(()=>starts.length===n+1);
    check(starts[n]===await Sound.preload(id)&&Holidays.spotlight().id===id,'Wrong opening on '+md);
    if(id.startsWith('little')){
      check($('.holiday-greeting strong').textContent==='小年','Split holiday title');
      startRound(roundEvt(false));
      const next=id==='little'?'littlesouth':'little';
      check(Holidays.spotlight().id===next&&starts.length===n+1,'Wrong next hand on '+md);
    }
  }
  clock=Date.parse('2027-02-13T23:59:58-05:00');
  for(let i=0;i<6;i++){
    const n=starts.length;
    startRound(roundEvt(true));
    await until(()=>starts.length===n+1);
    const id='spring'+(i%5?i%5+1:'');
    check(starts[n]===await Sound.preload(id)&&Holidays.spotlight().audio===id,'Spring rotation '+i);
    check(!NewYear.firstRound(),'Replayed on render');
    const saved=sessionStorage.getItem('guandan-holiday-opening');
    $('.holiday-intro').remove();
    for(let j=0;j<=i;j++){
      startRound(roundEvt(false));
      check(!NewYear.firstRound()&&!$('.holiday-intro'),'Greeting after another deal');
      check(Holidays.spotlight().audio===id&&sessionStorage.getItem('guandan-holiday-opening')===saved,
        'Additional deal advanced the greeting');
      check((loadSnap(snapG(),2).holidayOffset||0)===i,'Lost greeting order in snapshot');
    }
    await delay(30);
    check(starts.length===n+1,'Replayed between deals');
  }
  const beforeMidnight=starts.length;
  clock=Date.parse('2027-02-14T00:00:00-05:00');
  startRound(roundEvt(false));
  check(Holidays.spotlight().id==='valentine','Spring overran its last night');
  check(!$('.holiday-intro')&&starts.length===beforeMidnight,'Midnight replayed the greeting');
  startRound(roundEvt(true));
  await until(()=>starts.length===beforeMidnight+1);
  check(starts[beforeMidnight]===await Sound.preload('valentine'),'Wrong greeting after midnight');
  window.Date=NativeDate;
  const played=starts.length;
  const catalog=new Set(['default',...Emotes.EMOTES.filter(e=>e.kind==='phrase').map(e=>e.id)]);
  for(let d=0;d<365;d++){
    for(const h of HolidayDates.active(new Date(Date.UTC(2027,0,1+d,16))))
      for(const id of Holidays.variants(h.id))catalog.add(id);
  }
  for(const [id,entry] of Object.entries(HOLIDAY_EXTRAS))
    entry.greetings.forEach((_,i)=>catalog.add(id+(i+2)));
  const durations=[];
  for(const id of catalog){
    const audio=await Sound.preload(id);
    check(audio&&audio.duration>.6&&audio.duration<3.5,'Invalid audio duration for '+id);
    const data=audio.getChannelData(0);
    check(data.some(sample=>Math.abs(sample)>.12)&&data.every(sample=>Math.abs(sample)<1),'Silent or clipped '+id);
    durations.push(audio.duration);
  }
  check(starts.length===played,'Preloading played a clip');
  check(requests.every(url=>/^audio\/mandarin\/[a-z0-9]+\.mp3\?v=[a-f0-9]{12}$/.test(url)),'Unexpected clip URL');
  return {catalog:[...catalog].sort(),seconds:Math.round(durations.reduce((s,n)=>s+n,0))};
}

(async()=>{
  const server=http.createServer((req,res)=>{
    const file=new URL(req.url,'http://127.0.0.1').pathname.slice(1)||'index.html';
    const type=file==='index.html'?'text/html; charset=utf-8':file==='version.json'?'application/json':
      /^audio\/mandarin\/[a-z0-9]+\.mp3$/.test(file)&&'audio/mpeg';
    if(!type||!fs.existsSync(path.join(root,file))){res.writeHead(404).end();return}
    res.writeHead(200,{'Content-Type':type});
    fs.createReadStream(path.join(root,file)).pipe(res);
  });
  const browser=await startBrowser();
  try{
    await new Promise((resolve,reject)=>server.on('error',reject).listen(0,'127.0.0.1',resolve));
    const {send,evaluate}=await browser.page();
    await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/'});
    for(let i=0;i<100;i++){
      if(await evaluate("location.protocol==='http:'&&typeof Emotes==='object'&&G?.phase==='start'").catch(()=>false))break;
      await browser.delay(100);
    }
    assert.equal(await evaluate('location.protocol'),'http:');
    await send('Runtime.evaluate',{expression:'Sound.unlock()',userGesture:true});
    const result=await evaluate('('+testSpeech+')()');
    assert.equal(ids.length,103);assert.deepEqual(result.catalog,ids);
    console.log('Mandarin:',ids.length,'clips decoded,',result.seconds,'seconds, opening, phrases, mute, retries and stale responses passed');
  }finally{server.close();await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
