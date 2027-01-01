const assert=require('node:assert/strict');
const startBrowser=require('./browser-session.cjs');
(async()=>{
  const browser=await startBrowser();
  try{
    const host=await browser.page(),player=await browser.page(),watcher=await browser.page();
    async function setup(page,mode,sid){
      // The following assertions compare a spectator's original bubble with
      // its echo after several cross-tab calls. Freeze the real expiry timer
      // while the test advances the holiday and cooldown clocks explicitly.
      await page.send('Emulation.setVirtualTimePolicy',{policy:'pause'});
      await page.evaluate(`
        // Just before Toronto midnight on the last day of the Halloween window.
        window.fakeNow=Date.parse('2027-11-03T23:59:45-04:00');
        window.Date=class extends Date{
          static now(){return fakeNow}
          constructor(...args){super(...(args.length?args:[fakeNow]))}
        };
        myNick=${JSON.stringify(mode==='host'?'房主':sid?'观众甲':'玩家乙')};myDir='S';CO.hidden=true;
        $('#lobby').hidden=true;resetGame();
        // Keep the half-second snapshot timer from admitting the pending spectator during this routing test.
        Object.assign(G,{hands:[0,1,2,3].map(p=>makeDeck().slice(p*27,(p+1)*27)),phase:'prep',busy:true,log:[],seen:[],
          returns:[],trib:[],ready:[],trickPlays:[],heapN:0,pw:[],fresh:[],rest:[],myOrder:[],fixed:[],last:[null,null,null,null]});
        NET.mode=${JSON.stringify(mode)};NET.off=${sid?0:mode==='guest'?1:0};NET.started=true;NET.hostDir='S';
        NET.pn=['房主','玩家乙','电脑甲','电脑乙'];NET.humans=new Set([0,1]);
        NET.specList=[{sid:10,name:'观众甲'},{sid:11,name:'观众乙'}];
        window.sent={player:[],spec10:[],spec11:[],unready:[],outgoing:[]};
        NET.hostConn={open:true,send:m=>sent.outgoing.push(m)};
        NET.conns=new Map([['player',{dir:'E',seen:fakeNow,conn:{peer:'player',open:true,send:m=>sent.player.push(m)}}]]);
        NET.specs=new Map([10,11,12].map(s=>['watch'+s,{sid:s,name:'观众'+s,ready:s!==12,seen:fakeNow,
          conn:{peer:'watch'+s,open:true,send:m=>sent[s===12?'unready':'spec'+s].push(m)}}]));
        ${sid?`NET.sid=${sid};enterTest(true);`:''}
        render();renderSpecBar();$('#overlay').hidden=true;
      `);
    }
    await setup(host,'host');await setup(player,'guest');await setup(watcher,'guest',10);
    assert.equal(await watcher.evaluate("!$('#emoteBtn').hidden&&getComputedStyle($('#emoteBtn')).display!=='none'"),true);
    const before=await host.evaluate('JSON.stringify(G)');
    assert.equal(await watcher.evaluate("Emotes.sendEmote('e03')"),true);
    const request=await watcher.evaluate('sent.outgoing.at(-1)');
    assert.equal(request.sid,undefined);assert.equal(request.seat,undefined);
    assert.equal(await watcher.evaluate("!!document.querySelector('.emote-bubble[data-seat=\"10\"]')"),true);
    await host.evaluate(`hostOnData(NET.specs.get('watch10').conn,${JSON.stringify({...request,sid:11,seat:0})})`);
    const published=await host.evaluate('sent.player.filter(m=>m.t===\'emote\').at(-1)');
    assert.equal(published.sid,10);assert.equal(published.seat,undefined);
    assert.equal(await host.evaluate('sent.spec10.filter(m=>m.t===\'emote\').length'),1);
    assert.equal(await host.evaluate('sent.spec11.filter(m=>m.t===\'emote\').length'),1);
    assert.equal(await host.evaluate('sent.unready.filter(m=>m.t===\'emote\').length'),0);
    await player.evaluate(`guestOnData(${JSON.stringify(published)})`);
    assert.equal(await player.evaluate("document.querySelector('.emote-bubble[data-seat=\"10\"]')?.textContent"),'🎆');
    await watcher.evaluate(`specOnData(${JSON.stringify(published)})`);
    assert.equal(await watcher.evaluate("document.querySelectorAll('.emote-bubble[data-seat=\"10\"]').length"),1);
    // Floods, invalid gifts, unknown spectators and unready connections cannot publish.
    await host.evaluate(`hostOnData(NET.specs.get('watch10').conn,${JSON.stringify(request)});
      hostOnData(NET.specs.get('watch12').conn,{t:'emote',id:'p13'});`);
    assert.equal(await host.evaluate('sent.player.filter(m=>m.t===\'emote\').length'),1);
    for(const expression of ["Emotes.hostSpecEmote(10,'g04',10)","Emotes.hostSpecEmote(10,'arbitrary text')","Emotes.hostSpecEmote(999,'p13')"])
      assert.equal(await host.evaluate(expression),false);
    // A spectator can gift any of the four players, including the host's seat 0.
    await watcher.evaluate(`fakeNow+=3000;$('#emoteBtn').click();$('#emoteGrid [data-id="g04"]').click()`);
    assert.equal(await watcher.evaluate("document.querySelectorAll('#emoteTargets .emote-target').length"),4);
    await watcher.evaluate("$('#emoteTargets [data-to=\"0\"]').click()");
    const gift=await watcher.evaluate('sent.outgoing.at(-1)');assert.equal(gift.to,0);assert.equal(gift.id,'g04');
    await host.evaluate(`fakeNow+=3000;hostOnData(NET.specs.get('watch10').conn,${JSON.stringify(gift)})`);
    const giftRelay=await host.evaluate('sent.player.filter(m=>m.t===\'emote\').at(-1)');
    await player.evaluate(`guestOnData(${JSON.stringify(giftRelay)})`);
    assert.equal(await player.evaluate("!!document.querySelector('.emote-gift[data-from=\"10\"][data-to=\"3\"]')"),true);
    // Player messages reach spectators too; seat 0 is the host, never the spectator themselves.
    await host.evaluate("fakeNow+=3000;Emotes.sendEmote('p13')");
    const hostPhrase=await host.evaluate('sent.spec10.filter(m=>m.t===\'emote\').at(-1)');
    await watcher.evaluate(`specOnData(${JSON.stringify(hostPhrase)})`);
    assert.equal(await watcher.evaluate("document.querySelector('.emote-bubble[data-seat=\"0\"]')?.textContent"),'新年快乐');
    // A player's packet cannot claim a spectator identity either.
    await host.evaluate("fakeNow+=3000;hostOnData(NET.conns.get('player').conn,{t:'emote',id:'e04',sid:10,seat:0})");
    const playerRelay=await host.evaluate('sent.spec10.filter(m=>m.t===\'emote\').at(-1)');
    assert.equal(playerRelay.seat,1);assert.equal(playerRelay.sid,undefined);
    // A seasonal emote follows the same spectator route until the holiday expires.
    assert.equal(await watcher.evaluate("fakeNow+=3000;Emotes.sendEmote('h-halloween-3')"),true);
    const holiday=await watcher.evaluate('sent.outgoing.at(-1)');
    assert.deepEqual(holiday,{t:'emote',id:'h-halloween-3'});
    const receive=`hostOnData(NET.specs.get('watch10').conn,${JSON.stringify(holiday)})`;
    await host.evaluate(receive);
    const relay=await host.evaluate("sent.player.filter(m=>m.t==='emote').at(-1)");
    assert.deepEqual(relay,{...holiday,sid:10});
    const display=`guestOnData(${JSON.stringify(relay)});!!$('.emote-bubble.h-halloween-3[data-seat="10"]')`;
    assert.equal(await player.evaluate(display),true);
    // Replay after midnight, with both sender and host cooldowns already over.
    for(const tab of [host,player,watcher])await tab.evaluate("fakeNow=Date.parse('2027-11-04T00:00:00-04:00')");
    assert.equal(await watcher.evaluate("Emotes.sendEmote('h-halloween-3')"),false);
    await host.evaluate(receive);
    assert.equal(await host.evaluate("sent.player.filter(m=>m.id==='h-halloween-3').length"),1);
    assert.equal(await player.evaluate(`$('.emote-bubble.h-halloween-3')?.remove();${display}`),false);
    await host.evaluate("hostOnData(NET.specs.get('watch10').conn,{t:'act',e:{k:'play',p:0,ids:[0]}})");
    assert.equal(await host.evaluate('JSON.stringify(G)'),before);
    // Local mute still permits your own emotes while hiding other senders.
    await watcher.evaluate("$('#emoteMute').checked=true;$('#emoteMute').dispatchEvent(new Event('change'));fakeNow+=3000");
    assert.equal(await watcher.evaluate("Emotes.sendEmote('e04')"),true);
    assert.equal(await watcher.evaluate("Emotes.guestSpecEmote(11,'e03')"),false);
    assert.equal(await watcher.evaluate("!!document.querySelector('.emote-bubble[data-seat=\"10\"]')"),true);
    // The preset catalogue is shared by players and spectators.
    assert.deepEqual(await host.evaluate("['e03','g04','e04','p13','p14'].map(id=>Emotes.EMOTES.some(e=>e.id===id))"),[true,true,true,true,true]);
    console.log('Spectator emotes: three browser contexts, routing, identity, cooldown, all four gift targets, holiday expiry, mute and game isolation passed');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
