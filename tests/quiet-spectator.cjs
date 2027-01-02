// Run on the built game with Node 22+ and Chrome. Only in-memory connections are used.
const assert=require('node:assert/strict');
const startBrowser=require('./browser-session.cjs');
const json=JSON.stringify;
(async()=>{
  const browser=await startBrowser();
  try{
    const host=await browser.page(),player=await browser.page(),watcher=await browser.page();
    const H=host.evaluate,P=player.evaluate,W=watcher.evaluate;
    await player.send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false});
    assert.equal(await P('isPhone()'),true);
    // Check typing one character at a time, including prefixes and the normal phone length limit.
    assert.deepEqual(await P(`['0x4','0X42','abcd','0x42'].map(name=>{
      const n=$('#nick');n.value='';
      for(const ch of name){n.value+=ch;n.dispatchEvent(new Event('input'))}
      return nickNow();
    })`),['0x4','0X42','abc','0x42']);
    for(const page of [host,player,watcher]){
      await page.send('Emulation.setVirtualTimePolicy',{policy:'pause'});
      await page.evaluate(`
        const Time=Date;
        window.Date=class extends Time{
          static now(){return Time.parse('2027-02-08T16:00:00Z')}
          constructor(...a){super(...(a.length?a:[Date.now()]))}
        };
        window.sent={};
        window.link=peer=>{
          sent[peer]=[];
          return {peer,open:true,send:msg=>sent[peer].push(structuredClone(msg))};
        };
        window.connectSeat=peer=>{
          const conn=link(peer);
          NET.conns.set(peer,{conn,seen:Date.now()});
          return conn;
        };
        NET.hostConn=link('out');
        NET.hostDir='S';NET.pn=['房主','玩家','电脑','电脑'];
        NET.humans=new Set([0,1]);
        myDir='S';myNick='房主';CO.hidden=true;$('#lobby').hidden=true;
      `);
    }
    await H(`
      NET.mode='host';NET.peer={id:'host'};window.Peer=undefined;
      NET.lobby.S=myNick;
      window.watch=(peer,name,ticket)=>{
        const conn=connectSeat(peer);
        hostOnData(conn,{t:'watch',name,ticket});
        const sp=NET.specs.get(peer);
        if(!sp)return sent[peer].at(-1)?.t;
        sp.ready=true;broadcastSpecs();syncRoomOpt();
        return sp.sid;
      };
      window.leave=peer=>hostOnClose(NET.specs.get(peer).conn);
      lobbyStatus('waiting');watch('waiting','0x42');leave('waiting');
    `);
    assert.equal(await H("$('#lobbyStatus').textContent"),'waiting');
    await P("sendSit('E')");
    const seat=await P('sent.out.at(-1)');
    assert.equal(seat.name,'0x42');
    assert.equal(await H(`hostOnData(connectSeat('newSeat'),${json(seat)});NET.lobby[NET.conns.get('newSeat').dir]`),'0x42');
    // Set up a fresh table with an unrelated seated guest and the quiet nickname watching.
    await H(`
      NET.conns.clear();NET.lobby={S:'房主',E:'玩家',N:null,W:null};
      connectSeat('player');Object.assign(NET.conns.get('player'),{dir:'E',name:'玩家'});
    `);
    for(const [page,mode,name,off] of [[host,'host','房主',0],[player,'guest','玩家',1],[watcher,'guest','0x42',0]]){
      await page.evaluate(`
        NET.mode='${mode}';NET.off=${off};NET.started=true;
        myNick='${name}';myDir=DIRS[NET.off];resetGame();
        Object.assign(G,{phase:'prep',busy:true,log:[],seen:[],returns:[],trib:[],ready:[],trickPlays:[],
          heapN:0,pw:[],fresh:[],rest:[],myOrder:[],fixed:[],last:[null,null,null,null],
          hands:[0,1,2,3].map(p=>makeDeck().slice(p*27,(p+1)*27))});
        render();$('#overlay').hidden=true;
      `);
    }
    const sid=await H("setMsg('playing');watch('quiet','0x42')");
    assert.equal(await H("$('#msg').textContent"),'playing');
    assert.equal(await H("$('#specVoice').hidden"),true);
    assert.deepEqual(await H("specsMsg().list"),[{sid,name:'观众',want:false,quiet:true}]);
    await W(`NET.sid=${sid};enterTest(true);render();$('#wantBtn').hidden=false`);
    async function sync(names,connected=true){
      const message=await H("sent.player.filter(m=>m.t==='specs').at(-1)");
      assert.deepEqual(message,await H('specsMsg()'));
      assert.ok(!json(message).includes('0x42'));
      await P(`guestOnData(${json(message)})`);
      if(connected){
        assert.deepEqual(await H("sent.quiet.filter(m=>m.t==='specs').at(-1)"),message);
        await W(`specOnData(${json(message)})`);
      }
      for(const read of connected?[H,P,W]:[H,P]){
        assert.equal(await read("$('#specBar').hidden"),!names.length);
        assert.deepEqual(await read("[...document.querySelectorAll('#specBar .sn')].map(n=>n.textContent)"),names);
      }
    }
    await sync([]);
    for(const [i,name] of ['0x4','0X42'].entries()){
      await H(`watch('regular${i}','${name}')`);
      assert.equal(await H("$('#msg').textContent"),`${name} 来观战（现在 ${i+1} 人观战）`);
      await sync(['0x4','0X42'].slice(0,i+1));
    }
    await H("leave('regular0')");
    assert.equal(await H("$('#msg').textContent"),'0x4 离开了观战');
    await sync(['0X42']);
    await H("leave('regular1')");
    await sync([]);
    // No nameplate is needed to anchor a voluntary reaction.
    assert.equal(await W("Emotes.sendEmote('e01')"),true);
    const relay=async()=>{
      const msg=await W('sent.out.at(-1)');
      await H(`hostOnData(NET.specs.get('quiet').conn,${json(msg)})`);
    };
    await relay();
    const emote=await H("sent.player.filter(m=>m.t==='emote').at(-1)");
    assert.deepEqual(emote,{t:'emote',sid,id:'e01'});
    await P(`guestOnData(${json(emote)})`);
    await W(`specOnData(${json(emote)})`);
    for(const read of [H,P,W]){
      assert.equal(await read(`document.querySelectorAll('.emote-bubble[data-seat="${sid}"]').length`),1);
      assert.equal(await read("$('#emoteLive').textContent"),'墨镜');
      assert.equal(await read(`Emotes.showEmote(${sid},'p13')&&$('#emoteLive').textContent`),'新年快乐');
      assert.equal(await read(`Emotes.showEmote(${sid},'g04',2)`),true);
      const gift=await read("[$('#emoteLive').textContent,$('.emote-gift.g04').title]");
      assert.equal(gift[0],gift[1]);
      assert.match(gift[0],/收到新年红包$/);
      assert.doesNotMatch(gift[0],/0x42|观众|观战|→/);
      assert.equal(await read(`Emotes.showEmote(${sid},'h-spring-2')&&$('#emoteLive').textContent`),'春节 · 醒狮拜年');
      assert.equal(await read(`!!$('.emote-show.h-spring-2 canvas')&&!$('.emote-bubble[data-seat="${sid}"]')`),true);
    }
    await player.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
    assert.equal(await P(`Emotes.showEmote(${sid},'e03')&&$('#emoteLive').textContent`),'新年烟花');
    assert.equal(await P(`!!$('.emote-show.e03')&&!$('.emote-bubble[data-seat="${sid}"]')`),true);
    await H(`hostOnData(NET.specs.get('quiet').conn,{t:'mic',on:true})`);
    const mute=`$('#specVoice button[data-sid="${sid}"]')`;
    assert.equal(await H("$('#specVoice').hidden"),false);
    assert.equal(await H(mute+'.textContent'),'观战 观众：语音开');
    await H(mute+'.click()');
    assert.equal(await H(`NET.mics[${sid}]`),false);
    assert.deepEqual(await H("sent.quiet.filter(m=>m.t==='vmute').at(-1)"),{t:'vmute',off:true});
    assert.equal(await H(mute+'.textContent'),'观战 观众：语音已关');
    await W("$('#wantBtn').click();if($('#privacyDialog').open)$('#privacyAccept').click()");
    assert.deepEqual(await W('sent.out.at(-1)'),{t:'want'});
    await relay();
    await sync([]);
    for(const read of [H,P]){
      assert.equal(await read("$('#wantBanner').hidden"),false);
      assert.equal(await read("$('#wantTxt').textContent"),'观战人 观众 请战下一局');
    }
    assert.equal(await P("$('#restBtn').hidden"),false);
    await H("hostRest(NET.conns.get('player'))");
    await sync([]);
    assert.equal(await P("$('#wantTxt').textContent"),'玩家 休息，下一局 观众 上场');
    await H("setMsg('playing');leave('quiet')");
    await sync([],false);
    assert.equal(await H("$('#msg').textContent"),'playing');
    assert.equal(await H("$('#specVoice').hidden"),true);
    assert.equal(await P("$('#wantBanner').hidden"),true);
    assert.equal(await H('NET.specs.size'),0);
    // Six ordinary spectators still fit if the quiet watcher comes first or last.
    const names=Array.from({length:6},(_,i)=>'观众'+(i+1));
    await H("watch('quiet','0x42')");
    for(const name of names)assert.equal(typeof await H(`watch('${name}','${name}')`),'number');
    assert.equal(await H("$('#msg').textContent"),'观众6 来观战（现在 6 人观战）');
    assert.equal(await H("watch('overflow','第七人')"),'specfull');
    await H("leave('quiet')");
    assert.equal(await H("watch('case','0X42')"),'specfull');
    const quietSid=await H("watch('quiet','0x42')");
    assert.equal(typeof quietSid,'number');
    await W(`NET.sid=${quietSid}`);
    await sync(names);
    assert.equal(await H("new Set(NET.specList.map(v=>v.sid)).size"),7);
    assert.equal(await H("Emotes.hostSpecEmote("+quietSid+",'e01')&&$('#emoteLive').textContent"),'墨镜');
    // No free place for a retiring player until an ordinary watcher goes away.
    await H("hostOnData(NET.specs.get('quiet').conn,{t:'want'});hostRest(NET.conns.get('player'))");
    assert.equal(await H("!NET.swap&&$('#wantBanner').hidden&&NET.specs.get('quiet').want"),true);
    await H("leave('观众6')");
    assert.equal(await H("!$('#wantBanner').hidden"),true);

    // Rebuild the host's reservations from the real saved hand-off. The five
    // ordinary tickets still leave a sixth slot, even before 0x42 has returned.
    const reservations=await H(`(()=>{
      NET.code='4321';
      TableReturn.prepare(APP_HASH);
      const saved=JSON.parse(sessionStorage.getItem('guandan-update-table-v1')).specs;
      TableReturn.clear();
      NET.specs.clear();
      NET.returnSpecs=new Map(saved.map(v=>[v.ticket,v]));
      return saved;
    })()`);
    const hidden=reservations.find(v=>v.quiet),regular=reservations.filter(v=>!v.quiet);
    assert.equal(hidden.sid,quietSid);
    assert.equal(regular.length,5);
    // Admission counts connections that have not received their first snapshot yet.
    await H("hostOnData(connectSeat('pending'),{t:'watch',name:'等候中'})");
    assert.equal(await H("sent.pending[0].t"),'wait');
    assert.equal(await H("watch('overflow','第七人')"),'specfull');
    assert.equal(await H(`watch('wrong','第七人','${hidden.ticket}')`),'specfull');
    assert.equal(await H(`watch('quiet','0x42','${hidden.ticket}')`),quietSid);
    for(const [i,ticket] of regular.entries())
      assert.equal(await H(`watch('r${i}','${names[i]}','${ticket.ticket}')`),ticket.sid);
    assert.equal(await H('NET.returnSpecs.size'),0);
    await H("NET.specs.get('pending').ready=true;broadcastSpecs()");
    await sync(['等候中',...names.slice(0,5)]);
    assert.equal(await H("watch('overflow','第七人')"),'specfull');
    // A queued quiet request cannot get in the way of a normal one-for-one swap.
    await H("hostOnData(NET.specs.get('r0').conn,{t:'want'});hostRest(NET.conns.get('player'))");
    assert.equal(await H('NET.swap.sid'),regular[0].sid);
    console.log('Quiet spectator: full room in both arrival orders, return tickets, rosters, emotes, mute, swaps and disconnect passed');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
