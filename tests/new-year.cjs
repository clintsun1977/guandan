const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const code=fs.readFileSync(path.join(__dirname,'../web/src/effects/new-year.js'),'utf8');
function setup(reduced=false){
  const nodes=[];let now=10000;
  const make=()=>({className:'',style:{setProperty(k,v){this[k]=v}},listeners:{},children:[],
    appendChild(el){this.children.push(el)},setAttribute(k,v){this[k]=v},querySelector:()=>null,
    addEventListener(k,fn){this.listeners[k]=fn},click(){this.listeners.click?.()},
    getBoundingClientRect:()=>({left:100,top:100,width:100,height:30,right:200}),
    remove(){const i=nodes.indexOf(this);if(i>=0)nodes.splice(i,1)},
    insertBefore(el){this.year=el}});
  const brand=make(),classes=new Set(),body={offsetWidth:1000,appendChild:el=>nodes.push(el),
    classList:{add:c=>classes.add(c),remove:c=>classes.delete(c)}};
  const lobby={hidden:true};
  const ctx=vm.createContext({G:{round:1,phase:'play'},TEST:false,SPEC:false,innerWidth:1024,
    Date:class{static now(){return now}},Holidays:{spotlight:()=>null},
    Sound:{lines:[],say(id){this.lines.push(id)}},
    matchMedia:()=>({matches:reduced}),
    $:selector=>selector==='.brand'?brand:lobby,
    document:{body,createElement:make,querySelectorAll:()=>[make(),make(),make(),make()]},
    setTimeout(){return 1},clearTimeout(){}});
  vm.runInContext(code,ctx);
  return{ctx,nodes,classes,brand,lobby,make,advance:ms=>now+=ms,
    run:s=>vm.runInContext(s,ctx)};
}
const one=setup();
assert.equal(one.run('NewYear.firstRound()'),true);
assert.equal(one.nodes.filter(n=>n.className==='ny-greeting').length,1);
assert.equal(one.nodes[0].children.filter(n=>n.className==='ny-star').length,9);
assert.equal(one.run('NewYear.firstRound()'),false);
assert.deepEqual(one.ctx.Sound.lines,['default']);
assert.equal(one.run('G={round:1};NewYear.firstRound()'),true);
assert.equal(one.nodes.length,1);
const hidden=setup();hidden.run('SPEC=true');assert.equal(hidden.run('NewYear.firstRound()'),false);
assert.deepEqual(hidden.ctx.Sound.lines,[]);
const hats=setup();const before=hats.run('JSON.stringify(G)');
for(let i=0;i<6;i++)hats.brand.click();assert.equal(hats.classes.has('ny-hats'),false);
hats.brand.click();assert.equal(hats.classes.has('ny-hats'),true);
assert.equal(hats.nodes.filter(n=>n.className==='ny-star').length,4);
assert.ok(hats.nodes.every(n=>'data-drop' in n));
assert.equal(hats.run('JSON.stringify(G)'),before);
const slow=setup();for(let i=0;i<8;i++){slow.brand.click();slow.advance(1300)}assert.equal(slow.classes.size,0);
const lobby=setup();lobby.lobby.hidden=false;for(let i=0;i<7;i++)lobby.brand.click();assert.equal(lobby.classes.size,0);
const keyboard=setup();for(let i=0;i<7;i++)keyboard.brand.listeners.keydown({key:'Enter',repeat:false,preventDefault(){}});
assert.equal(keyboard.classes.has('ny-hats'),true);
const quiet=setup(true);assert.equal(quiet.run('NewYear.firstRound()'),true);
assert.equal(quiet.nodes[0].children.length,0);
quiet.ctx.banner=quiet.make();quiet.run('NewYear.champion(banner)');
assert.equal(quiet.ctx.banner.year.children.map(n=>n.textContent).join(''),'2027');
one.ctx.banner=one.make();one.run('NewYear.champion(banner)');
const children=one.ctx.banner.year.children;
assert.equal(children.filter(n=>n.className==='ny-star').length,16);
assert.equal(children.filter(n=>n.className==='ny-digit').length,4);
assert.equal(new Set(children.slice(0,4).map(n=>n.style['--delay'])).size,4);
console.log('New Year: per-match fallback, seven-click/keyboard surprise and reduced motion passed');
