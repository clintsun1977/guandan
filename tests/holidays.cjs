// A player outside Toronto should see the same calendar as the rest of the room.
const assert=require('node:assert/strict');
const startBrowser=require('./browser-session.cjs');

function clock(){
  const NativeDate=Date;
  let offset=0;
  window.setGameDate=iso=>{
    offset=NativeDate.parse(iso)-NativeDate.now();
    document.dispatchEvent(new Event('visibilitychange'));
  };
  window.Date=class extends NativeDate{
    static now(){return NativeDate.now()+offset}
    constructor(...args){super(...(args.length?args:[Date.now()]))}
  };
  window.setGameDate('2027-10-31T12:00:00-04:00');
}

(async()=>{
  const b=await startBrowser();
  try{
    const {evaluate,send}=await b.page();
    await send('Emulation.setTimezoneOverride',{timezoneId:'Asia/Shanghai'});
    await send('Page.addScriptToEvaluateOnNewDocument',{source:'('+clock+')()'});
    await send('Page.reload');
    for(let i=0;i<100;i++){
      if(await evaluate("typeof setGameDate==='function'&&typeof Emotes==='object'&&G?.phase==='start'").catch(()=>false))break;
      await b.delay(100);
    }
    await evaluate(`
      myNick='小西';myDir='S';$('#lobby').hidden=true;
      resetGame();Object.assign(G,{phase:'prep',round:1});render()
    `);
    const before=await evaluate('JSON.stringify(G)');
    const date=iso=>evaluate(`setGameDate('${iso}')`);
    const count=selector=>evaluate(`document.querySelectorAll('${selector}').length`);
    const tab='#emoteTabs [data-tab=holidays]',first='h-halloween-0',second='h-halloween-1';
    const choices='#emoteHolidays .emote-choice',choice=id=>choices+'[data-id="'+id+'"]';
    const hats=()=>evaluate(`[...document.querySelectorAll('.seat .who,#mebar .meinfo')].filter(el=>{
      const hat=getComputedStyle(el,'::after');
      return hat.content!=='none' && hat.backgroundImage!=='none';
    }).length`);
    const pins=()=>evaluate(`['#mebar','#seat1','#seat2','#seat3'].map(selector=>{
      const el=$(selector);
      const pin=el.querySelector('.holiday-pin');
      return pin?.offsetWidth>0&&getComputedStyle(pin).pointerEvents==='none'?pin.dataset.holiday:null;
    })`);
    const openTab=()=>evaluate(`$('#emoteBtn').click();$('${tab}').click();
      !$('#emotePanel').hidden && !$('#emoteHolidays').hidden && $('${tab}').getAttribute('aria-selected')==='true'`);
    assert.equal(await evaluate('new Date().getDate()'),1); // Shanghai has already entered November.
    assert.equal(await evaluate("HolidayDates.active(new Date()).find(h=>h.id==='halloween').delta"),0);
    assert.equal(await hats(),4);
    assert.deepEqual(await pins(),Array(4).fill('halloween'));
    assert.equal(await openTab(),true);
    for(const id of [first,second])assert.equal(await count(choice(id)),1);
    await evaluate("document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))");
    assert.equal(await evaluate("$('#emotePanel').hidden"),true);

    // With reduced motion the full-screen artwork must still be visible in its static pose.
    assert.equal(await evaluate(`Emotes.guestEmote(3,'${first}')`),true);
    assert.equal(await evaluate(`(()=>{
      const show=$('.emote-show.${first} .holiday-fx'),canvas=show.querySelector('canvas');
      const image=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height);
      return !show.getAnimations({subtree:true}).length&&image.data.some((v,i)=>i%4===3&&v>96);
    })()`),true);
    await evaluate("$('#emoteMute').click();$('#emoteMute').click()");
    await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
    assert.equal(await evaluate(`Emotes.guestEmote(2,'${second}')`),true);
    assert.equal(await count('.emote-show.'+second),1);
    await evaluate("$('#emoteMute').click()");
    assert.equal(await count('.emote-show.'+second),0);
    assert.equal(await evaluate(`Emotes.guestEmote(2,'${second}')`),false);
    await evaluate("$('#emoteMute').click()");
    // A panel left open overnight must stop offering expired emotes.
    assert.equal(await openTab(),true);
    await date('2027-11-07T23:59:30-05:00');
    assert.equal(await count(choice(first)),1);
    await date('2027-11-08T00:00:30-05:00');
    assert.equal(await count(choice(first)),0);
    assert.equal(await evaluate(`Emotes.sendEmote('${first}')`),false);
    assert.equal(await evaluate(`Emotes.guestEmote(2,'${second}')`),false);
    assert.equal(await evaluate(`Emotes.hostEmote(1,'${first}')`),false);
    await date('2027-07-20T12:00:00-04:00');
    assert.equal(await evaluate('HolidayDates.active().length'),0);
    assert.equal(await count('.holiday-pin'),0);
    assert.equal(await evaluate(`$('${tab}').hidden && $('#emoteHolidays').hidden`),true);
    assert.equal(await hats(),4);
    for(const id of ['e03','e04','g04','p13','p14'])assert.equal(await count('#emotePanel [data-id='+id+']'),1);
    await evaluate("if(!$('#emotePanel').hidden)$('#emoteBtn').click()");
    await date('2028-07-20T12:00:00-04:00');
    assert.equal(await evaluate("NewYear.firstRound()"),true);
    assert.equal(await evaluate("$('.ny-greeting').textContent"),'2027，好牌常来');
    assert.equal(await evaluate("NewYear.firstRound()"),false);
    await evaluate("for(let i=0;i<7;i++)$('.brand').click()");
    assert.equal(await count('.ny-star[data-drop]'),4);
    assert.equal(await evaluate("(()=>{const b=document.createElement('div');NewYear.champion(b);return b.querySelector('.ny-victory-year').textContent})()"),'2027');

    await date('2027-12-25T12:00:00-05:00');
    const active=await evaluate("HolidayDates.active(new Date()).map(h=>h.id)");
    for(const id of ['christmas','christmaseve','boxing','newyear'])assert.ok(active.includes(id));
    const decorations=await pins();
    assert.ok(decorations.every(id=>active.includes(id)));
    await evaluate('NET.off=1;render()');
    assert.deepEqual(await pins(),decorations.slice(1).concat(decorations[0]));
    await evaluate('NET.off=0;render()');
    assert.equal(await openTab(),true);
    for(const id of active)assert.equal(await count(choices+'[data-id^="h-'+id+'-"]'),2);
    // Open every occasion on its actual date. Each variant should have a named button and visible preview.
    const checked=await evaluate(`(()=>{
      const seen=new Set();
      for(let t=Date.UTC(2027,0,1,16);t<Date.UTC(2028,0,1);t+=86400000){
        const day=new Date(t),today=HolidayDates.active(day).filter(h=>!h.delta);
        if(!today.length)continue;
        setGameDate(day.toISOString());
        for(const {id} of today)for(const variant of [0,1]){
          const key='h-'+id+'-'+variant,button=$('#emoteHolidays [data-id="'+key+'"]');
          const canvas=button?.querySelector('canvas');
          if(!canvas||!button.getAttribute('aria-label'))throw Error('Missing preview '+key);
          const image=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height);
          if(!image.data.some((v,i)=>i%4===3&&v>96))throw Error('Empty preview '+key);
          seen.add(key);
        }
      }
      return seen.size;
    })()`);
    assert.equal(checked,120);
    await evaluate("$('#emoteBtn').click()");
    // A refresh on the same day must not duplicate the four pins.
    await date('2027-10-31T12:00:00-04:00');
    await date('2027-10-31T14:00:00-04:00');
    assert.equal(await count('.holiday-pin'),4);
    assert.equal(await openTab(),true);
    await evaluate(`$('${choice(first)}').click()`);
    assert.equal(await evaluate("$('#emotePanel').hidden"),true);
    assert.equal(await count('.emote-show.'+first),1);
    assert.equal(await evaluate(`getComputedStyle($('.emote-show.${first}')).pointerEvents`),'none');
    assert.equal(await evaluate(`$('.emote-show.${first} strong').getBoundingClientRect().bottom <
      $('#mebar .meinfo').getBoundingClientRect().top`),true);
    assert.equal(await evaluate(`Emotes.sendEmote('${second}')`),false);
    assert.equal(await evaluate('JSON.stringify(G)'),before);

    await evaluate(`
      G.phase='roundEnd';G.result={team:0,up:1,before:2,after:3,order:[0,1,3,2]};
      G.levels=[3,2];showResult()
    `);
    assert.equal(await count('#panel .holiday-result.enter'),1);
    await evaluate('showResult()');
    assert.equal(await count('#panel .holiday-result.enter'),0);
    assert.equal(await count('#panel .holiday-result[data-holiday=halloween]'),1);
    assert.equal(await evaluate("$('#panel').dataset.kind==='result'&&!$('#nextBtn').disabled"),true);
    await date('2027-12-25T12:00:00-05:00');
    assert.equal(await count('#panel .holiday-result[data-holiday=christmas]'),1);
    assert.equal(await count('#panel .holiday-result canvas'),1);
    await date('2027-07-01T12:00:00-04:00');
    assert.equal(await count('#panel .holiday-result[data-holiday=party]'),1);
    await evaluate('G.round++;showResult()');
    assert.equal(await count('#panel .holiday-result[data-holiday=canada]'),1);
    assert.equal(await count('.emote-show.'+first),0);
    await date('2027-07-20T12:00:00-04:00');
    assert.equal(await count('#panel .holiday-result'),0);
    assert.equal(await evaluate("localStorage.getItem('guandan-lastError')"),null);
    console.log('Holidays: Toronto dates, four seats, 120 previews, cooldown and mute, overlap, rollover, results and permanent New Year effects passed');
  }finally{await b.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
