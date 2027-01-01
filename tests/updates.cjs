const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const code=fs.readFileSync(path.join(__dirname,'../web/src/app/updates.js'),'utf8');
function setup(mode='host',phase='play'){
  const jobs=[],sent=[],replaced=[],store=new Map(),panel={dataset:{kind:'result'}};
  const ctx=vm.createContext({URL,console,Date,APP_HASH:'c1977aaaaa',TEST:false,SPEC:false,
    G:{phase},NET:{mode,hostConn:{open:true,send:m=>sent.push(m)}},
    location:{protocol:'https:',href:'https://example.test/guandan/',replace:url=>replaced.push(url)},
    fetch:async()=>({ok:true,json:async()=>({hash:'c1977bbbbb',version:'new'})}),
    sessionStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},
    document:{addEventListener(){},createElement:()=>({setAttribute(){}}),body:{appendChild(){}}},
    $:()=>panel,broadcast:m=>sent.push(m),addEventListener(){},
    setInterval(){},setTimeout:(fn,ms)=>{if(ms===3000)jobs.push(fn)}
  });
  vm.runInContext(code,ctx);
  return{ctx,jobs,sent,replaced,run:s=>vm.runInContext(s,ctx)};
}
(async()=>{
  const h=setup();await h.run('AppUpdates.check()');
  assert.equal(h.jobs.length,0);assert.equal(h.sent[0].t,'update-pending');
  h.run("G.phase='roundEnd';AppUpdates.atBoundary()");assert.equal(h.jobs.length,0);
  h.run("G.phase='over';AppUpdates.atBoundary()");assert.equal(h.jobs.length,1);
  assert.equal(h.sent.at(-1).t,'update-reload');
  assert.equal(h.run('AppUpdates.beforeNext()'),true);
  h.jobs[0]();assert.equal(new URL(h.replaced[0]).searchParams.get('v'),'c1977bbbbb');
  const duringAnimation=setup('host','over');
  duringAnimation.run("$('#panel').dataset.kind=''");await duringAnimation.run('AppUpdates.check()');
  assert.equal(duringAnimation.jobs.length,0);
  const g=setup('guest');await g.run('AppUpdates.check()');
  assert.equal(g.jobs.length,0);assert.equal(g.sent[0].t,'update-check');
  g.run("AppUpdates.receive({t:'update-reload',hash:'c1977bbbbb'})");assert.equal(g.jobs.length,0);
  g.run("G.phase='over';AppUpdates.atBoundary()");assert.equal(g.jobs.length,1);
  const training=setup('solo','over');training.run('TEST=true');await training.run('AppUpdates.check()');
  assert.equal(training.jobs.length,0);assert.equal(training.run('AppUpdates.beforeNext()'),false);
  const guestWithoutHost=setup('guest','over');await guestWithoutHost.run('AppUpdates.check()');
  assert.equal(guestWithoutHost.run('AppUpdates.beforeNext()'),false);
  const invalid=setup();invalid.run("AppUpdates.receive({t:'update-reload',hash:'javascript:alert(1)'})");
  assert.equal(invalid.jobs.length,0);
  const same=setup('guest','over');same.run("AppUpdates.receive({t:'update-reload',hash:APP_HASH})");assert.equal(same.jobs.length,0);
  console.log('Updates: match boundary, result animation, room coordination and reload safeguards passed');
})().catch(e=>{console.error(e);process.exitCode=1});
