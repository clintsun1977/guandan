// A player outside Toronto should see the same calendar as the rest of the room.
const assert=require('node:assert/strict');
const startBrowser=require('./browser-session.cjs');

function clock(){
  const NativeDate=Date;
  let offset=0;
  // Players who saw the old one-time welcome should still be greeted in every match.
  localStorage.setItem('guandan-newyear-welcome-2027','1');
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

// Runs inside Chrome. Read seats in local order, independent of the DOM layout.
function checkPins(id,scene){
  const icons=[];
  if(document.querySelectorAll('.holiday-pin').length!==(id?4:0))throw Error('Wrong pin count for '+id);
  for(let seat=0;seat<4;seat++){
    const plate=seat?$('#seat'+seat+' .who'):$('#mebar .meinfo');
    const pin=plate.querySelector('.holiday-pin');
    if(!id){
      if(plate.matches('[data-fest-team],[data-holiday],[data-scene]'))throw Error('Stale holiday on seat '+seat);
      continue;
    }
    const red=(seat%2===0)===(myDir==='S'||myDir==='N'),team=red?'red':'blue';
    for(const node of [plate,pin]){
      if(!scene||node?.dataset.holiday!==id||node.dataset.scene!==scene||node.dataset.festTeam!==team)
        throw Error('Wrong '+id+' theme or team on seat '+seat+' facing '+myDir);
    }
    if(!pin.offsetWidth||getComputedStyle(pin).pointerEvents!=='none'||!pin.textContent.trim())
      throw Error('Missing or obstructive pin for '+id+' on seat '+seat);
    icons.push(pin.textContent.trim());
  }
  if(id&&(icons[0]!==icons[2]||icons[1]!==icons[3]||icons[0]===icons[1]))
    throw Error('Expected distinct partner pairs for '+id+': '+icons.join(' '));
  return icons;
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
    const startMatch=()=>evaluate("resetGame();Object.assign(G,{phase:'prep',round:1});render()");
    await evaluate("myNick='小西';myDir='S';$('#lobby').hidden=true");
    await startMatch();
    const before=await evaluate('JSON.stringify(G)');
    const date=iso=>evaluate(`setGameDate('${iso}')`);
    const count=selector=>evaluate(`document.querySelectorAll('${selector}').length`);
    const tab='#emoteTabs [data-tab=holidays]',first='h-halloween-0',second='h-halloween-1';
    const choices='#emoteHolidays .emote-choice',choice=id=>choices+'[data-id="'+id+'"]';
    const hats=()=>evaluate(`[...document.querySelectorAll('.seat .who,#mebar .meinfo')].filter(el=>{
      const hat=getComputedStyle(el,'::after');
      return hat.content!=='none' && hat.backgroundImage!=='none';
    }).length`);
    const checkTheme=(id=null,scene=null)=>evaluate(`(${checkPins})(${JSON.stringify(id)},${JSON.stringify(scene)})`);
    const openTab=()=>evaluate(`$('#emoteBtn').click();$('${tab}').click();
      !$('#emotePanel').hidden && !$('#emoteHolidays').hidden && $('${tab}').getAttribute('aria-selected')==='true'`);
    assert.equal(await evaluate('new Date().getDate()'),1); // Shanghai has already entered November.
    assert.equal(await evaluate("HolidayDates.active(new Date()).find(h=>h.id==='halloween').delta"),0);
    assert.equal(await hats(),0);
    await checkTheme('halloween','halloween');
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
    await date('2027-11-03T23:59:30-04:00');
    assert.equal(await count(choice(first)),1);
    await date('2027-11-04T00:00:30-04:00');
    assert.equal(await count(choice(first)),0);
    assert.equal(await evaluate(`Emotes.sendEmote('${first}')`),false);
    assert.equal(await evaluate(`Emotes.guestEmote(2,'${second}')`),false);
    assert.equal(await evaluate(`Emotes.hostEmote(1,'${first}')`),false);
    await date('2027-07-20T12:00:00-04:00');
    assert.equal(await evaluate('HolidayDates.active().length'),0);
    await checkTheme();
    assert.equal(await evaluate(`$('${tab}').hidden && $('#emoteHolidays').hidden`),true);
    assert.equal(await hats(),0);
    for(const id of ['e03','e04','g04','p13','p14'])assert.equal(await count('#emotePanel [data-id='+id+']'),1);
    await evaluate("if(!$('#emotePanel').hidden)$('#emoteBtn').click()");
    await evaluate("for(let i=0;i<7;i++)$('.brand').click()");
    assert.equal(await count('.ny-star[data-drop]'),4);

    // Automatic effects follow the leading occasion. Manual choices remain until expiry.
    for(const [iso,total] of [['2027-12-22T23:59:30',0],['2027-12-23T00:00:30',4],
      ['2027-12-25T23:59:30',4],['2027-12-26T00:00:30',0],['2028-01-01T23:59:30',0]]){
      await date(iso+'-05:00');
      assert.equal(await hats(),total,iso);
    }
    await checkTheme('newyear','gift');
    await date('2028-01-02T00:00:30-05:00');
    await checkTheme('laba','snow');
    await date('2027-12-27T12:00:00-05:00');
    await evaluate('G.round=2;render()');
    await checkTheme('newyear','gift');
    await date('2027-12-29T12:00:00-05:00');
    await checkTheme('nye','gift');
    await evaluate('G.round=1;render()');
    await date('2027-12-25T12:00:00-05:00');
    const active=await evaluate("HolidayDates.active(new Date()).map(h=>h.id)");
    for(const id of ['christmas','christmaseve','boxing'])assert.ok(active.includes(id));
    assert.equal(await hats(),4);
    const south=await checkTheme('christmas','snow');
    await evaluate('NET.off=1;render()');
    assert.deepEqual(await checkTheme('christmas','snow'),south);
    await evaluate('NET.off=0;render()');
    // Changing direction alone must update cached pins. Opposite seats keep their team's icon.
    const east=south.slice(1).concat(south[0]);
    for(const [dir,icons] of [['E',east],['W',east],['N',south],['S',south]]){
      await evaluate(`myDir='${dir}';render()`);
      assert.deepEqual(await checkTheme('christmas','snow'),icons);
    }
    assert.equal(await openTab(),true);
    for(const id of active)assert.equal(await count(choices+'[data-id^="h-'+id+'-"]'),id==='christmas'?4:2);
    // A single Little New Year section combines both sets of artwork and uses the later expiry.
    for(const [iso,until] of [['01-28T00:00:00','2 月 1 日 截止'],['02-01T23:59:59','今日截止']]){
      await date('2027-'+iso+'-05:00');
      assert.deepEqual(await evaluate(`[...document.querySelectorAll('#emoteHolidays section')]
        .filter(row=>row.querySelector('b').textContent.includes('小年'))
        .map(row=>[row.querySelector('b').textContent,row.querySelector('small').textContent,
          ...[...row.querySelectorAll('button')].map(b=>b.textContent)])`),
        [['小年',until,'糖灯满天','灶糖纳福','年礼满天','开盒大吉']]);
      for(const id of ['little','littlesouth'])for(const n of [0,1])
        assert.equal(await evaluate(`Holidays.emote('h-${id}-${n}')?.theme.id`),id);
    }
    await date('2027-02-02T00:00:00-05:00');
    assert.equal(await count(choices+'[data-id^="h-little"]'),0);
    assert.equal(await evaluate("Holidays.emote('h-littlesouth-1')"),null);
    // Open every occasion on its actual date. Each variant should have a named button and visible preview.
    const checked=await evaluate(`(()=>{
      const seen=new Set();
      for(let t=Date.UTC(2027,0,1,16);t<Date.UTC(2028,0,1);t+=86400000){
        const day=new Date(t),today=HolidayDates.active(day).filter(h=>!h.delta).flatMap(h=>Holidays.variants(h.id));
        if(!today.length)continue;
        setGameDate(day.toISOString());
        for(const id of today)for(let variant=0;variant<2+(HOLIDAY_EXTRAS[id]?.effects.length||0);variant++){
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
    assert.equal(checked,148);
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
    await checkTheme('party','lantern');
    await evaluate('G.round++;render();showResult()');
    assert.equal(await count('#panel .holiday-result[data-holiday=canada]'),1);
    await checkTheme('canada','maple');
    await date('2027-07-02T00:00:00-04:00');
    await checkTheme('canada','maple');
    await date('2027-07-07T00:00:00-04:00');
    await checkTheme('nunavut','snow');
    assert.equal(await count('#panel .holiday-result[data-holiday=nunavut]'),1);
    await date('2027-01-31T23:59:59-05:00');
    await checkTheme('littlesouth','gift');
    assert.equal(await evaluate("$('#panel .holiday-result b').textContent"),'小年');
    await date('2027-02-01T00:00:00-05:00');
    await checkTheme('eve','gift');
    assert.equal(await count('#panel .holiday-result[data-holiday=eve]'),1);
    assert.equal(await count('.emote-show.'+first),0);
    await date('2027-07-20T12:00:00-04:00');
    assert.equal(await count('#panel .holiday-result'),0);
    await checkTheme();

    // Only the first hand of a match has a welcome. Re-rendering cannot repeat it.
    await evaluate('hideOverlay()');
    await startMatch();
    await date('2028-07-20T12:00:00-04:00');
    assert.equal(await evaluate("G.round=2;NewYear.firstRound()"),false);
    assert.equal(await evaluate("G.round=1;TEST=true;NewYear.firstRound()"),false);
    assert.equal(await evaluate("TEST=false;SPEC=true;NewYear.firstRound()"),false);
    assert.equal(await evaluate("SPEC=false;NewYear.firstRound()"),true);
    assert.equal(await evaluate("render();NewYear.firstRound()"),false);
    assert.equal(await count('.ny-greeting'),1);
    assert.equal(await evaluate("$('.ny-greeting').textContent"),'2027，好牌常来');
    assert.equal(await evaluate(`(()=>{
      const b=document.createElement('div');NewYear.champion(b);
      return b.querySelector('.ny-victory-year').textContent;
    })()`),'2027');

    // A change of date cannot replay the opening. Starting a new match does qualify.
    await evaluate("$('.ny-greeting').remove()");
    await date('2027-02-06T12:00:00-05:00');
    await checkTheme('spring','lantern');
    assert.equal(await evaluate('NewYear.firstRound()'),false);
    for(let match=0;match<2;match++){
      await startMatch();
      assert.equal(await evaluate('NewYear.firstRound()'),true);
      assert.equal(await evaluate('NewYear.firstRound()'),false);
      assert.equal(await count('.holiday-greeting'),1);
      assert.equal(await count('.ny-greeting:not(.holiday-greeting)'),0);
      const greeting=await evaluate("$('.holiday-greeting[data-holiday=spring]').textContent");
      const champion=await evaluate(`(()=>{
        const b=document.createElement('div');NewYear.champion(b);
        return b.querySelector('.holiday-champion[data-holiday=spring]')&&b.textContent;
      })()`);
      assert.match(greeting,/新春开好局，福气满牌桌/);
      assert.match(champion,/新春大吉，好牌连连/);
      for(const message of [greeting,champion]){
        assert.match(message,/春节/);
        assert.doesNotMatch(message,/2027/);
      }
      await evaluate("$('.holiday-greeting').remove()");
    }
    // Exercise every real opening, including all five events on the same February Monday.
    // Each host event must pick one theme that survives seat rotation and a snapshot.
    await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
    await send('Emulation.setDeviceMetricsOverride',{width:320,height:568,deviceScaleFactor:1,mobile:false});
    const openings=await evaluate(`(()=>{
      const checkPins=${checkPins};
      NET.mode='guest';NET.humans=new Set([0,1,2,3]);phoneSwitch();
      const seen=new Set(),lines=new Set();
      sessionStorage.removeItem('guandan-holiday-opening');
      for(let t=Date.UTC(2027,0,1,16);t<Date.UTC(2028,0,1);t+=86400000){
        const day=new Date(t),today=HolidayDates.active(day).filter(h=>!h.delta&&h.day===day.toISOString().slice(0,10))
          .flatMap(h=>Holidays.variants(h.id));
        if(!today.length)continue;
        setGameDate(day.toISOString());
        for(let i=0;i<today.length;i++){
          const event=roundEvt(true);event.cutter=1;
          startRound(event);
          const id=today[i],el=$('.holiday-greeting'),line=el?.querySelector('span')?.textContent;
          if(el?.dataset.holiday!==id||!line||!el.querySelector('canvas')||el.textContent.includes('2027'))
            throw Error('Missing holiday opening '+id);
          const r=el.getBoundingClientRect();
          if(r.left<0||r.right>innerWidth||el.scrollWidth>el.clientWidth+1)throw Error('Opening overflow '+id);
          const b=document.createElement('div');NewYear.champion(b);
          if(b.querySelector('.holiday-champion')?.dataset.holiday!==id||b.querySelector('span')?.textContent===line)
            throw Error('Mismatched end greeting '+id);
          checkPins(id,el.dataset.scene);
          if(getComputedStyle($('#mebar .meinfo')).backgroundImage==='none')
            throw Error('Missing name frame '+id);
          if(today.length>1&&(loadSnap(snapG(),1).holidayOffset||0)!==i)throw Error('Lost shared theme '+id);
          lines.add(line);seen.add(id);
        }
      }
      return [seen.size,lines.size];
    })()`);
    assert.deepEqual(openings,[60,60]);
    // Play successive matches at phone width. Extra deals must never consume a greeting.
    const extended=await evaluate(`(()=>{
      const days=new Map();
      for(let t=Date.UTC(2027,0,1,16);t<Date.UTC(2028,0,1);t+=86400000){
        const d=new Date(t),events=HolidayDates.active(d);
        if(events.length&&!days.has(events[0].id)&&events[1]?.delta!==events[0].delta)
          days.set(events[0].id,d.toISOString());
      }
      let total=0;
      for(const [id,extra] of Object.entries(HOLIDAY_EXTRAS)){
        if(!days.has(id))throw Error('No test date for '+id);
        setGameDate(days.get(id));
        const lines=new Set(),art=new Set();
        for(let i=0;i<=extra.greetings.length;i++){
          startRound(roundEvt(true));
          const el=$('.holiday-greeting'),label=el.querySelector('span'),h=Holidays.spotlight();
          const asset=el.querySelector('.holiday-crest .holiday-fx');
          if(el.dataset.holiday!==id||h.audio!==(i?id+(i+1):id)||!asset?.querySelector('canvas')||
            (i&&label.textContent!==extra.greetings[i-1]))throw Error('Opening mismatch '+id+' '+i);
          const r=el.getBoundingClientRect();
          if(r.left<0||r.right>innerWidth||el.scrollWidth>el.clientWidth+1||label.scrollWidth>label.clientWidth+1)
            throw Error('Narrow opening overflow '+id+' '+i);
          lines.add(label.textContent);art.add(asset.dataset.variant);
          $('.holiday-intro').remove();
          startRound(roundEvt(false));
          if($('.holiday-intro')||Holidays.spotlight().audio!==h.audio)throw Error('Replayed opening '+id);
          if(Holidays.spotlight().art===h.art)throw Error('Static result art '+id);
        }
        if(lines.size!==extra.greetings.length+1||art.size!==lines.size)throw Error('Duplicate opening '+id);
        total+=lines.size;
      }
      setGameDate('2027-02-13T23:59:50-05:00');
      if($('#emoteHolidays section small').textContent!=='今日截止'||Holidays.spotlight().id!=='spring')
        throw Error('Wrong Spring Festival cutoff');
      setGameDate('2027-02-14T00:00:00-05:00');
      if(Holidays.emote('h-spring-5')||Holidays.spotlight().id!=='valentine')throw Error('Spring expired late');
      setGameDate('2028-02-09T12:00:00-05:00');
      if(Holidays.spotlight().id!=='spring'||!Holidays.emote('h-lantern-3'))throw Error('Day 15');
      setGameDate('2027-12-31T12:00:00-05:00');
      startRound(roundEvt(true));
      return total;
    })()`);
    assert.equal(extended,45);
    // The live victory, loss and draw overlays all switch themes and release the effect on skip.
    await evaluate("$('.holiday-intro')?.remove();Sound.prefs.sfx=false;window.finished=0");
    for(const end of ['victory(0,done)','victory(1,done)','tieGame(done)']){
      await evaluate(`{const done=()=>finished++;${end}}`);
      assert.equal(await count('.fx-champ .holiday-champion[data-holiday=nye]'),1);
      assert.equal(await count('.ny-victory-year'),0);
      await b.delay(860);
      await evaluate("window.dispatchEvent(new PointerEvent('pointerdown'))");
      assert.equal(await count('.holiday-backdrop,.fx-champ'),0);
    }
    assert.equal(await evaluate('finished'),3);
    assert.equal(await evaluate("localStorage.getItem('guandan-lastError')"),null);
    console.log('Holidays: Toronto dates, seasonal hats, 60 team pin pairs, seat rotation, 148 previews, emotes, results, per-match greetings and victory effects passed');
  }finally{await b.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
