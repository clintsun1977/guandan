/* Short, silent table effects. One canvas per show, drawn in elapsed time, never tied to the game clock. */
const HolidayFX=(()=>{
  const {PI,cos,sin}=Math,tau=PI*2;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>1-(1-clamp(x))**3;
  const paths=new Map();
  // Reuse just the fixed illustrations. Particle positions and text never enter this cache.
  function play(item,variant,owner,mode='emote'){
    const preview=mode==='preview',ambient=mode==='ambient',badge=mode==='badge',compact=preview||badge;
    const {scene,accent,gold,icon,phrase}=item,quiet=scene==='quiet';
    const root=document.createElement('div'),canvas=document.createElement('canvas'),c=canvas.getContext('2d');
    root.className='holiday-fx';root.dataset.scene=scene;root.setAttribute('aria-hidden','true');
    root.style.setProperty('--holiday-gold',gold);
    root.append(canvas);
    if(phrase&&mode==='emote'){
      const text=document.createElement('strong');
      text.textContent=phrase;root.append(text);
    }
    owner.append(root);
    if(!c){root.remove();return()=>{}}
    const still=preview||matchMedia('(prefers-reduced-motion: reduce)').matches;
    const light=navigator.hardwareConcurrency<=4;
    // Keep previews consistent and independent of the deck shuffle.
    let seed=preview?2027:Math.floor(performance.now()*1000);
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const dots=Array.from({length:light?34:56},()=>({u:random(),v:random(),a:random()*tau}));
    let w,h,X,Y,R,t,frameId,floor,last=-100,clearZones;
    function size(){
      w=compact?296:Math.max(1,innerWidth);h=compact?164:Math.max(1,innerHeight);
      const dpr=compact?1:Math.min(devicePixelRatio,2,Math.sqrt((light?850000:1600000)/(w*h)));
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
      c.scale(dpr,dpr);c.lineCap=c.lineJoin='round';
      X=w/2;
      if(compact){Y=h/2;R=53;return}
      if(ambient){
        // Cache once per viewport size. Keep the falling decorations off names and controls.
        clearZones=Array.from(document.querySelectorAll('.seat .who,#mebar .meinfo,#deckBtn,.bar .acts'),
          el=>el.getBoundingClientRect()).filter(r=>r.width&&r.height);
        return;
      }
      // Leave room for the player's name, the two decorations and the hand below them.
      const plate=document.querySelector('#mebar .meinfo').getBoundingClientRect();
      floor=plate.top>h*.34?Math.min(plate.top-26,h*.78):h*.74;
      const room=Math.max(100,floor-Math.min(118,h*.16)-46);
      R=Math.min(137,w*.25,h*.18,room/2.36);
      Y=Math.min(h*.405,floor-R*1.13-44);
      root.style.setProperty('--holiday-y',Y+'px');
      root.style.setProperty('--holiday-r',R+'px');
    }
    function coverage(x,y){
      if(compact)return 1;
      if(ambient){
        let alpha=(.12+.73*clamp((Math.abs(x-X)/w-.17)*5))*clamp(y/110)*clamp((h-y)/132);
        for(const r of clearZones){
          const distance=Math.max(r.left-x,x-r.right,r.top-y,y-r.bottom);
          alpha*=clamp((distance-8)/33);
        }
        return alpha;
      }
      const edges=clamp(Math.hypot(x-X,y-Y)/R-.5);
      return (.18+.82*edges)*(1-.8*clamp((y-floor+28)/75));
    }
    function draw(x,y,s,a,fn){
      c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);fn();c.restore();
    }
    function paint(p,fill,stroke,width){
      if(fill){c.fillStyle=fill;c.fill(p)}
      if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
    }
    function path(d,...style){
      if(!paths.has(d))paths.set(d,new Path2D(d));
      paint(paths.get(d),...style);
    }
    function oval(x,y,rx,ry,...style){
      const p=new Path2D();p.ellipse(x,y,rx,ry,0,0,tau);paint(p,...style);
    }
    function wash(x,y,r,color){
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
      oval(x,y,r,r,g);
    }
    function gradient(y1,y2,...colors){
      const g=c.createLinearGradient(0,y1,0,y2);
      colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
    }
    function star(x,y,s,color){
      draw(x,y,s,0,()=>path('M0 -1 Q.06 -.08 .78 0 Q.06 .08 0 1 Q-.06 .08 -.78 0 Q-.06 -.08 0 -1',color));
    }
    // A holiday's own motif, including compound emoji, fits in one space.
    function emblem(x,y,s){
      if(!icon||s<1)return;
      c.font=Math.round(s)+'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
      c.textAlign='center';c.textBaseline='middle';c.fillStyle='white';
      c.save();c.shadowBlur=8;c.shadowColor='#101e3a66';c.shadowOffsetY=4;
      c.fillText(icon,x,y+s*.04,s*1.55);c.restore();
    }
    function orbit(n,r){
      for(let i=0;i<n;i++){
        const a=i*tau/n+t*.54,d=r*(1+.15*cos(i*7+t*2));
        star(X+d*cos(a),Y+d*sin(a)*.83,R*(.05+.045*cos(6*t+i)),i%2?gold:'#fffeee');
      }
    }
    function flower(color){
      const fill=gradient(-14,0,'#fffef2',color);
      for(let i=0;i<5;i++){
        c.rotate(tau/5);
        path('M0 0 C-12 -7 -4 -17 0 -12 C4 -17 12 -7 0 0',fill,'#fffee8ac',.6);
        path('M0 0 L0 -8',null,'#ffc883',.6);
      }
      oval(0,0,2.9,2.9,gold);
    }
    function leaf(color){
      path('M0 -15L4 -6L7 -8L5 1L10 -5L11 -2L16 -3L14 2L16 3L7 9L8 12L1 10L1 16H-1L-1 10L-8 12L-7 9L-16 3L-14 2L-16 -3L-11 -2L-10 -5L-5 1L-7 -8L-4 -6Z',
        gradient(-12,12,gold,color,'#b31332'),'#ffdf86',.55);
      path('M0 -11V11 M-10 1L0 8L10 1',null,'#ffef9eac',.8);
    }
    function crystal(color){
      for(let i=0;i<6;i++){
        c.rotate(tau/6);
        path('M0 0V-15M-3 -13L0 -10L3 -13M-4 -10L0 -6L4 -10M0 -7L3.46 -2L0 0',null,color,1.15);
        oval(0,-14.8,1.05,1.05,'#fff');
      }
    }
    function parcel(color,lift=0){
      path('M-13 -6H13V10Q13 14 10 14H-10Q-13 14 -13 10Z',gradient(-6,15,'#9a213d',color,'#b01536'),gold,.55);
      path('M-2 -7H2V14H-2Z',gradient(-7,14,gold,'#fff3be',gold));
      draw(-lift*1.09,-lift,1,-lift*.037,()=>{
        path('M0 -9Q-15 -10 -10 -16Q-7 -20 0 -9Q7 -20 10 -16Q15 -10 0 -9Z',null,gold,2);
        path('M-15 -10H15V-4H-15Z',gradient(-10,-4,'#fff4cf',color),gold,.55);
        path('M-2 -10H2V-4H-2Z',gold);
      });
    }
    function lantern(big){
      wash(0,0,34,'#ffaf53ad');
      path('M0 -24V-14M0 13V23M-2 22L-3 29M0 22V30M2 22L3 29',null,'#ffb730',1.45);
      oval(0,0,18,14,gradient(-14,14,'#ae1431','#ff6d29','#d1142d'),gold,.65);
      oval(0,0,12,14,null,'#ffe07f99',.65);
      oval(0,0,5.5,14,null,'#ffe6a899',.55);
      path('M-7 -16H7V-13H-7ZM-7 13H7V16H-7Z',gradient(-16,16,gold,'#f98623',gold));
      oval(0,20,2.2,2.2,accent,gold,.6);
      if(big)emblem(0,0,15);
      else path('M0 -6L5 0L0 6L-5 0Z',gold);
    }
    function ghost(){
      path('M-14 16V-3C-14 -23 14 -23 14 -3V16Q9 8 5 15Q1 9 -4 15Q-9 8 -14 16Z',
        gradient(-15,16,'#fffdf5','#e9dbff','#b19dff'),'#fff8ed',1);
      for(const side of [-1,1]){
        oval(side*5,-3,2.2,3.7,'#272447');oval(side*8,1,2.3,1.2,'#ff9eab');
      }
      oval(0,4,2,2.6,'#713276');
    }
    function pumpkin(){
      const lit=ease((t-.6)/.42)*(.93+.07*sin(10*t));
      orbit(19,R*1.36);
      draw(X,Y+R*.06,R*.014*ease(t/.75),.035*sin(4*t),()=>{
        wash(0,-4,110,'#ff892795');
        path('M-10 -34Q1 -49 -16 -63L-2 -72Q10 -60 7 -35Z',gradient(-72,-35,'#cddd64','#386c34'),'#e9f4ab',1);
        path('M3 -45Q20 -73 46 -60Q38 -34 3 -45Z','#83bb46','#dfffa1',1.4);
        const fill=gradient(-49,56,'#ffcd43','#ff7317','#d9391d');
        for(const dx of [-34,34,-17,17,0])oval(dx,1,29,52-Math.abs(dx)*.23,fill,'#e35812',2);
        path('M-46 -19L-11 -5L-39 3ZM46 -19L11 -5L39 3ZM0 -5L8 7H-8Z M-44 9Q-35 14 -27 15V24H-17V17Q3 20 16 17V24H25V16L44 9Q34 30 9 36V27H-3V37Q-33 34 -44 9Z',
          '#852137','#ffac2c',1.5);
        c.globalAlpha=lit;
        c.shadowBlur=13;c.shadowColor='#ffef70';
        path('M-44 -17L-14 -5L-38 2ZM44 -17L14 -5L38 2ZM0 -3L6 6H-6Z M-41 11L-28 16V25H-16V18Q3 21 15 18V25H26V17L41 11Q34 29 10 34V26H-4V35Q-33 33 -41 11Z',
          gradient(-18,34,'#ffffde','#ffde38','#fff787'));
      });
    }
    function egg(color,open){
      const paint=gradient(-20,17,'#fff2c3',color,'#7094db');
      draw(-open*25,-open*12,1,-open*.75,()=>{
        path('M-15 0C-12 -27 12 -27 15 0L9 5L4 -1L-1 4L-7 -2L-10 5Z',paint,'#fffbcd',.95);
        path('M-11 -10Q1 -4 11 -10',null,'#fff',2);
        for(let i=-1;i<=1;i++)oval(i*5,-4,1.1,1.1,gold);
      });
      if(open>0)draw(0,1-open*8,open,0,()=>{
        for(const side of [-1,1])draw(side*5,-11,1,side*(.26+.08*sin(8*t)),()=>{
          oval(0,0,3.7,10,'#fff9ed');oval(0,-1,1.9,7,'#f696b2');
        });
        oval(0,0,11.6,10,'#fffbf2');
        for(const side of [-1,1]){
          oval(side*4.7,-1,1,1.5,'#462442');
          oval(side*7,1.5,2,1,'#ffb4be');
        }
        path('M-1 .2H1L0 1ZM0 1Q-1 4 -2 2M0 1Q1 4 2 2',null,'#944658',.75);
      });
      path('M-15 0L-10 5L-7 -2L-1 4L4 -1L9 5L15 0C17 23 -17 23 -15 0Z',paint,'#fffbcd',.95);
      path('M-12 8L-7 11L0 8L7 11L12 8',null,gold,2);
      if(open>0)for(const side of [-1,1])oval(side*7.5,4,2.8,2,'#fff8ed','#efbbba',.4);
    }
    function hatch(){
      const f=ease((t-.73)/.48);
      draw(X,Y+R*.2,R/28*ease(t/.52),.12*sin(t*26)*(1-f),()=>egg(accent,f));
      if(f>0){
        orbit(21,1.21*R*f);
        for(let i=0;i<8;i++){
          const a=i*tau/8,d=R*f*(.95+dots[i].u*.45);
          draw(X+cos(a)*d,Y+sin(a)*d*.67,R*.006*f,a,()=>flower(i%2?accent:gold));
        }
      }
    }
    // A moving field behind the greeting. Slow white flowers are used for days of remembrance.
    function shower(){
      const spooky=scene==='halloween',up=scene==='lantern'||spooky||(ambient&&scene==='moon'),snow=scene==='snow',gift=scene==='gift';
      const count=quiet?13:up?17:gift?23:snow?dots.length:32;
      const unit=Math.min(1.28,Math.max(.68,w/950))*(ambient?.77:1);
      for(let i=0;i<count;i++){
        const p=dots[i],q=(p.v+t*(quiet ? .12 : .31+p.u*.16))%1;
        const x=w*((i+.5)/count)+sin(3*t+p.a)*unit*(spooky?66:32),y=(up?1-q:q)*(h+110)-55;
        const s=unit*(.55+p.u*.89),a=up ? .14*sin(3*t+i) : p.a+t*(quiet ? .29 : .3+p.u);
        c.globalAlpha=(quiet ? .48 : .88)*clamp((1-q)*6)*coverage(x,y);
        draw(x,y,s,a,()=>{
          if(spooky)ghost();
          else if(up)lantern(false);
          else if(scene==='easter')egg([accent,'#ff7296','#6cda9b','#c084ff'][i%4],0);
          else if(snow&&i%3)oval(0,0,2.4,2.4,'#fff');
          else if(snow)crystal(i%2?accent:'#fff');
          else if(gift)parcel(i%2?accent:'#e93750');
          else if(scene==='maple')leaf(i%3?accent:'#fc5b28');
          else if(scene==='river')flower(i%2?'#ff96aa':'#fff6d7');
          else flower(quiet?'#e4efef':i%2?accent:gold);
        });
        if(gift)star(x+20*s,y-22*s,6*s,gold);
      }
      c.globalAlpha=1;
      if(ambient)return;
      if(!quiet)orbit(13,R*.72);
      emblem(X,Y,R*(quiet ? .46 : .75));
    }
    function wreath(){
      const heart=scene==='maple',n=heart?32:18;
      for(let i=0;i<n;i++){
        const p=dots[i],a=i*tau/n+(heart?0:t*.18),f=ease((t-p.u*.56)/.95);
        const dx=heart?sin(a)**3:cos(a),dy=heart?(-13*cos(a)+5*cos(2*a)+2*cos(3*a)+cos(4*a))/16:sin(a);
        const d=R*(heart ? .92 : .83)*(1+.03*sin(t*5)),offset=heart?(1-f)*Math.max(h,w):0;
        draw(X+dx*d+offset*cos(p.a),Y+dy*d+offset*sin(p.a)-(heart?R*.1:0),R*f*(i%2 ? .010 : .013),a+(1-f)*5,()=>{
          if(heart)leaf(i%2?accent:'#ff713c');
          else flower(i%3?accent:gold);
        });
      }
      orbit(19,1.22*R);
      emblem(X,Y,R*.63*ease(t-.2));
    }
    function night(){
      const d=variant ? .57 : .77,x=X+(variant ? .68 : 0)*R,y=Y+R*(1.2*(1-ease(t/1.45))-(variant ? .56 : .12));
      orbit(22,R*1.44);
      draw(x,y,R*d/50,0,()=>{
        wash(0,0,100,'#ffd565ba');
        oval(0,0,50,50,gradient(-50,50,'#ffffed',gold,'#ffb23a'),'#fff9c1',1.4);
        oval(0,0,46,46,null,'#fff5be',1);
        for(const [u,v,r] of [[-25,-15,10],[-15,-29,5],[26,18,9],[30,-11,4]])oval(u,v,r,r,'#f5a94844');
      });
      for(const i of [-1,1])draw(X+i*R*(.77+.17*sin(t*1.65)),Y+R*(.3+i*.22),R/100*i,0,()=>{
        path('M-71 6H47C76 6 70 -11 53 -7C50 -33 9 -32 8 -13C-11 -21 -25 -7 -20 1H-71Z',
          gradient(-24,6,'#fffde4','#fdca77'),gold,1);
        path('M54 -3H28C10 -3 21 -18 30 -13M23 12H-47',null,'#fffae8',2.6);
      });
      if(variant){
        for(let i=0;i<12;i++){
          const p=dots[i],q=(p.v+t*.28)%1;
          const x=w*(i+.5)/12,y=h*(.98-q);
          c.globalAlpha=.86*coverage(x,y)*clamp(Math.hypot(x-X,y-Y)/R-.42);
          draw(x,y,R*(.013+p.u*.011),.07*sin(t*3+i),()=>{
            wash(0,0,27,'#ffad45b0');
            path('M-11 -10Q-12 -16 -8 -17H8Q12 -16 11 -10L7 11H-7Z',
              gradient(-16,12,accent,'#ff7923','#fff6ad'),gold,.9);
            oval(0,10,7,2,'#fff9bd');
          });
        }
      }
      c.globalAlpha=1;emblem(X,Y-R*.05,R*.62);
    }
    function river(){
      const water='#86f5ef';
      for(let i=0;i<6;i++){
        const q=(t*.49+i/6)%1;
        c.globalAlpha=(1-q)*.92;
        oval(X,Y+R*.41,R*q*2.65,R*q*.51,null,i%2?gold:water,2);
      }
      c.globalAlpha=1;
      if(variant){
        for(let i=-1;i<=1;i++)draw(X+i*R*(1.12+.15*sin(t*2)),Y+R*(.18+.25*Math.abs(i)+.045*sin(t*3+i)),R*(i ? .009 : .017),0,()=>{
          oval(0,17,54,12,'#328c6e',water,1.4);
          for(let j=-2;j<=2;j++)draw(0,12,1,j*.61,()=>{
            path('M0 0Q-26 -14 0 -48Q26 -14 0 0',gradient(-48,0,'#fff7e2','#ff8da9','#be3358'),'#fff1c3',1.6);
          });
          oval(0,9,12,4,gold);
        });
        emblem(X,Y-R*.46,R*.49);
      }else{
        const slide=(clamp(t/3.27)-.5)*2;
        draw(X+slide*(R*.36+w*.8*slide**4),Y+R*.1+sin(t*6)*4,R/102,.035*sin(t*6),()=>{
          path('M-130 -8Q-103 35 70 32Q102 31 121 -37L90 -40L82 0Q-24 19 -130 -8Z',
            gradient(-22,31,accent,'#ff9550','#cf2528'),gold,3);
          for(let j=0;j<5;j++)draw(j*29-64,12,1,.53*sin(8*t),()=>{
            path('M0 -20V28M-3 26H3V38H-3Z',gold,'#ffefac',2.8);
          });
          path('M93 -21L63 -37L90 -36L70 -60L99 -52L96 -72L111 -53L142 -46Q156 -24 129 -27L105 -21Z',
            gradient(-59,-24,gold,'#fa7522','#c53b21'),gold,2);
          oval(110,-45,7,7,'#fff');oval(113,-45,3.5,4,'#2c2934');
          path('M130 -35Q157 -16 166 -36M129 -35Q154 -1 177 -18',null,gold,1.8);
          path('M-155 30Q-74 43 54 36Q96 43 136 8M106 17Q125 -2 144 1M-134 43H-71',null,water,4);
          emblem(-14,-31,64);
        });
      }
    }
    function reveal(){
      const open=ease((t-.62)/.68);
      if(scene==='lantern'){
        orbit(20,R*1.35);
        draw(X,Y-R*.16,R/25*ease(t/.76),.12*sin(t*3),()=>lantern(true));
      }else if(scene==='snow'){
        orbit(23,R*1.21);
        draw(X,Y,R/16*ease(t/1.2),t*.61,()=>{
          crystal(accent);
          draw(0,0,.78,PI/6,()=>crystal('#fff'));
        });
        emblem(X,Y,R*.49);
      }else{
        draw(X,Y+R*.28,R/38*ease(t/.55),.12*sin(t*24)*(1-open),()=>parcel(accent,21*open));
        if(open>0){
          orbit(24,R*1.23*open);
          emblem(X,Y+R*(.23-.58*open),R*.64*open);
        }
      }
    }
    function candle(){
      draw(X,Y,R/100,0,()=>{
        wash(0,-26,104,'#ffc16177');
        path('M-23 0H23V62Q0 70 -23 62Z',gradient(0,65,'#fffce5','#ccb88c'));
        oval(0,0,23,5,'#fff4cb');oval(0,1,12,2.5,gold);
        path('M0 0V-13',null,'#57402c',2);
        draw(0,-8,1,.085*sin(t*5),()=>{
          path('M0 0Q-27 -8 0 -58Q22 -10 0 0',gradient(-50,0,gold,'#ff9f28','#fff7bc'));
          path('M0 0Q-12 -5 0 -34Q14 -6 0 0','#fffde0');
        });
        oval(0,68,40,4,null,'#ebd496',2);
        emblem(0,28,25);
      });
      for(let i=0;i<10;i++){
        const p=dots[i];
        star(X+cos(p.a)*R*.8,Y+R*(p.v-.4-t*.12),R*.04,'#fff3d2');
      }
    }
    const scenes={
      flowers:[shower,wreath],maple:[shower,wreath],lantern:[shower,reveal],
      snow:[shower,reveal],gift:[shower,reveal],moon:[night,night],river:[river,river],
      halloween:[shower,pumpkin],easter:[shower,hatch],quiet:[shower,candle]
    };
    const render=ambient?shower:scenes[scene]?.[variant]||shower;
    const start=performance.now();
    function frame(now){
      if(!preview&&!root.isConnected)return;
      if(!ambient&&now-start>(badge?1550:3350))return;
      if(!still)frameId=requestAnimationFrame(frame);
      if(now-last<(light||ambient?32:15))return;
      last=now;t=still?1.68:Math.max(0,(now-start)/1000);
      if(badge)t=Math.min(t+.4,1.9);
      if(!w||(!compact&&(w!==innerWidth||h!==innerHeight)))size();
      c.clearRect(0,0,w,h);
      render();
    }
    frame(start);
    return()=>{cancelAnimationFrame(frameId);root.remove()};
  }
  return{play};
})();
