// Only the host or solo player runs the table's selected network. Retired choices from
// saved rules or a returning table use the catalog default. Clint covers a failed network.
const botWaitMs=()=>Math.min(60000,playMs());
const botChoice=id=>NeuralBot.has(id)?id:BOT_MODELS.defaultId;
const botId=()=>botChoice(RULES.bot);
const botLabel=()=>NeuralBot.models.find(m=>m.id===botId()).label;
function applyTableRules(rules){
  Object.assign(RULES,rules);
  RULES.bot=botChoice(RULES.bot);
}
let botFailed='';
const BOT_USED=[]; // which computer actually made each seat's last move (for the round records)
function botPreload(){
  const id=botId();
  if(!isHost()||TEST)return;
  NeuralBot.preload(id).then(()=>{if(botFailed===id)botFailed=''},e=>console.warn('电脑模型没能加载',e));
}
// Both the coach and the computer receive only this seat's cards and public information.
function botView(p){
  return{hands:G.hands.map((h,i)=>i===p?h.slice():new Array(h.length)),
    trick:G.trick?{player:G.trick.player,play:G.trick.play}:null,passes:G.passes||0,
    log:G.log.slice(),levels:G.levels.slice(),L:G.L};
}
function botStart(p){
  const id=botId();
  if(botFailed===id){G.nn=null;brainStart(p);return}
  const nn={key:G.tok+':'+G.log.length+':'+p,id,at:performance.now(),done:false,pl:null,err:null};
  G.nn=nn;
  NeuralBot.decide(id,botView(p),p,NET.off).then(pl=>{nn.pl=pl;nn.done=true},e=>{nn.err=e;nn.done=true;console.warn('电脑模型出错',e)});
}
// the playing rules' move; when every hand is down to a few cards the 残局大脑 may put a better play in its place (bot/clint/endgame-brain.js)
const rulesMove=p=>endgameBrain(p,aiDecide(p));
// a computer on the rules, down to the last few cards: the 残局大脑 works while it "thinks" (a little at a time), and its play waits in G.brain
const brainWaitMs=()=>Math.min(32000,Math.max(1000,playMs()-3000)); // (a little over the brain's own limit, BRAIN.ms)
function brainStart(p){
  G.brain=null;
  if(!brainOn(p))return;
  const key=G.tok+':'+G.log.length+':'+p,rules=aiDecide(p),b={key,at:performance.now(),done:false,pl:rules,rules};
  G.brain=b;
  endgameBrainAsync(p,rules,()=>G.brain===b,pl=>{b.pl=pl;b.done=true});
}
// the computer's move now; undefined while its network is still working on it
function aiMove(p){
  const nn=G.nn;
  BOT_USED[p]='clint';
  const br=G.brain;
  if(!nn&&br&&br.key===G.tok+':'+G.log.length+':'+p){
    if(!br.done&&performance.now()-br.at<brainWaitMs())return undefined;
    G.brain=null;
    return br.done?br.pl:br.rules;
  }
  if(!nn||nn.key!==G.tok+':'+G.log.length+':'+p)return rulesMove(p);
  if(!nn.done){
    if(performance.now()-nn.at<botWaitMs())return undefined;
    nn.err=Error('timeout');
  }
  G.nn=null;
  if(nn.err){botFail(nn.id);return rulesMove(p)}
  if(!nn.pl){if(!G.trick)return rulesMove(p);BOT_USED[p]=nn.id;return null}
  const cards=nn.pl.cards.map(c=>G.hands[p].find(x=>x.id===c.id));
  if(cards.some(c=>!c)||!beats(nn.pl,G.trick&&G.trick.play))return rulesMove(p);
  BOT_USED[p]=nn.id;
  return{...nn.pl,cards};
}
function botFail(id){
  if(botFailed===id)return;
  botFailed=id;
  setMsg(`${botLabel()} 没能加载，电脑改用 Clint 规则出牌`,true);
}
