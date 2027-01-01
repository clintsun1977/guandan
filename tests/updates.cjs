const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const code=['table-return','updates'].map(n=>fs.readFileSync(path.join(__dirname,'../web/src/app/'+n+'.js'),'utf8')).join('\n');
const key='guandan-update-table-v1';
function setup(mode='host',phase='play'){
  const jobs=[],sent=[],replaced=[],store=new Map(),panel={dataset:{kind:'result'}},notes=[];
  const conn={open:true,send:m=>sent.push(m)};
  const ctx=vm.createContext({URL,console,Date,crypto:require('node:crypto'),APP_HASH:'c1977aaaaa',TEST:false,SPEC:false,
    G:{phase,levels:[9,14]},ML:{},RULES:{trib:true},DIRS:['S','E','N','W'],myDir:mode==='guest'?'E':'S',myNick:'小明',
    NET:{mode,hostConn:conn,code:'6754',lastCode:'6754',names:{0:'小王',1:'小明'},humans:new Set([0,1]),
      conns:new Map([['p',{conn,dir:'E'}]]),specs:new Map()},
    location:{protocol:'https:',href:'https://example.test/guandan/?test=1',replace:url=>replaced.push(url)},
    fetch:async()=>({ok:true,json:async()=>({hash:'c1977bbbbb',version:'new'})}),
    sessionStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},
    document:{addEventListener(){},createElement:()=>({setAttribute(){},remove(){}}),body:{appendChild:n=>notes.push(n)}},
    $:()=>panel,broadcast:m=>sent.push(m),addEventListener(){},snapG:()=>JSON.stringify(ctx.G),startNextIfReady(){},
    setInterval(){},setTimeout:(fn,ms)=>jobs.push({fn,ms})
  });
  vm.runInContext(code,ctx);
  return{ctx,conn,sent,replaced,store,notes,run:s=>vm.runInContext(s,ctx),timers:ms=>jobs.filter(j=>j.ms===ms),
    ack:m=>vm.runInContext('AppUpdates.reply(NET.hostConn,'+JSON.stringify(m)+')',ctx),
    receive:m=>vm.runInContext('AppUpdates.receive('+JSON.stringify(m)+')',ctx)};
}
(async()=>{
  const h=setup();await h.run('AppUpdates.check()');
  assert.equal(h.timers(3000).length,0);assert.equal(h.sent.length,0);
  h.run("G.phase='roundEnd';$('#panel').dataset.kind='';AppUpdates.atBoundary()");
  assert.equal(h.store.has(key),false); // result animation is still running
  h.run("$('#panel').dataset.kind='result';AppUpdates.atBoundary()");
  const prep=h.sent.at(-1);assert.equal(prep.t,'update-prepare');
  assert.equal(h.run('AppUpdates.beforeNext()'),true);
  assert.equal(h.timers(3000).length,0);
  assert.deepEqual(JSON.parse(JSON.parse(h.store.get(key)).snap).levels,[9,14]);
  assert.equal(JSON.parse(h.store.get(key)).seats[0][1],prep.ticket);
  const g=setup('guest');await g.run('AppUpdates.check()');
  assert.equal(g.sent[0].t,'update-check');
  g.receive(prep);assert.equal(g.sent.length,1); // no reply until the guest sees the result
  assert.equal(JSON.parse(g.store.get(key)).snap,undefined);
  assert.equal(JSON.parse(g.store.get(key)).dir,'E');
  g.run("G.phase='roundEnd';AppUpdates.atBoundary()");
  const ready=g.sent.at(-1);assert.equal(ready.t,'update-ready');assert.equal(ready.ok,true);
  h.ack({...ready,tableId:'wrong'});assert.equal(h.timers(3000).length,0);
  h.ctx.ready=ready;h.run('AppUpdates.reply({},ready)');assert.equal(h.timers(3000).length,0);
  h.ack(ready);h.ack(ready);
  assert.equal(h.sent.at(-1).t,'update-reload');
  g.receive({...h.sent.at(-1),hash:'c1977ddddd'});assert.equal(g.timers(3000).length,0);
  g.receive(h.sent.at(-1));
  for(const page of [h,g]){
    assert.equal(page.timers(3000).length,1);
    page.timers(3000)[0].fn();
    const url=new URL(page.replaced[0]);
    assert.equal(url.searchParams.get('v'),'c1977bbbbb');
    assert.equal(url.searchParams.get('test'),'1');
    assert.ok(!url.href.includes(prep.ticket));
  }
  const over=setup('solo','over');await over.run('AppUpdates.check()');
  assert.equal(over.timers(3000).length,1);
  const training=setup('solo','over');training.run('TEST=true');await training.run('AppUpdates.check()');
  assert.equal(training.timers(3000).length,0);assert.equal(training.run('AppUpdates.beforeNext()'),false);
  const guestWithoutHost=setup('guest','over');await guestWithoutHost.run('AppUpdates.check()');
  assert.equal(guestWithoutHost.run('AppUpdates.beforeNext()'),false);
  guestWithoutHost.receive({t:'update-reload',hash:'c1977bbbbb',tableId:'stale'});
  guestWithoutHost.receive({...prep,hash:'javascript:alert(1)'});
  assert.equal(guestWithoutHost.store.has(key),false);
  assert.equal(guestWithoutHost.timers(3000).length,0);
  const changed=setup('solo','start');await changed.run('AppUpdates.check()');
  changed.run("G.phase='play'");changed.timers(3000)[0].fn();assert.equal(changed.replaced.length,0);
  const blocked=setup('host','roundEnd');
  blocked.run("sessionStorage.setItem=()=>{throw Error('full')}");await blocked.run('AppUpdates.check()');
  assert.equal(blocked.run('AppUpdates.beforeNext()'),false);assert.equal(blocked.timers(3000).length,0);
  const timeout=setup('host','roundEnd');await timeout.run('AppUpdates.check()');
  const spec=setup('guest','roundEnd');spec.run("TEST=SPEC=true;NET.specCode='6754';APP_HASH='c1977bbbbb'");
  spec.receive({...timeout.sent.at(-1),spectator:true,dir:undefined});
  assert.equal(JSON.parse(spec.store.get(key)).spectator,true);
  assert.equal(spec.sent.at(-1).ok,true);
  timeout.timers(20000)[0].fn();assert.equal(timeout.sent.at(-1).t,'update-cancel');
  spec.receive(timeout.sent.at(-1));
  for(const page of [timeout,spec]){
    assert.equal(page.timers(3000).length,0);assert.equal(page.store.has(key),false);
    assert.equal(page.run('AppUpdates.beforeNext()'),false);
  }
  const missing=setup('host','roundEnd');await missing.run('AppUpdates.check()');
  const noSpace=setup('guest','roundEnd');noSpace.run("sessionStorage.setItem=()=>{throw Error('full')}");
  noSpace.receive(missing.sent.at(-1));assert.equal(noSpace.sent.at(-1).ok,false);
  missing.ack(noSpace.sent.at(-1));assert.equal(missing.timers(3000).length,0);
  assert.equal(missing.run('AppUpdates.beforeNext()'),false);
  const lost=setup('host','roundEnd');await lost.run('AppUpdates.check()');
  lost.run('AppUpdates.disconnect(NET.hostConn)');
  assert.equal(lost.store.has(key),false);assert.equal(lost.run('AppUpdates.beforeNext()'),false);
  console.log('Updates: result boundary, acknowledgement, spectator, storage failure, timeouts and cancellation passed');
})().catch(e=>{console.error(e);process.exitCode=1});
