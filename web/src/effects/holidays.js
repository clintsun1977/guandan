// The date engine determines eligibility. Network messages carry only a preset id, never text or artwork.
const Holidays=(()=>{
  const themes=new Map();
  function theme(id,name,icon,scene,accent,gold,phrase,first,second){
    themes.set(id,Object.freeze({id,name,icon,scene,accent,gold,phrase,labels:[first,second]}));
  }
  const red='#ff694f',peach='#ffaf8a',pink='#ff86b1',leaf='#80dfa6',ice='#87dbff',violet='#c5a5ff';
  const gold='#ffe294',cream='#fff1ce',pearl='#deefff',rose='#ffdae9',mint='#d1ffde';
  // Traditional Chinese calendar and seasonal observances.
  theme('laba','腊八节','🥣','snow',ice,cream,'腊八粥香，岁末年暖','粥香飘雪','冰花粥暖');
  theme('little','北方小年','🍬','lantern',red,gold,'灶糖甜，年味浓','糖灯满天','灶糖纳福');
  theme('littlesouth','南方小年','🍊','gift',peach,gold,'辞旧迎新，大吉大利','年礼满天','开盒大吉');
  theme('eve','除夕','🥟','gift',red,cream,'今夜围坐，岁岁团圆','年礼纷飞','团圆福盒');
  theme('spring','春节','🧨','lantern',red,gold,'新春大吉，好牌连连','福灯满天','红灯纳福');
  theme('lantern','元宵节','🏮','moon',peach,gold,'月圆灯明，人团圆','月上柳梢','花灯映月');
  theme('dragonhead','龙抬头','🐲','lantern',leaf,gold,'二月二，龙抬头','龙灯飞舞','抬头见喜');
  theme('qingming','清明节','🌿','quiet',leaf,mint,'清风寄思，春日安宁','春风寄思','一盏心灯');
  theme('dragon','端午节','🐉','river',leaf,gold,'端午安康，顺水顺风','龙舟竞渡','荷塘涟漪');
  theme('qixi','七夕节','💞','moon',pink,rose,'星河相望，鹊桥相逢','星河相会','月下心愿');
  theme('ghost','中元节','🪷','quiet',violet,cream,'一灯一念，遥寄思亲','莲花寄思','点灯寄念');
  theme('midautumn','中秋节','🥮','moon',peach,gold,'海上生明月，天涯共此时','彩云追月','月下放灯');
  theme('double9','重阳节','🌼','flowers',peach,gold,'登高望远，岁岁安康','秋菊满庭','金菊成环');
  theme('winter','冬至','🥟','snow',ice,pearl,'冬至福至，围炉团圆','瑞雪迎冬','冰花团圆');

  theme('arbor','植树节','🌱','flowers',leaf,mint,'种下一点绿，长成一片林','春风新绿','花环护苗');
  theme('labourcn','五一劳动节','🛠️','flowers',red,gold,'辛苦了，今天歇一歇','鲜花致敬','劳动之花');
  theme('youth','五四青年节','🪁','flowers',ice,cream,'趁春风，放飞少年梦','春风纸鸢','花开正好');
  theme('children','六一儿童节','🎈','gift',pink,pearl,'童心不打烊','缤纷礼物','童年宝盒');
  theme('party','建党节','⭐','lantern',red,gold,'七月流光，万家灯火','星光点点','红灯映星');
  theme('army','建军节','🫡','lantern',leaf,gold,'致敬守护家园的人','万家灯火','灯火致敬');
  theme('victory','抗战胜利纪念日','🕊️','quiet',ice,pearl,'铭记历史，珍爱和平','白花寄思','和平之光');
  theme('teachers','教师节','📚','flowers',peach,cream,'桃李满园，谢谢老师','桃李花雨','书香花环');
  theme('nationalcn','中国国庆节','🇨🇳','lantern',red,gold,'山河锦绣，国泰民安','华灯初上','锦绣灯笼');
  theme('journalist','记者节','📷','gift',ice,pearl,'谢谢你，记录每一个瞬间','时光礼物','打开记忆');
  theme('peace','国家公祭日','🕯️','quiet',ice,pearl,'悼念遇难同胞，祈愿和平','白花悼念','烛光祈愿');

  // Canadian national, provincial and territorial occasions.
  theme('flag','加拿大国旗日','🇨🇦','maple',red,cream,'一叶枫红，四海相聚','枫叶纷飞','枫叶之心');
  theme('family','家庭日','🏡','snow',ice,cream,'一家人，坐一桌','雪落小屋','冰花暖家');
  theme('riel','路易·里尔日','♾️','snow',ice,pearl,'铭记梅蒂人的历史','雪原回望','冰晶印记');
  theme('islander','岛民日','🏝️','gift',leaf,cream,'海岛有约，围坐一桌','海风送礼','小岛惊喜');
  theme('heritage','新斯科舍遗产日','⛵','snow',ice,pearl,'听海风，忆往昔','海港初雪','冰晶帆影');
  theme('friday','耶稣受难日','🕊️','quiet',violet,pearl,'愿平安与你同在','白花静思','点亮平安');
  theme('easter','复活节','🐣','easter',pink,cream,'小小彩蛋，藏着春天','彩蛋缤纷','小兔破壳');
  theme('eastermon','复活节星期一','🐰','easter',leaf,mint,'带着春天，踏青去','春日蛋雨','兔兔探头');
  theme('victoria','维多利亚日','👑','flowers',violet,gold,'初夏花开，长周末愉快','初夏花雨','花冠加冕');
  theme('patriots','魁北克爱国者日','⚜️','flowers',ice,pearl,'铭记过去，珍惜今天','蓝白花雨','百合花环');
  theme('indigenous','加拿大原住民日','☀️','flowers',leaf,gold,'共赏多元文化，彼此倾听','夏日花开','向阳花环');
  theme('quebec','魁北克省庆日','⚜️','flowers','#76acff',pearl,'Bonne fête nationale !','蓝白花海','百合盛放');
  theme('canada','加拿大日','🍁','maple',red,cream,'Happy Canada Day!','漫天红枫','枫叶比心');
  theme('nunavut','努纳武特日','☀️','snow',ice,cream,'极昼长明，北方好时光','北方飞雪','极昼冰晶');
  theme('civic','八月公民假日','⛱️','gift',peach,cream,'给自己放个小假','夏日礼物','假期惊喜');
  theme('bc','卑诗省日','🏔️','flowers',ice,mint,'山海之间，夏花正好','山间花雨','群山花环');
  theme('discovery','育空发现日','⛏️','gift',peach,gold,'淘到一颗金色惊喜','淘金礼雨','打开金矿');
  theme('labourca','加拿大劳动节','🧰','maple',peach,gold,'放下忙碌，享受长周末','初秋枫雨','枫叶致谢');
  theme('truth','真相与和解日','🧡','quiet','#ff9d52',cream,'倾听，铭记，同行','白花静思','橙色烛光');
  theme('thanks','加拿大感恩节','🥧','maple',peach,gold,'谢谢你，来这一桌','丰收枫雨','感恩比心');
  theme('remember','加拿大阵亡将士纪念日','🌺','quiet',red,cream,'永志不忘 · Lest we forget','静默献花','追思烛光');
  theme('boxing','节礼日','🎁','gift',red,gold,'拆开一份冬日惊喜','礼物纷飞','惊喜开箱');

  // Shared holidays, festivals and days of appreciation.
  theme('newyear','元旦','🌅','gift',red,gold,'新岁开局，万事顺意','新年礼雨','开年好礼');
  theme('valentine','情人节','💌','flowers',pink,rose,'有你同桌，心意成双','玫瑰花雨','花环传情');
  theme('women','国际妇女节','🌷','flowers',violet,rose,'愿你自在，尽情绽放','春日花雨','为你盛开');
  theme('patrick','圣帕特里克节','☘️','flowers',leaf,mint,'愿好运常伴你左右','绿意满屏','幸运花环');
  theme('april','愚人节','🤡','gift',violet,gold,'这回真有好牌，信不信','惊喜连连','整蛊盒子');
  theme('earth','世界地球日','🌏','flowers',leaf,mint,'同一片蓝天，同一个家','春风拂绿','环抱地球');
  theme('mother','母亲节','💐','flowers',pink,rose,'妈妈，送你一束花','康乃馨雨','花环献爱');
  theme('nurses','国际护士节','🩺','flowers',ice,mint,'谢谢你，守护每一天','致谢花雨','守护花环');
  theme('father','父亲节','👔','gift',ice,cream,'爸爸，今天你坐头家','心意满满','爸爸的礼物');
  theme('halloween','万圣夜','🎃','halloween','#ff9042',gold,'不给糖，就捣蛋','幽灵出没','南瓜灯亮');
  theme('christmaseve','平安夜','🔔','moon',ice,gold,'铃声轻响，岁岁平安','月夜铃声','点灯祈愿');
  theme('christmas','圣诞节','🎄','snow',ice,cream,'圣诞快乐，愿美好降临','漫天飞雪','雪晶绽放');
  theme('nye','跨年夜','🕛','gift',violet,gold,'新年倒数，下一局见','跨年礼雨','零点惊喜');

  let current=[],minute=-1,signature='',pinKey='',onChange;
  const presets=new Map(),seen=new WeakSet();
  function paint(el,h){
    el.dataset.holiday=h.id;
    el.style.setProperty('--fest-color',h.accent);
    el.style.setProperty('--fest-ink',h.gold);
  }
  function pins(){
    const round=Math.max(0,(G?.round||1)-1);
    const key=signature+'|'+round+'|'+NET.off;
    if(pinKey===key)return;
    pinKey=key;
    for(let seat=0;seat<4;seat++){
      const plate=seat?$('#seat'+seat+' .who'):$('#mebar .meinfo');
      const old=plate.querySelector('.holiday-pin');
      if(!current.length){old?.remove();continue}
      // Use the room's seat order even on a guest's rotated table.
      const h=current[(toAbs(seat)+round)%current.length];
      const el=old||document.createElement('span');
      el.className='holiday-pin';el.setAttribute('aria-hidden','true');
      paint(el,h);el.textContent=h.icon;
      if(!old)plate.append(el);
    }
  }
  function result(){
    const panel=$('#panel');
    if(panel.dataset.kind!=='result')return;
    const old=panel.querySelector('.holiday-result');
    if(!current.length||!G?.result||(TEST&&!SPEC)){old?.remove();return}
    // Give an occasion on its actual day priority. On other days share the spotlight by round.
    const today=current.filter(h=>!h.delta),choices=today.length?today:current;
    const h=choices[Math.max(0,G.round-1)%choices.length];
    if(old?.dataset.holiday===h.id)return;
    old?.remove();
    const mark=document.createElement('div');
    mark.className='holiday-result';paint(mark,h);
    mark.dataset.scene=h.scene;
    // Only trusted, local catalog text goes into this trim.
    mark.innerHTML='<span aria-hidden="true">'+h.icon+'</span><div><b>'+h.name+'</b><small>'+h.phrase+'</small></div>';
    const art=document.createElement('aside');
    art.className='holiday-preview';art.setAttribute('aria-hidden','true');
    HolidayFX.play(h,1,art,true);
    mark.append(art);
    if(!seen.has(G.result)){
      seen.add(G.result);
      mark.classList.add('enter');
    }
    panel.prepend(mark);
  }
  function refresh(force=true){
    const now=Math.floor(Date.now()/60000);
    if(force||minute!==now){
      minute=now;
      const active=HolidayDates.active(),key=active.map(h=>h.id+':'+h.day+':'+h.delta).join(',');
      if(key!==signature){
        signature=key;
        current=active.map(d=>({...themes.get(d.id),...d}));
        presets.clear();
        for(const h of current){
          h.effects=h.labels.map((label,variant)=>{
            const id='h-'+h.id+'-'+variant;
            const e={id,kind:'emoji',label:h.name+' · '+label,text:h.icon,theme:h,variant};
            presets.set(id,e);return e;
          });
        }
        onChange?.(current);
        result();
      }
    }
    pins();
  }
  function watch(fn){
    onChange=fn;refresh();
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
    addEventListener('pageshow',()=>refresh());
    // Toronto midnight always falls on a minute boundary, including DST years.
    function tick(){refresh(false);setTimeout(tick,60000-Date.now()%60000+25)}
    tick();
  }
  function emote(id){
    if(!id.startsWith('h-'))return null;
    refresh(false);
    return presets.get(id)||null;
  }
  return{watch,refresh,emote,result};
})();
