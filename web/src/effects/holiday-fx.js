/* Short, silent table effects. One canvas per show, drawn in elapsed time, never tied to the game clock. */
const HolidayFX=(()=>{
  const {PI,cos,sin}=Math,tau=PI*2;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>1-(1-clamp(x))**3;
  const paths=new Map();
  // Reuse just the fixed illustrations. Particle positions and text never enter this cache.
  function play(item,variant,owner,mode='emote'){
    const preview=mode==='preview',ambient=mode==='ambient',badge=mode==='badge',compact=preview||badge;
    const {scene,accent,gold,phrase}=item,quiet=scene==='quiet';
    const root=document.createElement('div'),canvas=document.createElement('canvas'),c=canvas.getContext('2d');
    root.style.setProperty('--holiday-accent',accent);
    root.dataset.variant=String(variant);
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
      const dpr=compact?Math.min(2,devicePixelRatio):Math.min(devicePixelRatio,2,Math.sqrt((light?850000:1600000)/(w*h)));
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
      c.scale(dpr,dpr);c.lineCap=c.lineJoin='round';
      X=w/2;
      if(compact){Y=h/2;R=59;return}
      // Measure when the effect starts or rotates, never per particle.
      clearZones=Array.from(document.querySelectorAll('.seat .who,.seat .stat,.seat .clock,#mebar .meinfo,#deckBtn,.bar .acts,#specBar'),
        el=>el.getBoundingClientRect()).filter(r=>r.width&&r.height);
      if(ambient)return;
      // Leave room for the player's name, the two decorations and the hand below them.
      const plate=document.querySelector('#mebar .meinfo').getBoundingClientRect();
      floor=plate.top>h*.34?Math.min(plate.top-26,h*.78):h*.74;
      const room=Math.max(100,floor-Math.min(118,h*.16)-46);
      const wide=scene==='river'||scene==='moon';
      R=Math.min(137,w*(wide ? .19 : .235),h*.18,room/2.36);
      Y=Math.min(h*.405,floor-R*1.13-44);
      root.style.setProperty('--holiday-y',Y+'px');
      root.style.setProperty('--holiday-r',R+'px');
    }
    function coverage(x,y){
      if(compact)return 1;
      let alpha=1;
      for(const r of clearZones){
        const distance=Math.max(r.left-x,x-r.right,r.top-y,y-r.bottom);
        alpha*=clamp((distance-12)/32);
      }
      if(ambient)return alpha*(.12+.73*clamp((Math.abs(x-X)/w-.17)*5))*clamp(y/110)*clamp((h-y)/132);
      const edges=clamp((Math.hypot(x-X,y-Y)/R-.68)*1.45);
      const caption=Math.abs(x-X)<Math.min(235,w*.46)?clamp((Math.abs(y-Y-R*1.12-20)-25)/40):1;
      return alpha*(.06+.94*edges)*caption*clamp((floor+16-y)/58);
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
    // All four sizes use the same vector drawing, independent of platform emoji fonts.
    function emblem(x,y,s){
      if(s<1)return;
      draw(x,y,s/100,0,()=>{
        const tools={c,path,oval,gradient,star,wash,draw,t,gold,accent};
        if(!HolidayCharms.draw(item.id,tools)&&!NatureCharms.draw(item.id,tools)&&!KeepsakeCharms.draw(item.id,tools))
          star(0,0,46,gold);
      });
    }
    // Soft rim light separated from the moving sparks. No flashes on days of remembrance.
    function glow(){
      const focus=ease(t/.65);
      c.save();
      c.globalAlpha=focus;
      if(!compact)wash(X,Y,R*2.3,'#061525b0');
      wash(X,Y-R*.12,R*1.62,accent+(quiet?'3b':'66'));
      if(!quiet){
        wash(X,Y,R*.98,gold+'62');
        for(let i=0;i<(compact?13:21);i++){
          const p=dots[i],a=p.a+.2*t,r=R*(.87+.81*p.u)*focus;
          c.globalAlpha=(.18+.28*p.u)*(.68+.32*cos(t*3+i));
          const x=X+cos(a)*r,y=Y+sin(a)*r*.72;
          wash(x,y,R*(.05+.085*p.v),i%3?gold+'cd':'#fffffddb');
        }
      }
      c.restore();
    }
    function orbit(n,r){
      for(let i=0;i<n;i++){
        const a=i*tau/n+t*.39,d=r*(1+.11*cos(i*7+t*2));
        const x=X+d*cos(a),y=Y+d*sin(a)*.79,s=R*(.058+.045*cos(5*t+i));
        if(i%4===0)wash(x,y,2.4*s,gold+'99');
        star(x,y,i%3?s*.68:s*1.35,i%2?gold:'#fffeee');
      }
    }
    // Two narrow silk trails follow the entry in depth. A moving tip catches the light.
    function silk(){
      const unfold=ease(t/.91),turn=t*1.25;
      draw(X,Y,R*unfold,-.19,()=>{
        for(const sign of [-1,1]){
          c.save();c.scale(sign,sign);
          const line=c.createLinearGradient(-1.6,0,1.72,0);
          line.addColorStop(0,gold+'00');line.addColorStop(.37,accent+'44');
          line.addColorStop(.8,gold+'ee');line.addColorStop(1,'#fffcca00');
          path('M-1.64 .18C-.85 .81 1.24 .64 1.53 .06Q1.62 -.1 1.25 -.25Q1.68 -.13 1.57 .09C1.31 .67 -.81 .89 -1.64 .18Z',line);
          path('M-.99 .47C-.23 .82 1.54 .47 1.68 .05',null,line,.011);
          const a=turn+(sign<0?1.1:0);
          const x=1.54*cos(a),y=.55*sin(a);
          if(y>0){
            wash(x,y,.23,'#ffec89bf');star(x,y,.13,'#fffbea');
          }
          c.restore();
        }
      });
    }
    function flower(color){
      const fill=gradient(-14,0,'#fffef2',color,'#ad4636');
      for(let i=0;i<5;i++){
        c.rotate(tau/5);
        path('M0 0 C-12 -7 -4 -17 0 -12 C4 -17 12 -7 0 0',fill,'#fffee8ac',.6);
        path('M0 -2Q-6 -8 -3 -12Q-4 -9 0 -2','#fff8f594');
        path('M0 0 L0 -8M-1 -5L0 -2L1 -5',null,'#fff5c799',.5);
      }
      oval(0,0,3.6,3.6,gradient(-3,3,'#fffaab','#ffb637','#c36810'),'#fff7bf',.6);
      oval(-1,-1,1,1,'#fffcec');
    }
    function leaf(color){
      path('M0 -15L4 -6L7 -8L5 1L10 -5L11 -2L16 -3L14 2L16 3L7 9L8 12L1 10L1 16H-1L-1 10L-8 12L-7 9L-16 3L-14 2L-16 -3L-11 -2L-10 -5L-5 1L-7 -8L-4 -6Z',
        gradient(-12,12,gold,color,'#b31332'),'#ffdf86',.55);
      path('M0 -11V11 M-10 1L0 8L10 1',null,'#ffef9eac',.8);
    }
    function crystal(color){
      for(let i=0;i<6;i++){
        c.rotate(tau/6);
        path('M0 -16L1.12 -12L0 -7L-1.12 -12Z',color,'#ffffffdc',.32);
        path('M0 0V-14M-3 -13L0 -10L3 -13M-4 -10L0 -6L4 -10M0 -7L3.46 -2L0 0',null,color,.84);
        path('M0 -7L2.86 -5L0 -2L-2.86 -5Z','#b9f8ffbb','#fff',.26);
        oval(0,-14.8,.62,.62,'#fff');
      }
    }
    function parcel(color,lift=0){
      const foil=gradient(-15,15,'#fff9b1','#f69219','#fff5a4','#ffcf4f','#bd5611');
      path('M-13 -6H13V10Q13 14 10 14H-10Q-13 14 -13 10Z',gradient(-6,15,'#842145',color,'#bf1541','#751332'),gold,.65);
      path('M-12 -4V10Q-12 12 -9 12H-6M-10 0V6',null,'#fff7bcc4',.64);
      path('M4 -5H12V11Q12 13 10 13H4Z','#44082f40');
      path('M-2.5 -7H2.5V14H-2.5Z',foil,'#ffe7a7',.45);
      path('M-1.5 -5V12',null,'#fff6d8',.62);
      if(lift>0){
        oval(0,-5,13,2.8,'#82253b',gold,.74);
        wash(0,-6,18,'#fff6a8d9');
        path('M-10 -5L-15 -24L0 -9L8 -30L11 -5Z',gradient(-28,-5,'#ffdb6b00','#fff995b0'));
      }
      draw(-lift*1.09,-lift,1,-lift*.037,()=>{
        for(const sign of [-1,1]){
          c.save();c.scale(sign,1);
          path('M0 -10Q6 -22 11 -17Q16 -10 0 -9Z',foil,'#fff6b5',.55);
          path('M3 -11Q10 -16 10 -13Q10 -11 3 -11','#a82a25');
          path('M4 -14Q8 -19 10 -17',null,'#fffbd1',.9);
          c.restore();
        }
        path('M-14 -10H14Q15 -10 15 -9V-4H-15V-9Z',gradient(-10,-4,'#fff4cf',color,'#991338'),gold,.55);
        path('M-2.5 -10H2.5V-4H-2.5Z',foil);
        oval(0,-10,2.9,2.7,foil,'#fff3b7',.7);
      });
    }
    function lantern(big){
      wash(0,0,34,'#ffaf53ad');
      path('M0 -24V-14M0 13V23M-2 22L-3 29M0 22V30M2 22L3 29',null,'#ffb730',1.45);
      oval(0,0,18,14,gradient(-14,14,'#8e1237','#ff3f17','#ff9226','#ed1423','#820f38'),gold,.72);
      oval(0,0,12,14,null,'#ffe07f99',.65);
      oval(0,0,5.5,14,null,'#ffe6a899',.55);
      path('M-7 -16H7V-13H-7ZM-7 13H7V16H-7Z',gradient(-16,16,gold,'#f98623',gold),'#fff1ac',.47);
      if(big){
        path('M-14 -8Q-4 -16 9 -10Q-2 -11 -14 -5Z','#fff29978');
        path('M-13 9Q0 14 13 9M-13 -9Q0 -14 13 -9',null,'#ffda64',.57);
        for(let i=-2;i<=2;i++)oval(i*2.65,14.5,.58,.58,'#952934');
        oval(0,0,9.6,9.6,gradient(-10,10,'#e52629','#950e2c'),gold,.65);
      }
      oval(0,20,2.2,2.2,accent,gold,.6);
      if(big)emblem(0,0,16.5);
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
      const count=compact?(quiet?6:up||gift?9:17):quiet?13:up?17:gift?23:snow?dots.length:30;
      const unit=compact ? .77 : Math.min(1.28,Math.max(.68,w/950))*(ambient ? .77 : 1);
      for(let i=0;i<count;i++){
        const p=dots[i],q=(p.v+t*(quiet ? .12 : .31+p.u*.16))%1;
        // A framed crop of the two outer streams is clearer than a miniature screenful.
        const side=i%2?1:-1;
        const x=compact?X+side*R*(1.33+.76*p.u+.075*sin(t*2+p.a)):
          w*((i+.5)/count)+sin(2.1*t+p.a)*unit*(spooky?59:29);
        const y=compact?24+((i>>1)*.213+(i%2)*.107+p.v*.072)%1*(h-48):(up?1-q:q)*(h+110)-55;
        const s=unit*(.55+p.u*.89),a=up||gift||scene==='easter' ? .34*sin(3*t+i) : p.a+t*(quiet ? .29 : .3+p.u);
        c.globalAlpha=(quiet ? .46 : .62+.34*p.u)*(compact?1:clamp((1-q)*6)*coverage(x,y));
        if(c.globalAlpha<.03)continue;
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
      const rise=ease(t/.69),sway=sin(t*3.2);
      if(!quiet){silk();orbit(16,R*1.1)}
      draw(X,Y+R*(.045*sway+(1-rise)*.45),rise*(1+.025*sin(t*5)),quiet?0:.055*sway,()=>{
        emblem(0,0,R*(quiet ? 1.16 : 1.61));
      });
    }
    function wreath(){
      const heart=scene==='maple',n=heart?28:15;
      if(!heart){
        for(let i=0;i<2;i++)oval(X,Y,R*(i ? .82 : .96),R*(i ? .82 : .96),null,i?'#ebd393aa':'#bbffc985',1.25);
      }
      for(let i=0;i<n;i++){
        const p=dots[i],a=i*tau/n+(heart?0:t*.18),f=ease((t-p.u*.56)/.95);
        const dx=heart?sin(a)**3:cos(a),dy=heart?(-13*cos(a)+5*cos(2*a)+2*cos(3*a)+cos(4*a))/16:sin(a);
        const d=R*(heart ? .92 : .83)*(1+.03*sin(t*5)),offset=heart?(1-f)*Math.max(h,w):0;
        draw(X+dx*d+offset*cos(p.a),Y+dy*d+offset*sin(p.a)-(heart?R*.1:0),R*f*(i%2 ? .010 : .013),a+(1-f)*5,()=>{
          if(heart)leaf(i%2?accent:'#ff713c');
          else{
            path('M-4 -5Q-6 -27 -23 -22Q-20 -8 -4 -5',gradient(-25,-4,'#a6eeae','#087463'),'#d1f6ac',.7);
            path('M-8 -9L-18 -18',null,'#fff5b6',.7);
            flower(i%3?accent:gold);
          }
        });
      }
      orbit(19,1.22*R);
      emblem(X,Y,R*(heart ? .88 : 1.06)*ease(t-.2));
    }
    function night(){
      const d=variant ? .61 : .9,x=X+(variant ? .7 : .04)*R,y=Y+R*(1.2*(1-ease(t/1.45))-(variant ? .52 : .12));
      orbit(22,R*1.44);
      draw(x,y,R*d/50,0,()=>{
        wash(0,0,100,'#ffd565ba');
        oval(0,0,50,50,gradient(-50,50,'#ffffed',gold,'#ffb23a'),'#fff9c1',1.4);
        oval(0,0,46,46,null,'#fff5be',1);
        path('M-44 -10Q-34 -45 1 -45Q-26 -34 -44 -10','#fffef9aa');
        for(const [u,v,r] of [[-25,-15,10],[-15,-29,5],[26,18,9],[30,-11,4]])oval(u,v,r,r,'#f5a94844');
        path('M-44 7Q-25 36 17 20Q35 12 41 -4Q26 49 -11 42Q-32 36 -44 7','#ff982a3d');
      });
      const narrow=!compact&&w<570;
      for(const i of [-1,1])draw(X+i*R*((narrow ? .83 : 1.06)+.13*sin(t*1.65)),Y+R*(.47+i*.26),R/(narrow?110:86),0,()=>{
        c.scale(i,1);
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
      c.globalAlpha=1;emblem(X-R*(variant ? .2 : 0),Y+R*(variant ? .13 : .19),R*(variant ? 1.19 : 1.04));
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
        emblem(X,Y-R*.57,R*.79);
      }else{
        const slide=(clamp(t/3.27)-.5)*2;
        draw(X+slide*(R*.36+w*.8*slide**4),Y+R*.1+sin(t*6)*4,R/102,.035*sin(t*6),()=>{
          // A little drummer keeps time with the oars.
          const beat=sin(8*t);
          oval(-17,-11,27,23,gradient(-34,10,'#a0ff90','#18ac7c','#034952'),gold,2);
          emblem(-20,-52+3*beat,86);
          draw(23,-12,1,0,()=>{
            path('M-23 -9Q-28 4 -20 16Q0 23 20 16Q28 4 23 -9Z',gradient(-8,16,'#ffa542','#e02422','#8b1332'),gold,2);
            oval(0,-9,23,8,'#fff3b0','#f5a12b',2.5);
            for(let i=-2;i<=2;i++)oval(i*8,5-i*i,1.7,1.7,'#ffde6a');
          });
          for(const i of [-1,1])draw(-18+17*i,-18+beat*i*2,1,(-.3+i*.26*beat),()=>{
            path('M0 0H35',null,'#ffc350',4);oval(35,0,5,5,'#eb3728',gold,1.8);
            oval(0,0,8,6,'#73eeb4','#fff5b3',1.6);
          });
          path('M-130 -8Q-103 35 70 32Q102 31 121 -37L90 -40L82 0Q-24 19 -130 -8Z',
            gradient(-22,31,accent,'#ff9550','#cf2528'),gold,3);
          path('M-123 -3Q0 29 84 5L91 -7Q75 12 -123 -3Z','#157c67','#fff4b2',1.7);
          for(let j=0;j<10;j++)draw(j*16-73,17+5*sin(j*.28),1,0,()=>{
            path('M-8 -6Q0 9 8 -6Q0 -2 -8 -6','#17a087','#ffde77',1.2);
          });
          for(let j=0;j<5;j++)draw(j*29-64,12,1,.53*sin(8*t),()=>{
            path('M0 -20V28M-3 26H3V38H-3Z',gold,'#ffefac',2.8);
          });
          path('M95 -50Q85 -88 58 -79L75 -68L61 -62Q81 -67 98 -39M97 -49Q99 -84 116 -86L111 -74L126 -72Q108 -70 104 -49',
            gradient(-86,-48,'#fff7b5','#ffab11','#b82e25'),gold,2);
          path('M97 -21L63 -37L86 -37L59 -62L98 -52Q117 -64 123 -45Q155 -55 148 -32L126 -31Q121 -20 135 -19Q122 -11 107 -26Z',
            gradient(-59,-20,'#ffdc5e','#ff7324','#bc1424'),gold,2);
          oval(108,-42,9.2,8,'#fff8cc','#9f2e18',1.2);oval(111,-42,5,5,'#2c2934');oval(113,-44,2,2,'#fff');
          path('M96 -55Q102 -62 118 -52M81 -46L94 -42M117 -31L131 -28',null,'#ffed98',3.8);
          oval(139,-40,3,2.5,'#a21822');
          path('M130 -35Q157 -16 166 -36M129 -35Q154 -1 177 -18',null,gold,1.8);
          path('M-155 30Q-74 43 54 36Q96 43 136 8M106 17Q125 -2 144 1M-134 43H-71',null,water,4);
          for(let j=0;j<7;j++){
            const q=(t*1.7+j/7)%1;
            c.globalAlpha=1-q;
            oval(111-49*q+j*5,24-sin(q*PI)*(17+j*2),3,2,'#ddffff');
          }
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
        oval(X,Y,R*.46,R*.46,gradient(Y-R*.46,Y+R*.46,'#225083','#123562','#3679a6'),'#fffde4',1.2);
        emblem(X,Y,R*.82);
      }else{
        draw(X,Y+R*.45,R/31*ease(t/.55),.12*sin(t*24)*(1-open),()=>parcel(accent,21*open));
        if(open>0){
          orbit(24,R*1.23*open);
          emblem(X+R*.14*open,Y+R*(.23-.6*open+.034*sin(t*5)),R*1.08*open);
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
    // Spring Festival. The small decorations share their outlines with the main illustrations.
    function bell(){
      oval(0,-24,7,9,null,gold,4);
      path('M-19 7Q-17 -22 0 -20Q17 -22 19 7Z',gradient(-20,7,'#fffba0','#ffb32b','#c14a0b'),gold,2);
      oval(0,8,21,6,'#a7280a',gold,3);
      oval(0,14,6,6,'#ffac23',gold,2);
      path('M-10 -5Q-9 -11 -6 -12',null,'#fffbcf',3);
    }
    function lion(){
      const bob=sin(t*6.3),bow=Math.max(0,bob)**3,fur='#fff5ce';
      draw(X+R*.14*sin(t*3),Y+R*(.16*bow-.09),R/93*ease(t/.52),.14*sin(3*t),()=>{
        c.scale(1+.04*bow,1-.1*bow);
        // A hinged jaw with a fringe of down and a gold bell.
        draw(0,8+6*bob,1,0,()=>{
          path('M-52 23Q-48 68 -31 70L-34 61Q-25 82 -14 76L-14 69Q0 93 18 73L17 66Q28 77 37 59L41 64Q53 53 52 23Z',
            gradient(41,85,fur,'#ffbf58'),fur,2);
          oval(0,37,50,24,'#c21d22','#ffb643',4);
          oval(0,31,44,23,'#541222');
          oval(0,45,24,8,'#ff7261');
          draw(0,77,.51,.28*sin(5*t),bell);
        });
        oval(0,-9,74,62,gradient(-65,25,'#ffad21','#f6331c','#b10d27'),gold,4);
        path('M-13 -60Q-18 -76 3 -91Q-2 -81 15 -64Z',gradient(-89,-62,fur,'#ffaf16'),gold,2);
        for(const side of [-1,1])draw(0,0,1,0,()=>{
          c.scale(side,1);
          draw(53,-39,1,.18*sin(t*11),()=>{
            path('M-7 1Q12 -45 46 -20Q42 19 9 19Z','#ff4522',fur,6);
            path('M9 -1Q23 -22 36 -15Q35 2 18 7Z','#a71b29','#ffbc34',3);
          });
          path('M51 -15Q92 -26 79 0Q99 13 80 23Q90 42 63 40Q61 60 40 43Z',fur,gold,3);
          path('M58 23Q77 31 75 13Q71 4 66 14',null,'#ff6d23',5);
          draw(36,-7,1,0,()=>{
            c.scale(1,1-.82*Math.max(0,cos(t*4.6-4.8))**24);
            oval(0,0,32,32,'#71102b','#ffad1b',4);
            oval(0,0,27,27,fur,'#f84222',3);
            oval(-1,1,22,22,'#24152b','#25beb4',3);
            oval(-7,7,12,12,'#51304c');
            oval(side*-7,-7,8,8,'#fff');oval(side*7,5,3.5,3.5,'#fff');
          });
          draw(0,-3*bob,1,0,()=>{
            path('M7 -28Q8 -57 27 -53Q43 -73 57 -52Q75 -56 78 -32Q70 -39 64 -28Q47 -48 22 -29Q15 -24 7 -28Z',fur,'#ffb22c',3);
            path('M26 -40Q44 -52 57 -42',null,'#ff9731',4);
          });
          path('M0 27Q24 8 41 20C66 10 66 44 46 37Q31 53 16 39Q6 47 0 36Z',fur,gold,2);
          path('M5 32Q33 24 41 33',null,'#fca436',2.5);
        });
        oval(0,-47,17,17,'#bd1724','#ffe258',3);
        oval(0,-47,11,11,gradient(-57,-37,'#bfffee','#00afa3','#14729e'),fur,2);
        star(-3,-52,6,'#fff');
        path('M0 33C-41 31 -32 9 -18 10Q0 -3 18 10C32 9 41 31 0 33Z',gradient(6,33,'#ff9251','#f8221d','#8f0d20'),gold,3);
        oval(0,10,9,3,'#ffc775');
        for(const side of [-1,1])oval(side*14,21,5,4,'#740f25');
      });
    }
    function ingot(big){
      path('M-96 -26C-104 -57 -48 -41 0 -38C48 -41 104 -57 96 -26Q71 49 0 48Q-71 49 -96 -26Z',
        gradient(-44,15,'#ffce35','#a43b00','#ffaf12'),'#fff69b',4);
      oval(0,-17,56,39,gradient(-56,-7,'#fffeb2','#ffdd27','#ff9400','#d96600'),'#ffdf50',3);
      path('M-96 -32Q-93 -48 -82 -31Q0 18 82 -31Q93 -48 96 -32L67 26C56 54 -56 54 -67 26Z',
        gradient(-37,48,'#fff9a0','#fff039','#ffb502','#ed6b03','#ffd13b'),'#ffdf50',3);
      path('M-89 -33Q0 24 89 -33M-35 -40Q-24 -50 -6 -50',null,'#ffffd9',6);
      if(!big)return;
      path('M-74 -14L-59 18Q-54 28 -39 29L-51 -4ZM54 -4L43 27L51 24L66 -10Z','#fffda658');
      oval(0,21,18,17,'#bf4b00','#ffe878',3);
      oval(0,20,14,13,'#ffce24');
      path('M-5 15H5V25H-5Z','#ce6100','#fff5a3',2);
      star(-65,-20,14+9*sin(t*6),'#fff');star(41,-42,12-7*sin(t*6),'#fff');
    }
    // Draw the 福 character as strokes so the plaque reads identically on small devices.
    function fortune(big){
      path('M0 -80L80 0L0 80L-80 0Z',gradient(-71,72,'#ff6228','#e51622','#aa0225'),'#ffde66',5);
      path('M0 -72L72 0L0 72L-72 0Z',null,'#ffae39',2);
      if(big){
        for(let i=0;i<4;i++)draw(0,0,1,i*PI/2,()=>{
          path('M-18 -47L-11 -54L-6 -49L-12 -43M18 -47L11 -54L6 -49L12 -43M0 -65L6 -59L0 -53L-6 -59Z',
            null,'#ffe667',2.4);
        });
        draw(0,80,1,.18*sin(5*t),()=>{
          path('M0 0V12M-3 14L-5 29M0 14V31M3 14L5 29',null,'#ff3425',3);
          oval(0,11,5,5,'#ffbb24',gold,2);
        });
      }
      const strokes='M-25 -27L-19 -21M-35 -13H-14Q-22 1 -38 10M-24 3V29M-21 2L-13 10M-6 -27H29M-2 -17H25V-6H-2Z M-5 3H30V28H-5ZM-4 15H29M12 4V26';
      c.translate(-1,2);path(strokes,null,'#a0120c',8);
      c.translate(0,-2);path(strokes,null,gradient(-30,30,'#ffda5c','#fff9ae','#ffbd1f'),6.3);
    }
    function cracker(){
      const foil=c.createLinearGradient(-12,0,12,0);
      foil.addColorStop(0,'#ad1529');foil.addColorStop(.32,'#ff6b3a');
      foil.addColorStop(.56,'#ff2915');foil.addColorStop(1,'#960623');
      path('M0 -15V1',null,'#ffcf48',3);
      path('M-12 0Q0 -4 12 0V44Q0 48 -12 44Z',foil,'#ff9839',1.6);
      path('M-11 5Q0 8 11 5M-11 38Q0 41 11 38',null,'#ffe55c',5);
      path('M-7 22L0 14L7 22L0 30Z','#ffdc58');
      oval(0,44,12,3,'#92222d','#ffbd46',1.5);
    }
    function crackers(){
      const tick=Math.max(0,t-.54)*2.75;
      draw(X,Y,R/96*ease(t/.45),.09*sin(t*7),()=>{
        path('M0 -50C-81 -72 -31 -106 0 -57C31 -106 81 -72 0 -50M0 -56Q-38 -52 -52 -22M0 -56Q38 -52 52 -22',
          null,'#ff3f1e',9);
        path('M0 -50C-81 -72 -31 -106 0 -57C31 -106 81 -72 0 -50',null,'#ffce4c',2);
        draw(0,-55,.32,0,()=>fortune(false));
        path('M0 -31V54',null,'#ffbd39',5);
        for(let i=3;i>=0;i--)for(const side of [-1,1]){
          const progress=clamp(tick-(3-i)*2-(side>0?1:0)),y=i*27-28;
          draw(side*10,y,1,-side*(.88+.13*sin(t*9+i)),cracker);
          if(progress>0&&progress<1){
            draw(side*47,y+27,1,0,()=>{
              c.globalAlpha=1-progress;
              wash(0,0,60,'#ffb026ce');
              star(0,0,42*(1-progress),'#fffbd3');
              for(let j=0;j<13;j++){
                const a=tau*j/13,r=(34+dots[j].v*40)*ease(progress);
                draw(r*cos(a),r*sin(a)*.65-15*progress,1,a+progress*2,()=>{
                  path('M-7 -2H7V2H-7Z',j%2?'#ff4b25':'#ffdc4c');
                });
              }
            });
          }
        }
      });
    }
    function springFestival(){
      if(ambient||variant===3){
        const count=compact?12:light?17:27;
        const unit=compact ? .84 : Math.min(1.28,Math.max(.7,w/950));
        for(let i=0;i<count;i++){
          const p=dots[i],q=(p.v+t*(ambient ? .18+.13*p.u : .44+.23*p.u))%1;
          const x=w*(i+.5)/count+unit*18*sin(3*t+p.a),y=q*(h+64)-32;
          const s=(.65+.57*p.u)*unit*(ambient ? .78 : 1);
          // Keep the middle of the backdrop open for the ribbon, and the emote caption clear.
          let visibility=coverage(x,y)*(ambient ? clamp((Math.abs(x-X)/w-.22)*10) : clamp(Math.hypot(x-X,y-Y)/R-.84));
          if(mode==='emote'&&Math.abs(x-X)<200)visibility*=clamp((Math.abs(y-Y-1.12*R-19)-28)/32);
          if(visibility<.03)continue;
          c.globalAlpha=.93*visibility;
          draw(x,y,s,.45*sin(t*4+p.a),()=>{
            if(variant===2)draw(0,0,.74,0,bell);
            if(variant===3)draw(0,0,.22,0,()=>ingot(false));
            if(variant===4)draw(0,0,.25,0,()=>fortune(false));
            if(variant===5)for(const side of [-1,1])draw(side*3,-11,.55,-side*.52,cracker);
          });
          star(x+16*s,y-14*s,s*(4+3*sin(t*8+i)),gold);
        }
        c.globalAlpha=1;
        if(ambient)return;
      }
      wash(X,Y,R*1.57,'#ff932078');
      draw(0,-R*.09,1,0,()=>orbit(24,R*1.26));
      if(variant===2)lion();
      if(variant===3)draw(X,Y+R*(.08*sin(t*5)-1.8*(1-ease(t/.8))),R/79,.13*sin(t*3),()=>ingot(true));
      if(variant===4)draw(X,Y-R*.17,R/92*ease(t/.64),.1*sin(t*4),()=>{
        c.scale(.22+.78*ease((t-.22)/.62),1);
        fortune(true);
      });
      if(variant===5)crackers();
    }
    const scenes={
      flowers:[shower,wreath],maple:[shower,wreath],lantern:[shower,reveal],
      snow:[shower,reveal],gift:[shower,reveal],moon:[night,night],river:[river,river],
      halloween:[shower,pumpkin],easter:[shower,hatch],quiet:[shower,candle]
    };
    // For the other large occasions: gift / lantern / floral displays and a second shooting-star scene.
    function festivalBloom(){
      const boxes=item.id==='thanks'||item.id==='valentine';
      const lanterns=item.id==='eve'||item.id==='lantern';
      const n=ambient?20:10,unit=Math.max(.72,Math.min(1.25,w/900));
      for(let i=0;i<n;i++){
        const p=dots[i],q=(p.v+t*.23)%1,a=i*tau/n+t*.28;
        const x=ambient?w*(i+.5)/n+24*sin(t+i):X+R*cos(a)*1.05;
        const y=ambient?(lanterns?1-q:q)*(h+60)-30:Y+R*sin(a)*.79;
        c.globalAlpha=ambient?coverage(x,y)*clamp(5*(1-q)):ease(t*2-p.v);
        draw(x,y,ambient?unit*(p.u+.46):R*.009,.18*sin(3*t+i),()=>{
          if(lanterns)lantern(false);
          else if(boxes)parcel(i%2?accent:'#f0414c');
          else flower(i%2?gold:accent);
        });
      }
      c.globalAlpha=1;
      if(!ambient){
        wash(X,Y,R,'#ffb64975');
        orbit(18,1.34*R);
        emblem(X,Y,R*1.12*ease(t/.8));
      }
    }
    function wishes(){
      const unit=compact ? .34 : Math.min(1.3,Math.max(.68,w/930));
      for(let i=0;i<24;i++){
        const p=dots[i],q=(p.v+t*(.26+.3*p.u))%1;
        const x=w*(p.u+.28-.5*q),y=(h+120)*q-40,s=(4+p.v*11)*unit;
        c.globalAlpha=coverage(x,y)*clamp(q*8)*clamp((1-q)*7);
        draw(x,y,s,.47,()=>{
          path('M-.11 0L0 -8L.11 0Z',gradient(-8,0,gold+'00',gold));
          star(0,0,1.25,'#fffee6');
        });
      }
      c.globalAlpha=1;
      if(ambient)return;
      draw(X,Y,R/100*ease(t/.72),.07*sin(t*3),()=>{
        wash(0,0,142,accent+'99');
        const heart=item.id==='valentine';
        const d=heart?'M0 84C-180 -30 -52 -128 0 -56C52 -128 180 -30 0 84Z':
          'M0 -92L26 -30L92 -26L43 17L56 84L0 49L-56 84L-43 17L-92 -26L-26 -30Z';
        path(d,gradient(-90,85,'#ffffed',gold,heart?'#e51d59':'#fc8211'),gold,3);
        draw(0,0,.86,0,()=>path(d,gradient(-70,72,accent,heart?'#b30c49':'#924526'),'#fff4b9',1.8));
        emblem(0,heart?-3:0,heart?88:75);
      });
      orbit(20,R*1.32);
    }
    function extra(){
      if(item.id==='spring'){springFestival();return}
      if(FestivalArt.draw(item.id,variant,{c,w,h,X,Y,R,t,ambient,compact,gold,dots,draw,path,oval,wash,
        gradient,star,orbit,coverage,clamp,ease}))return;
      if(variant===2)festivalBloom();else wishes();
    }
    const render=variant>=2?extra:ambient?shower:scenes[scene]?.[variant]||shower;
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
      if(!ambient)glow();
      render();
      // Keep names and controls readable during a wide sweep, even on a narrow phone.
      if(!compact&&!ambient)for(const r of clearZones)c.clearRect(r.left-2,r.top-2,r.width+4,r.height+4);
    }
    frame(start);
    return()=>{cancelAnimationFrame(frameId);root.remove()};
  }
  return{play};
})();
