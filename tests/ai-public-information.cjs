const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

(async () => {
  const files = ['web/src/core/cards.js','web/src/core/combinations.js','web/src/core/moves.js',
    'bot/clint/clint-bot.js','bot/clint/endgame-brain.js','web/src/hand/hints.js','bot/neural/neural-bot.js','web/src/game/state.js'];
  for (const file of ['sources','index.html']) {
    const script = file==='sources'?files.map(read).join('\n'):
      read(file).match(/<script>([\s\S]*?)<\/script>/)[1];
    new vm.Script(script);
    const jobs = [];
    const ctx = vm.createContext({assert,performance,console,BOT_MODELS:require('../bot/models.json'),
      setTimeout:fn=>jobs.push(fn)});
    vm.runInContext((file==='sources'?script:script.split('function resetGame(){')[0])+'\n'+
      read('web/src/game/clock.js')+'\n'+
      read('web/src/game/computer-players.js')+'\n'+
      read('web/src/lobby/rules.js').split('const ruleBtns=')[0]+'\n'+
      read('web/src/coach/coach.js').split("$('#coachName').textContent=")[0]+`
      let myNick='stezer0';const TOP5_NAMES=['stezer0','koala'];
      assert.equal(botId(),'danmcai');
      assert.equal(coachModel.guandanaiId,'029');
      for(const prev of ['clint','danmcai-reason','danmcai','guanzero','unsupported']){
        const localRules=JSON.stringify({bot:prev,botV:2,prepSec:30,coach:true});
        globalThis.localStorage={getItem:()=>localRules};
        loadRules();
        assert.equal(RULES.bot,['clint','guanzero'].includes(prev)?prev:'danmcai');
        assert.equal(RULES.prepSec,30);assert.equal(RULES.coach,true);
      }
      const deck=makeDeck();let nnCalls=0;
      applyTableRules({bot:'clint'});
      assert.equal(botId(),'clint');assert.equal(botLabel(),'Clint 规则机器人');
      assert.equal(NeuralBot.has('clint'),false);
      NeuralBot.preload=()=>assert.fail('Clint should not load weights');
      botPreload();
      applyTableRules({bot:'danmcai-reason'});
      assert.equal(botId(),'danmcai');
      NeuralBot.decide=(id,g,p)=>{
        nnCalls++;
        assert.equal(id,RULES.bot);
        assert.deepEqual(g.hands[p],G.hands[p]);
        for(let i=0;i<4;i++)if(i!==p){
          assert.equal(g.hands[i].length,G.hands[i].length);
          assert.ok(g.hands[i].every(c=>c===undefined));
        }
        return Promise.resolve(genPlays(g.hands[p],g.L)[0]);
      };
      for(const name of ['stezer0','SteZer0','other'])for(const model of ['danmcai','guanzero']){
        myNick=name;RULES.bot=model;
        G={tok:1,round:1,L:2,levels:[2,2],phase:'play',turn:2,log:[],out:[],passes:0,trick:null,
          hands:[0,1,2,3].map(p=>deck.slice(p*27,(p+1)*27))};
        const before=nnCalls;
        botStart(2);
        assert.equal(G.nn.id,model);assert.equal(G.brain,undefined);
        assert.equal(nnCalls,before+1);
      }
      assert.equal(botWaitMs(),60000);
      for(const [mode,limit] of [['20+60',20000],['30+60',30000]]){
        RULES.playMode=mode;
        assert.equal(botWaitMs(),limit);
      }
      RULES.playMode='60';
      assert.equal(inferNow(2),false); // Early-game knowledge never depends on the nickname.
      const hidden={get id(){throw Error('Another hand was read')}};
      G.hands=[Array(27).fill(hidden),Array(27).fill(hidden),deck.slice(54,81),Array(27).fill(hidden)];
      assert.equal(inferDeals(2).length,AIP.inferSamples);
      assert.ok(outside(2).plays.length);
      // The viewer still has private strength labels and normal coaching, even with the host toggle off.
      myNick='stezer0';G.turn=0;G.hands=[deck.slice(0,4),Array(4).fill(hidden),Array(4).fill(hidden),Array(4).fill(hidden)];
      RULES.coach=false;assert.equal(coachShown(),true);assert.equal(coachTop5(),true);
      NeuralBot.rate=async(id,g)=>{
        assert.equal(id,'danmcai');assert.equal(RULES.bot,'guanzero');
        for(const h of g.hands.slice(1))assert.ok(h.every(c=>c===undefined));
        const actions=NeuralBot._test.candidates(g.hands[0],g.L,null).map(pl=>pl?pl.cards.map(c=>c.id):[]);
        return{actions,values:actions.map((_,i)=>-i)};
      };
      renderCoach=()=>{};
      coachSnap();
    `,ctx,{timeout:30000});
    await jobs.shift()();
    vm.runInContext(`
      assert.equal(CO.turn.error,false);assert.ok(CO.turn.ranked.length>0);
      const best=CO.turn.ranked[0];
      assert.equal(best.index,0);assert.equal(coachGrade(CO.turn,best),'合理性 100%');
      coachRemember(best.shape);
      assert.equal(coachGrade(CO.last.s,CO.last.a),'合理性 100%');
      myNick='other';assert.equal(coachShown(),false);
    `,ctx);
    console.log(file+': selected models, public-information inference and normal coaching passed');
  }
})().catch(e=>{console.error(e);process.exitCode=1});
