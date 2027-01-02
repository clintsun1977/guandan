/* ---------- 表情: gifts thrown between seats, emoji beside your own seat and quick phrases read aloud ---------- */
// Taken from stevensun1005/guandanai (web/src/social/emotes.mjs and controller.js, https://github.com/stevensun1005/guandanai).
// Players pick a preset: a gift thrown at another seat (卡布奇诺, 鲜花, 炸弹), an emoji with an effect beside their own seat
// (墨镜, 哭) or a quick phrase that pops up and is read aloud. Only preset ids (plus the receiving seat for gifts) travel over
// the room connection; the host checks the id, the receiver and a per-sender rate limit, then assigns the sender's seat
// or spectator id, so nobody can post free text or speak for someone else. A computer seat that gets a gift from a player answers with
// an emote of its own. Emotes are not game actions: they are not logged, replayed or uploaded, and never change how a bot plays.
// Everything lives inside one closure, so its helper names (later, place, ...) cannot clash with the page's own
const Emotes=(()=>{
  const entry=(id,kind,text,label)=>Object.freeze({id,kind,text,label});
  const EMOTES=Object.freeze([
    entry('g01','gift','☕','卡布奇诺'),
    entry('g02','gift','🌹','鲜花'),
    entry('g03','gift','💣','炸弹'),
    entry('e01','emoji','😎','墨镜'),
    entry('e02','emoji','😭','哭'),
    entry('e03','emoji','🎆','新年烟花'),
    entry('g04','gift','🧧','新年红包'),
    entry('e04','emoji','🥂','举杯庆祝'),
    // Preset small talk; p13 and p14 are this page's seasonal greetings.
    ...[['p01','快点吧，我等的花儿都谢了'],['p02','给阿姨倒一杯卡布奇诺'],['p03','你的牌打得也太好了'],['p04','和你合作真是太愉快了'],
      ['p05','不要走，决战到天亮'],['p06','大家好，很高兴见到各位'],['p07','不好意思，刚才网络卡了'],['p12','再来一局！'],
      ['p13','新年快乐'],['p14','这把一定过 A']]
      .map(([id,text])=>entry(id,'phrase',text,text)),
  ]);
  const byId=new Map(EMOTES.map(e=>[e.id,e]));
  const emoteById=id=>typeof id==='string'?(byId.get(id)||Holidays.emote(id)):null;
  // gifts need another seat as the receiver; every other kind must not name one
  function validTarget(item,from,to){
    if(!item)return false;
    if(item.kind!=='gift')return to===undefined||to===null;
    return Number.isInteger(to)&&to>=0&&to<=3&&to!==from;
  }
  const COOLDOWN_MS=2500;
  function limiter(cooldown){
    const last=new Map();
    return seat=>{const t=Date.now();if(last.has(seat)&&t-last.get(seat)<cooldown)return false;last.set(seat,t);return true};
  }
  // a computer that gets a gift answers: 卡布奇诺 / 鲜花 come back or it puts on sunglasses, a bomb comes back or it cries
  const BOT_REPLIES={g01:['g01','e01'],g02:['g02','e01'],g03:['g03','e02'],g04:['g04','e04']};
  const botReply=id=>{const o=BOT_REPLIES[id];return o?o[Math.floor(Math.random()*o.length)%o.length]:null};

  const SHOW_MS=3500,FLIGHT_MS=750,LAND_MS=2600,BOT_COOLDOWN_MS=6000,MUTE_KEY='guandan-emote-muted-v1';
  const SEAT_NAMES=['你','下家','对家','上家'];
  const hostLimiter=limiter(COOLDOWN_MS),botLimiter=limiter(BOT_COOLDOWN_MS),timers=new Map();
  let muted=false,coolingUntil=0,pendingGift=null;
  const reducedMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const spectator=sid=>(NET.specList||[]).find(s=>s.sid===sid)||[...NET.specs.values()].find(s=>s.sid===sid&&s.ready);
  const unsigned=local=>local>=10&&!!spectator(local)?.quiet;
  const ownSender=()=>SPEC?NET.sid:0;

  function seatName(local){
    if(local>=10)return(SPEC&&local===NET.sid?'你（观战）':spectator(local)?.name)||'观众';
    if(SPEC)return NET.pn?.[local]||NAMES[local]||SEAT_NAMES[local];
    if(local===0)return'你';
    const name=$(`#seat${local} .name`)?.textContent?.trim();
    return name||SEAT_NAMES[local];
  }
  // the name plate a seat's emotes point at, in this page's own numbering (0 = you)
  function plateOf(local){
    if(local<10)return local===0?$('#mebar .meinfo'):$(`#seat${local} .who`);
    // Quiet spectators have no nameplate. Anchor their voluntary reactions below the toolbar.
    return unsigned(local)?$('.bar .acts'):$(`#specBar .stag[data-sid="${local}"]`);
  }
  function centerOf(local){const r=plateOf(local)?.getBoundingClientRect();return r?{x:r.left+r.width/2,y:r.top+r.height/2}:null}
  // beside the plate: below the far seat, inward for the sides, above your own; kept inside the window
  function place(bubble,local){
    const plate=plateOf(local);
    if(!plate)return;
    const r=plate.getBoundingClientRect(),gap=8;
    const [left,top,translate]=unsigned(local)?[innerWidth/2,innerHeight*.33,'-50% -50%']:
      local>=10?[r.left-gap,r.top+r.height/2,'-100% -50%']:local===2?[r.left+r.width/2,r.bottom+gap,'-50% 0']:local===3?[r.right+gap,r.top+r.height/2,'0 -50%']
      :local===1?[r.left-gap,r.top+r.height/2,'-100% -50%']:[r.left+r.width/2,r.top-gap,'-50% -100%'];
    Object.assign(bubble.style,{left:`${left}px`,top:`${top}px`,translate});
    const box=bubble.getBoundingClientRect(),margin=6;
    const shift=box.left<margin?margin-box.left:box.right>innerWidth-margin?innerWidth-margin-box.right:0;
    if(shift)bubble.style.left=`${left+shift}px`;
  }
  function sound(name,arg){try{Sound.play(name,arg)}catch(_){}}
  function announce(text){const live=$('#emoteLive');if(live)live.textContent=text}
  const removeLater=(el,ms)=>setTimeout(()=>el.remove(),ms);
  // a few pieces flying out of (x, y) and fading: bomb fire, flower petals or coffee steam
  function burst(x,y,kind){
    if(reducedMotion())return;
    const pieces={
      g01:{text:['','','','',''],spread:30,rise:-70,ms:1300,cls:'steam'},
      g02:{text:['🌸','🌸','🌹','🌸','💮','🌸','🌸','🌸'],spread:90,rise:70,ms:1500},
      g03:{text:['💥','🔥','✨','🔥','💥','✨','🔥','💥'],spread:110,rise:0,ms:900},
      e01:{text:['✨','⭐','✨','✨'],spread:45,rise:-10,ms:1100},
      e02:{text:['💧','💧','💧','💧','💧','💧'],spread:28,rise:60,ms:1200},
      g04:{text:['🧧','✨','✦','✨','🧧','✦'],spread:65,rise:45,ms:1300},
    }[kind];
    if(!pieces)return;
    pieces.text.forEach((text,i)=>{
      const piece=document.createElement('div');
      piece.className=`emote-particle ${pieces.cls||''}`;
      piece.textContent=text;piece.style.left=`${x}px`;piece.style.top=`${y}px`;
      document.body.append(piece);
      const angle=(i/pieces.text.length)*Math.PI*2+Math.random()*.6;
      const dx=Math.cos(angle)*pieces.spread*(.6+Math.random()*.4);
      const dy=Math.sin(angle)*pieces.spread*.5+pieces.rise*(.6+Math.random()*.6);
      piece.animate([
        {transform:'translate(-50%, -50%) scale(0.4)',opacity:0},
        {transform:'translate(-50%, -50%) scale(1)',opacity:1,offset:.15},
        {transform:`translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.8) rotate(${dx}deg)`,opacity:0},
      ],{duration:pieces.ms,delay:i*40,easing:'cubic-bezier(.2,.7,.3,1)',fill:'both'});
      removeLater(piece,pieces.ms+i*40+60);
    });
  }
  function shake(local){
    const seat=local===0?$('#mebar'):$(`#seat${local}`);
    if(!seat||reducedMotion())return;
    seat.classList.remove('emote-shake');void seat.offsetWidth;seat.classList.add('emote-shake');
    setTimeout(()=>seat.classList.remove('emote-shake'),600);
  }
  // One illustration shared by the picker, the gift and all the falling envelopes.
  const packetArt='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 68 94">
    <defs>
      <linearGradient id="paper" x2=".45" y2="1">
        <stop stop-color="#ff7345"/><stop offset=".45" stop-color="#f63829"/><stop offset="1" stop-color="#bc0925"/>
      </linearGradient>
      <linearGradient id="gold" x2=".3" y2="1">
        <stop stop-color="#fff7ae"/><stop offset=".6" stop-color="#ffc546"/><stop offset="1" stop-color="#ff9d26"/>
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="64" height="90" rx="8" fill="url(#paper)" stroke="#ffb541" stroke-width="2.4"/>
    <path d="M4 14Q34 48 64 14V24Q34 59 4 24Z" fill="#b50823"/>
    <path d="M3 19V10Q3 3 10 3H58Q65 3 65 10V19Q34 48 3 19Z" fill="#ff5541" stroke="url(#gold)" stroke-width="2.4"/>
    <path d="M10 8H54" stroke="#ffae7b" stroke-width="2" stroke-linecap="round"/>
    <circle cx="34" cy="33" r="10" fill="url(#gold)" stroke="#bd4611" stroke-width="1.4"/>
    <path d="M31 30H37V36H31Z" fill="#d55018"/>
    <text x="34" y="73" text-anchor="middle" font-family="serif" font-weight="bold" font-size="30" fill="#ffe78c">福</text>
    <path d="M8 70V80H15V86H53V80H60V70" fill="none" stroke="url(#gold)" stroke-width="2"/>
  </svg>`);
  const packetImage=`<img class="packet-art" src="${packetArt}" alt="">`;
  function giftArt(el,e){
    if(e.id==='g04')el.innerHTML=packetImage;
    else el.textContent=e.text;
  }
  // the gift lands on the receiver's plate with its own effect and sound
  function land(from,to,e,anonymous){
    if(muted&&from!==ownSender())return;
    const at=centerOf(to);
    if(!at)return;
    document.querySelector(`.emote-gift[data-to="${to}"]`)?.remove();
    const gift=document.createElement('div');
    gift.className=`emote-gift ${e.id}`;gift.dataset.from=String(from);gift.dataset.to=String(to);
    giftArt(gift,e);gift.title=anonymous?`${seatName(to)}收到${e.label}`:`${seatName(from)} → ${seatName(to)}：${e.label}`;
    gift.style.left=`${at.x}px`;gift.style.top=`${at.y}px`;
    document.body.append(gift);
    removeLater(gift,LAND_MS);
    if(e.id==='g03'){
      const blast=document.createElement('div');
      blast.className='emote-blast';blast.style.left=`${at.x}px`;blast.style.top=`${at.y}px`;
      document.body.append(blast);removeLater(blast,700);
      shake(to);sound('bomb',true);
    }else sound(e.id==='g02'?'ding':'pop');
    burst(at.x,at.y,e.id);
  }
  // throw a gift from one seat to another (both in this page's numbering)
  function throwGift(from,to,e){
    // Resolve once before flight so leaving the room cannot change the gift's attribution.
    const anonymous=unsigned(from),start=anonymous?{x:innerWidth/2,y:0}:centerOf(from),end=centerOf(to);
    if(!start||!end)return false;
    announce(anonymous?`${seatName(to)}收到${e.label}`:`${seatName(from)}送给${seatName(to)}：${e.label}`);
    if(e.id==='g04'&&!reducedMotion())celebrateEmote(from,e.id);
    if(reducedMotion()||typeof document.body.animate!=='function'){land(from,to,e,anonymous);return true}
    const flight=document.createElement('div');
    flight.className=`emote-flight ${e.id}`;giftArt(flight,e);
    flight.style.left=`${start.x}px`;flight.style.top=`${start.y}px`;
    document.body.append(flight);
    const dx=end.x-start.x,dy=end.y-start.y,lift=Math.min(140,40+Math.hypot(dx,dy)*.25);
    const spin=e.id==='g03'?540:e.id==='g02'?200:0;
    flight.animate([
      {transform:'translate(-50%, -50%) scale(0.6) rotate(0deg)'},
      {transform:`translate(calc(-50% + ${dx/2}px), calc(-50% + ${dy/2-lift}px)) scale(1.25) rotate(${spin/2}deg)`},
      {transform:`translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1) rotate(${spin}deg)`},
    ],{duration:FLIGHT_MS,easing:'ease-in-out',fill:'forwards'});
    sound('whoosh');
    setTimeout(()=>{flight.remove();land(from,to,e,anonymous)},FLIGHT_MS);
    return true;
  }
  // Each preset uses one full-screen layer, even when several people send it together.
  const shows=new Map();
  const effects={e03:[salute,3300],e04:[clink,2150],g04:[packetRain,3500]};
  function celebrateEmote(local,id,seasonal){
    // Keep one seasonal canvas even when many people send different holiday presets at once.
    const key=seasonal?'holiday':id,previous=shows.get(key);
    if(previous&&previous.id===id&&performance.now()-previous.start<1100)return;
    previous?.stop();
    const layer=document.createElement('div'),start=performance.now();
    layer.className='emote-show '+id;layer.setAttribute('aria-hidden','true');
    document.body.append(layer);
    const duration=seasonal?3400:effects[id][1];
    const cleanup=seasonal?HolidayFX.play(seasonal.theme,seasonal.variant,layer):effects[id][0](layer);
    const timer=setTimeout(stop,reducedMotion()?1150:duration);
    function stop(){
      clearTimeout(timer);cleanup?.();layer.remove();shows.delete(key);
    }
    shows.set(key,{id,local,start,stop});
  }
  // Three staggered waves cover the width of the table without leaving a lane empty.
  function packetRain(layer){
    const lanes=Math.min(20,Math.max(6,Math.round(innerWidth/88)));
    const art=document.createElement('span');
    art.className='red-packet';art.innerHTML=packetImage;
    for(let i=0;i<lanes*3;i++){
      const item=art.cloneNode(true),lane=i%lanes,wave=Math.floor(i/lanes);
      const size=.62+Math.random()*.42,dir=Math.random()<.5?-1:1;
      item.style.left=((lane+.2+Math.random()*.6)/lanes*100)+'%';
      item.style.width='calc(var(--packet-width) * '+size+')';
      item.style.setProperty('--drift',dir*(.6+Math.random())+'em');
      item.style.setProperty('--tilt',dir*(12+Math.random()*24)+'deg');
      item.style.animationDelay=(wave*505+Math.random()*430)+'ms';
      item.style.animationDuration=(2350-size*650+Math.random()*120)+'ms';
      layer.append(item);
    }
  }
  // Positions are functions of elapsed time, not of the number of frames. A spark slows
  // under drag while falling, with a short trail sampled along that same trajectory.
  function salute(layer){
    const cv=document.createElement('canvas'),ctx=cv.getContext('2d');
    if(!ctx)return;
    layer.append(cv);
    const gold='#ffbf45',rose='#ff526e',sky='#56dfff',lilac='#cd80ff',jade='#44ffbd';
    const plan=[
      // launch, flight, x, y, radius, outer shell, core
      [0,580,.26,.33,.24,rose,gold],[180,570,.76,.28,.23,sky,lilac],
      [460,620,.49,.22,.27,gold,rose],[860,520,.13,.54,.18,jade,gold],
      [1030,530,.87,.49,.19,rose,gold],[1350,550,.38,.44,.20,lilac,sky],
      [1470,570,.64,.39,.24,gold,rose]
    ];
    const rockets=plan.map(([at,flight,x,y,r,outer,inner])=>{
      const sparks=Array.from({length:108},(_,i)=>{
        const a=(i/108+Math.random()*.007)*Math.PI*2;
        const v=i%3===0 ? .25+Math.random()*.45 : .76+Math.random()*.29;
        return{vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:760+Math.random()*460,
          color:i%3===0?inner:i%7===0?'#fff8b9':outer};
      });
      return{at,flight,x,y,r,outer,sparks};
    });
    let raf,w,h;
    function size(){
      w=innerWidth;h=innerHeight;
      const scale=Math.min(devicePixelRatio,2,Math.sqrt(1800000/(w*h)));
      cv.width=Math.round(w*scale);cv.height=Math.round(h*scale);
      ctx.scale(scale,scale);ctx.lineCap='round';ctx.globalCompositeOperation='lighter';
    }
    function glow(x,y,r,color){
      const g=ctx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,'#fffbd7');g.addColorStop(.2,color+'90');g.addColorStop(1,color+'00');
      ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
    }
    function ray(x,y,tx,ty,color,width,alpha){
      ctx.strokeStyle=color;ctx.globalAlpha=alpha;ctx.lineWidth=width;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(tx,ty);ctx.stroke();
    }
    const start=performance.now(),still=reducedMotion();
    function frame(now){
      if(w!==innerWidth||h!==innerHeight)size();
      ctx.clearRect(0,0,w,h);
      const age=now-start,unit=Math.min(1.1,Math.max(.65,Math.min(w,h)/720));
      for(const shell of rockets){
        const t=age-shell.at-shell.flight;
        if(t < -shell.flight||t>1220)continue;
        const x=shell.x*w,y=shell.y*h,R=shell.r*Math.min(w*1.45,h);
        if(t<0){
          const u=-t/shell.flight,dx=(w/2-x)*.35,dy=h+10-y;
          const X=x+dx*u,Y=y+dy*u*(.45+.55*u);
          const tail=ctx.createLinearGradient(X,Y,X+dx*.21,Y+dy*.21);
          tail.addColorStop(0,'#fffbe4');tail.addColorStop(.25,gold);tail.addColorStop(1,gold+'00');
          ray(X,Y,X+dx*.21,Y+dy*.21,tail,2.5*unit,1);glow(X,Y,23*unit,gold);
          for(let i=0;i<22;i++){
            const f=i/100;
            const j=X+f*dx+Math.sin(51*i+age*.011)*f*58;
            ray(j,Y+f*dy,j,Y+f*dy+2,gold,2*unit,1-f*4.5);
          }
          continue;
        }
        if(!shell.lit){shell.lit=true;if(!still&&t<160)sound('pop')}
        const s=t/1000,reach=1-Math.exp(-3.5*s),drop=.37*s*s;
        const prev=Math.max(0,s-.24),back=1-Math.exp(-3.5*prev);
        const tail=Math.max(0,s-.42),fade=1-Math.exp(-3.5*tail);
        ctx.globalAlpha=Math.max(0,1-t/460);glow(x,y,R*.65,shell.outer);
        for(const [i,p] of shell.sparks.entries()){
          if(t>p.life)continue;
          const X=x+R*p.vx*reach,Y=y+R*(p.vy*reach+drop);
          const tx=x+R*p.vx*back,ty=y+R*(p.vy*back+.37*prev*prev);
          const a=Math.min(1,(p.life-t)/510),blink=.76+.24*Math.cos(i*7+s*37);
          // A long, faint cinder trail curves behind the bright head as it falls.
          ray(x+R*p.vx*fade,y+R*(p.vy*fade+.37*tail*tail),tx,ty,p.color,1.3*unit,.3*a);
          ray(tx,ty,X,Y,p.color,4*unit,.23*a);
          ray((X+tx)/2,(Y+ty)/2,X,Y,p.color,1.6*unit,.95*a);
          ray(X,Y,X+.1,Y,'#fff9e3',2.7*unit,a*blink);
          if(i%3===0){ctx.globalAlpha=a*blink;glow(X,Y,13*unit,p.color)}
          if(i%11===0&&blink>.88){
            const r=7*unit*blink;
            ray(X-r,Y,X+r,Y,'#fff5bd',unit,a*.85);
            ray(X,Y-r,X,Y+r,'#fff5bd',unit,a*.85);
          }
        }
      }
      if(!still&&age<3280)raf=requestAnimationFrame(frame);
    }
    if(still){frame(start+1240);return}
    sound('whoosh');
    raf=requestAnimationFrame(frame);
    return()=>cancelAnimationFrame(raf);
  }
  // Mirror a single illustrated champagne flute about the collision point. The liquid
  // surface slopes in the glass so it is level when the rims touch.
  const toastArt=`<svg viewBox="-176 -170 352 340" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="cheers-glass">
        <stop stop-color="#b0faff" stop-opacity=".88"/><stop offset=".12" stop-color="#5596be" stop-opacity=".7"/>
        <stop offset=".27" stop-color="#ffffff" stop-opacity=".65"/><stop offset=".6" stop-color="#b8eeff" stop-opacity=".23"/>
        <stop offset=".87" stop-color="#6fb4da" stop-opacity=".8"/><stop offset="1" stop-color="#faffff"/>
      </linearGradient>
      <linearGradient id="cheers-drink" x2=".26" y2="1">
        <stop stop-color="#fffbc3"/><stop offset=".35" stop-color="#ffdf3d"/>
        <stop offset=".68" stop-color="#ffa01a"/><stop offset="1" stop-color="#ec4a0e"/>
      </linearGradient>
      <linearGradient id="cheers-gold">
        <stop stop-color="#f98222"/><stop offset=".25" stop-color="#fff5b2"/>
        <stop offset=".72" stop-color="#ffb020"/><stop offset="1" stop-color="#fff7ae"/>
      </linearGradient>
      <path id="cheers-star" d="M0 -13Q2 -2 10 0Q2 2 0 13Q-2 2 -10 0Q-2 -2 0 -13Z"/>
      <g id="cheers-flute" stroke-linejoin="round" stroke-linecap="round">
        <path d="M-31 183Q0 175 31 183V187Q0 202 -31 187Z" fill="#86adc7" stroke="white" stroke-width="2"/>
        <ellipse cy="183" rx="31" ry="6.5" fill="url(#cheers-glass)" stroke="#fff" stroke-width="2"/>
        <path d="M-16 113Q-5 122 -5 137V165Q-5 177 -20 182Q0 189 20 182Q5 177 5 165V137Q5 122 16 113Z"
          fill="url(#cheers-glass)" stroke="#ebffff" stroke-width="1.8"/>
        <path d="M-34 0Q-41 74 -29 99Q-19 120 0 121Q19 120 29 99Q41 74 34 0Z"
          stroke="#f2ffff" stroke-width="3" fill="url(#cheers-glass)"/>
        <path d="M-31 45Q-33 94 -16 105Q3 121 19 102Q35 84 31 21Z" fill="url(#cheers-drink)"/>
        <ellipse cy="33" rx="33" ry="5" transform="rotate(-21 0 33)" fill="#fff298" stroke="#fffacb" stroke-width="2"/>
        <g fill="#fffad0" class="cheers-bubbles">
          <circle cx="-8" cy="48" r="3"/><circle cx="-3" cy="61" r="1.6"/><circle cx="13" cy="42" r="2"/>
          <circle cx="16" cy="55" r="3"/><circle cx="5" cy="74" r="3.5"/><circle cx="-10" cy="90" r="2"/>
          <circle cx="-15" cy="65" r="2.2"/><circle cx="13" cy="84" r="1.5"/><circle cx="-1" cy="100" r="1.8"/>
        </g>
        <path d="M-22 17Q-27 75 -16 94M23 18L25 35" fill="none" stroke="#fff" stroke-width="6" opacity=".78"/>
        <path d="M26 72Q24 89 14 98" fill="none" stroke="#ffe776" stroke-width="3"/>
        <ellipse rx="34" ry="7.7" fill="#d9fbff" fill-opacity=".42" stroke="url(#cheers-gold)" stroke-width="4"/>
        <path d="M-32 1Q-17 13 16 6" fill="none" stroke="#fff" stroke-width="2"/>
        <use href="#cheers-star" x="-31" y="37" fill="#fff"/>
      </g>
    </defs>
    <g transform="translate(0 -71)">
      ${[1,-1].map(side=>`<g transform="scale(${side} 1)">
        <g class="cheers-cup"><use href="#cheers-flute" x="-34"/></g>
        <g class="cheers-rays" fill="#ffde54">
          <path d="M7 -24L14 -66L25 -60Z M31 -25L61 -57L68 -47Z M47 -14L86 -29L88 -19Z"/>
          <use href="#cheers-star" x="94" y="-36" fill="#fff9b0"/>
          <use href="#cheers-star" x="116" y="42"/>
          <use href="#cheers-star" transform="translate(142 85) scale(.7)" fill="#fff"/>
          <circle cx="79" cy="-67" r="4"/><circle cx="113" cy="-11" r="3"/>
        </g>
      </g>`).join('')}
      <use class="cheers-flash" href="#cheers-star" fill="#fffceb"/>
    </g>
  </svg>`;
  function clink(layer){
    layer.innerHTML=toastArt;
    const bell=setTimeout(()=>sound('ding'),reducedMotion()?0:670);
    return()=>clearTimeout(bell);
  }
  // Compact versions for the picker and the badge by the player who sent the effect.
  function specialIcon(id){
    if(id==='g04')return packetImage;
    if(id==='e04')return `<svg viewBox="0 0 40 36">
      ${[1,-1].map(s=>`<g transform="translate(20 8) scale(${s} 1) rotate(23)" stroke="#fff" stroke-width="1.6" stroke-linecap="round">
        <path d="M-10 0H0Q1 16 -5 16Q-11 16 -10 0Z" fill="#b0e1f2"/>
        <path d="M-9 7L-1 4Q0 14 -5 15Q-9 15 -9 7" fill="#ffbd27" stroke="none"/>
        <path d="M-5 16V24M-9 24H-1M-7 4V10"/>
        <path d="M2 -4L3 -7M6 -2L9 -4" stroke="#ffe576"/>
      </g>`).join('')}</svg>`;
    if(id==='e03')return `<svg viewBox="0 0 40 36" stroke-linecap="round">
      ${[[14,14,'#ff8eb2'],[29,21,'#ffc450']].map(([x,y,c],k)=>`<g transform="translate(${x} ${y}) scale(${k ? .8 : 1})">
        ${Array.from({length:12},(_,i)=>`<path transform="rotate(${i*30})" d="M0 5V10M0 13V13.25" stroke-width="2" stroke="${i%2?c:'#fff2a6'}"/>`).join('')}
        <circle r="2" fill="white"/></g>`).join('')}
      <path d="M14 19Q12 24 18 34M29 24Q29 29 23 34" stroke="#ffd880" stroke-width="1.8" fill="none"/>
    </svg>`;
    return '';
  }
  // a bubble beside the sender's plate: the emoji with its effect, or the phrase (read aloud)
  function popBubble(local,e){
    if(!plateOf(local))return false;
    document.querySelector(`.emote-bubble[data-seat="${local}"]`)?.remove();
    const icon=specialIcon(e.id),anonymous=unsigned(local);
    if(anonymous&&(e.theme||(icon&&!reducedMotion()))){
      announce(e.label);
      celebrateEmote(local,e.id,e.theme&&e);
      return true;
    }
    const bubble=document.createElement('div');
    bubble.className=`emote-bubble kind-${e.kind} ${e.id}`;bubble.dataset.seat=String(local);
    if(e.theme){
      bubble.classList.add('holiday-reaction');
      bubble.style.setProperty('--fest-color',e.theme.accent);
      HolidayFX.play(e.theme,e.variant,bubble,'preview');
    }else if(icon&&!reducedMotion())bubble.innerHTML=icon;
    else bubble.textContent=e.text;
    bubble.title=e.label;
    document.body.append(bubble);
    place(bubble,local);
    clearTimeout(timers.get(local));
    timers.set(local,setTimeout(()=>bubble.remove(),SHOW_MS));
    announce(anonymous?e.label:`${seatName(local)}：${e.label}`);
    if(e.kind==='phrase')Sound.say(e.id,local!==ownSender());
    else if(e.theme)celebrateEmote(local,e.id,e);
    else if(icon)celebrateEmote(local,e.id);
    else{const r=bubble.getBoundingClientRect();burst(r.left+r.width/2,r.top+r.height/2,e.id);sound(e.id==='e02'?'sob':'whoosh')}
    return true;
  }
  // show an emote from a seat in this page's own numbering (0 = you); gifts name the receiver in the same numbering
  function showEmote(local,id,to){
    const e=emoteById(id);
    if(!e||!Number.isInteger(local)||local<0||(local>3&&(local<10||!spectator(local)))||!validTarget(e,local,to))return false;
    if(muted&&local!==ownSender())return false;
    return e.kind==='gift'?throwGift(local,to,e):popBubble(local,e);
  }
  // Players and ready spectators see the same host-authorized emotes.
  function relay(msg){broadcast(msg)}
  // on the host (or alone): show an emote from an absolute seat, tell the friends, let a computer answer a gift
  function publish(seat,id,to){
    const gift=Number.isInteger(to);
    showEmote(toLocal(seat),id,gift?toLocal(to):undefined);
    relay(gift?{t:'emote',seat,id,to}:{t:'emote',seat,id});
    if(gift)answerGift(seat,id,to);
  }
  // a computer seat answers a person's gift after a short pause, at most once in six seconds, so two bots never ping-pong
  function answerGift(from,id,to){
    if(NET.mode==='guest')return;
    if(isHumanSeat(toLocal(to))||!isHumanSeat(toLocal(from)))return;
    if(!botLimiter(to))return;
    const reply=botReply(id);
    if(!reply)return;
    setTimeout(()=>{
      if(!G||isHumanSeat(toLocal(to)))return;
      publish(to,reply,emoteById(reply).kind==='gift'?from:undefined);
    },1000+Math.random()*1000);
  }
  // the host got an emote from a friend's seat (absolute numbering)
  function hostEmote(seat,id,to){
    const e=emoteById(id);
    if(!e||!Number.isInteger(seat)||seat<0||seat>3||!validTarget(e,seat,to)||!hostLimiter(seat))return false;
    publish(seat,id,e.kind==='gift'?to:undefined);
    return true;
  }
  // a friend's page got the host's relay (absolute numbering); its own emote already showed when it was sent
  function guestEmote(seat,id,to){
    const e=emoteById(id);
    if(!e||!Number.isInteger(seat)||seat<0||seat>3||!validTarget(e,seat,to)||(!SPEC&&seat===toAbs(0)))return false;
    return showEmote(toLocal(seat),id,e.kind==='gift'?toLocal(to):undefined);
  }
  // Spectators have their own host-assigned ids (10+), never a player's seat.
  function hostSpecEmote(sid,id,to){
    const e=emoteById(id);
    if(!Number.isInteger(sid)||sid<10||!spectator(sid)||!e||!validTarget(e,sid,to)||!hostLimiter('spec:'+sid))return false;
    showEmote(sid,id,e.kind==='gift'?toLocal(to):undefined);
    relay(e.kind==='gift'?{t:'emote',sid,id,to}:{t:'emote',sid,id});
    return true;
  }
  function guestSpecEmote(sid,id,to){
    const e=emoteById(id);
    if(!Number.isInteger(sid)||sid<10||!spectator(sid)||!e||!validTarget(e,sid,to)||(SPEC&&sid===NET.sid))return false;
    return showEmote(sid,id,e.kind==='gift'?toLocal(to):undefined);
  }
  // send one of the presets from this page's own seat; a gift names its receiver in this page's numbering
  function sendEmote(id,toSeat){
    const e=emoteById(id);
    const from=ownSender();
    if(!e||!G||!validTarget(e,from,toSeat)||(SPEC&&(!NET.hostConn?.open||!spectator(from))))return false;
    const now=Date.now();
    if(now<coolingUntil)return false;
    coolingUntil=now+COOLDOWN_MS;
    const to=e.kind==='gift'?toAbs(toSeat):undefined;
    if(NET.mode==='guest'){
      showEmote(from,id,toSeat);
      if(NET.hostConn&&NET.hostConn.open)NET.hostConn.send(e.kind==='gift'?{t:'emote',id,to}:{t:'emote',id});
    }else{hostLimiter(toAbs(0));publish(toAbs(0),id,to)}
    paintCooldown();
    return true;
  }
  // the button stays disabled during the cooldown, with a ring that sweeps round until it is ready
  function paintCooldown(){
    const button=$('#emoteBtn'),wait=coolingUntil-Date.now();
    button.disabled=wait>0;
    if(wait>0&&!button.classList.contains('cooling')){button.style.setProperty('--cool-ms',`${wait}ms`);button.classList.add('cooling')}
    else if(wait<=0)button.classList.remove('cooling');
    if(wait>0)setTimeout(paintCooldown,wait+20);
  }
  function showTargets(e){
    const box=$('#emoteTargets');
    pendingGift=e;
    box.replaceChildren();
    const title=document.createElement('div');
    title.className='emote-targets-title';title.textContent=`把${e.label}送给`;
    box.append(title);
    for(const local of SPEC?[0,3,2,1]:[3,2,1]){
      const b=document.createElement('button');
      b.type='button';b.className='emote-target';b.dataset.to=String(local);
      const name=seatName(local);
      b.textContent=SPEC||name===SEAT_NAMES[local]?name:`${SEAT_NAMES[local]} · ${name}`;
      b.onclick=()=>{if(sendEmote(pendingGift.id,local))setPanel(false)};
      box.append(b);
    }
    box.hidden=false;
    for(const c of document.querySelectorAll('#emoteGrid .emote-choice'))c.setAttribute('aria-pressed',String(c.dataset.id===e.id));
    box.querySelector('.emote-target')?.focus();
  }
  function hideTargets(){
    pendingGift=null;
    $('#emoteTargets').hidden=true;
    for(const c of document.querySelectorAll('#emoteGrid .emote-choice'))c.removeAttribute('aria-pressed');
  }
  // the panel opens just above the button, kept inside the window
  function placePanel(){
    const panel=$('#emotePanel'),button=$('#emoteBtn');
    if(panel.hidden)return;
    const r=button.getBoundingClientRect(),margin=10,width=panel.offsetWidth,center=r.left+r.width/2;
    const left=Math.max(margin,Math.min(innerWidth-margin-width,center-width/2));
    panel.style.left=`${left}px`;
    panel.style.bottom=`${Math.max(margin,innerHeight-r.top+10)}px`;
    panel.style.setProperty('--arrow-x',`${Math.max(18,Math.min(width-18,center-left))}px`);
  }
  function setTab(name){
    if(name==='holidays')drawPreviews();
    if(name==='phrases')for(const e of EMOTES)if(e.kind==='phrase')Sound.preload(e.id);
    for(const tab of document.querySelectorAll('#emoteTabs [role=tab]')){
      const on=tab.dataset.tab===name;
      tab.setAttribute('aria-selected',String(on));tab.tabIndex=on?0:-1;
      $(`#${tab.getAttribute('aria-controls')}`).hidden=!on;
    }
    hideTargets();
  }
  function setPanel(open){
    const panel=$('#emotePanel');
    hideTargets();
    panel.hidden=!open;
    $('#emoteBtn').setAttribute('aria-expanded',String(open));
    if(!open)return;
    Holidays.refresh();
    placePanel();
    panel.querySelector('.emote-page:not([hidden]) button')?.focus();
  }
  // Small stills are rendered once, only when the holiday tab is actually visited.
  let previews=[];
  function drawPreviews(){
    for(const [e,el] of previews)HolidayFX.play(e.theme,e.variant,el,'preview');
    previews=[];
  }
  function holidayPanel(active){
    const tab=$('#emoteTabs [data-tab=holidays]'),page=$('#emoteHolidays');
    tab.hidden=!active.length;
    $('#emoteBtn').classList.toggle('has-holidays',!tab.hidden);
    if(tab.hidden&&!page.hidden)setTab('emotes');
    previews=[];page.replaceChildren();
    const show=shows.get('holiday');
    if(show&&!active.some(h=>h.effects.some(e=>e.id===show.id)))show.stop();
    for(const h of active){
      const row=document.createElement('section');
      row.dataset.scene=h.scene;
      row.style.setProperty('--fest-color',h.accent);
      row.style.setProperty('--fest-ink',h.gold);
      const end=new Date(h.end+'T00:00:00Z');
      const until=(end.getUTCMonth()+1)+' 月 '+end.getUTCDate()+' 日';
      row.innerHTML='<header><b>'+h.name+'</b><small>'+(h.end===HolidayDates.todayKey()?'今日截止':until+' 截止')+'</small></header>';
      for(const e of h.effects){
        const b=document.createElement('button');
        b.type='button';b.className='emote-choice holiday-choice';b.dataset.id=e.id;
        b.setAttribute('aria-label',e.label);b.title=e.theme.phrase;
        const preview=document.createElement('span');preview.className='holiday-preview';
        previews.push([e,preview]);
        b.append(preview,e.theme.labels[e.variant]);
        b.onclick=()=>{if(sendEmote(e.id))setPanel(false)};
        row.append(b);
      }
      page.append(row);
    }
    if(active.length){
      const footer=document.createElement('small');
      footer.textContent='按多伦多日期开放，截止当天仍可使用';page.append(footer);
      if(!page.hidden)drawPreviews();
    }
  }
  function buildPanel(){
    const grid=$('#emoteGrid'),phrases=$('#emotePhrases');
    for(const e of EMOTES){
      const b=document.createElement('button');
      b.type='button';b.className=`emote-choice kind-${e.kind}`;b.dataset.id=e.id;
      b.title=e.kind==='gift'?`送${e.label}`:e.label;
      b.setAttribute('aria-label',e.kind==='phrase'?e.text:b.title);
      if(e.kind==='phrase')b.textContent=e.text;
      else{
        const icon=document.createElement('span');icon.className='emote-icon';
        const art=specialIcon(e.id);
        if(art)icon.innerHTML=art;else icon.textContent=e.text;
        const label=document.createElement('span');label.className='emote-label';label.textContent=e.label;
        b.append(icon,label);
      }
      b.onclick=()=>{if(e.kind==='gift')showTargets(e);else if(sendEmote(e.id))setPanel(false)};
      (e.kind==='phrase'?phrases:grid).append(b);
    }
    const mute=$('#emoteMute');
    mute.checked=muted;
    mute.onchange=()=>{
      muted=mute.checked;
      try{localStorage.setItem(MUTE_KEY,String(muted))}catch(_){}
      if(muted){
        for(const show of shows.values())if(show.local!==ownSender())show.stop();
        for(const n of document.querySelectorAll('.emote-bubble, .emote-gift'))if(Number(n.dataset.seat??n.dataset.from)!==ownSender())n.remove();
        Sound.stopSpeech(true);
      }
    };
  }
  // Spectators can socialize while their game controls remain unavailable.
  function sync(){
    Holidays.refresh(false);
    const on=!!G&&G.phase!=='start'&&(!TEST||SPEC)&&$('#lobby').hidden;
    $('#emoteBtn').hidden=!on;
    if(!on)Sound.stopSpeech();
    if(!on&&!$('#emotePanel').hidden)setPanel(false);
  }
  try{muted=localStorage.getItem(MUTE_KEY)==='true'}catch(_){}
  buildPanel();
  Holidays.watch(holidayPanel);
  for(const tab of document.querySelectorAll('#emoteTabs [role=tab]'))tab.onclick=()=>setTab(tab.dataset.tab);
  $('#emoteTabs').addEventListener('keydown',ev=>{
    if(ev.key!=='ArrowLeft'&&ev.key!=='ArrowRight')return;
    const tabs=[...document.querySelectorAll('#emoteTabs [role=tab]:not([hidden])')];
    const step=ev.key==='ArrowRight'?1:-1;
    const next=tabs[(tabs.indexOf(document.activeElement)+step+tabs.length)%tabs.length];
    ev.preventDefault();
    setTab(next.dataset.tab);next.focus();
  });
  setTab('emotes');
  addEventListener('resize',placePanel);
  $('#emoteBtn').onclick=ev=>{ev.stopPropagation();Sound.unlock();setPanel($('#emotePanel').hidden)};
  $('#emotePanel').onclick=ev=>ev.stopPropagation();
  document.addEventListener('click',()=>{if(!$('#emotePanel').hidden)setPanel(false)});
  document.addEventListener('keydown',ev=>{
    if(ev.key!=='Escape'||$('#emotePanel').hidden)return;
    if(pendingGift){const id=pendingGift.id;hideTargets();$(`#emoteGrid .emote-choice[data-id="${id}"]`)?.focus();return}
    setPanel(false);$('#emoteBtn').focus();
  });
  return{sendEmote,hostEmote,guestEmote,hostSpecEmote,guestSpecEmote,showEmote,sync,EMOTES};
})();
