// Draw in a 100-unit radius. The same shapes are used on the table and in the miniature previews.
const FestivalArt=(()=>{
  const {sin,cos,PI,min,max}=Math,sides=[-1,1];
  const festivals=['dragon','midautumn','halloween','christmas'];
  function paint(id,variant,{c,w,h,X,Y,R,t,ambient,compact,gold,dots,draw,path,oval,wash,gradient,star,orbit,coverage,clamp,ease}){
    if((variant!==2&&variant!==3)||!festivals.includes(id))return false;
    const second=variant===3,cream='#fff2bc',amber='#ffc04a',ink='#45203c';
    function mirror(fn){for(const sign of sides){c.save();c.scale(sign,1);fn(sign);c.restore()}}
    function spark(){
      path('M0 -16L4 -5L16 -5L7 3L10 15L0 8L-10 15L-7 3L-16 -5L-4 -5Z',amber,cream,1.6);
      path('M0 -13V0L-12 -4L-3 -4Z','#fff6ae');
    }
    function leaf(){
      path('M0 19C-4 8 -16 0 -3 -21C7 -12 16 5 0 19Z','#39aa7c','#dbffad',1.3);
      path('M0 24Q2 9 -2 -15M0 10L-5 3M0 3L4 -5',null,'#dcffc1',1.3);
    }
    function blossom(){
      for(let j=0;j<4;j++)draw(0,0,1,j*PI/2,()=>{
        path('M0 1Q-13 -14 0 -16Q13 -14 0 1Z','#ffc344','#fff3b3',1.2);
      });
      oval(0,0,3.6,3.6,'#ad491e',cream,1);
    }
    function moon(){
      path('M5 -16A17 17 0 1 0 17 6A14 14 0 0 1 5 -16Z','#ffcc52',cream,1.6);
      star(10,-8,6,cream);
    }
    function bauble(color){
      path('M-3 -12V-17H3V-12M0 -17V-21',amber,cream,1.6);
      oval(0,0,13,13,color,cream,1.6);oval(-4,-5,3,3,'#ffffffac');
      path('M-11 5Q0 9 11 5',null,gold,2.3);
    }
    function fortune(){
      path('M0 -23L23 0L0 23L-23 0Z','#c82434',amber,1.5);
      // Hand-lettered 福.
      path('M-7 -10L-5 -8M-11 -5H-5L-12 3M-8 0V10M-8 0L-4 4M-2 -10H8M-1 -7H7V-3H-1ZM-2 0H9V9H-2ZM3 0V9M-2 4H9',null,'#ffe689',1.8);
    }
    function rice(big){
      const shell='M-45 16L-11 -40Q0 -56 12 -40L46 16Q55 35 32 37H-32Q-55 35 -45 16Z';
      path(shell,big?gradient(-43,41,'#eaff8a','#54c179','#087161'):'#66bb77','#d7ffb5',2.4);
      if(big){
        path('M-33 -2L-10 -39Q0 -53 10 -39L33 -2L-3 16Z','#fffae1');
        path('M-9 -29L-6 -32M0 -39L4 -34M11 -29L14 -26',null,'#efd39a',3.2);
        for(const s of sides){oval(s*12,-12,2.8,4,ink);oval(s*18,-7,4,2.5,'#ff9790')}
        path('M-4 -8Q0 -2 4 -8',null,ink,2.3);
      }
      path('M-35 -3Q-16 9 38 34L-32 36Q-54 35 -44 15Z','#219665','#b6ee82',1.5);
      path('M-24 31Q8 14 34 -3L46 19Q51 33 31 36H-31Z','#137661','#a9ed83',1.5);
      path('M-42 12Q0 38 43 12M-7 24L-14 36M5 25L12 37',null,amber,3.8);
      if(big)path('M0 24C-22 4 -27 32 0 24C22 4 27 32 0 24Z',null,cream,3.2);
    }
    function dumplings(){
      oval(0,51,109,32,'#156057',cream,3);oval(0,46,111,30,'#5ab396','#e7ffde',4);
      oval(0,46,98,23,'#194d47','#d0ee83',2);
      for(const s of sides)draw(57*s,13+3*sin(t*4+s),.93,s*.34,()=>rice(false));
      draw(0,10+2*cos(t*4),1.45,0,()=>rice(true));
      for(let j=-1;j<=1;j++){
        const q=(t*.84+j*.18+1)%1;
        draw(j*24,-48-q*31,1,.18*sin(t*5+j),()=>{
          c.globalAlpha=sin(q*PI)*.7;
          path('M0 1C-14 -15 12 -16 0 -34',null,'#fff8d9',3.4);
        });
      }
    }
    function sachet(){
      draw(0,-99,1,.13*sin(t*3),()=>{
        path('M0 60C-41 -16 41 -16 0 60M-27 52L0 26L27 52',null,'#e7513d',4);
        mirror(()=>{for(let i=0;i<3;i++)draw(16+i*8,55+i*5,1.37,.24+i*.48+.08*sin(t*4),leaf)});
        draw(0,147,1,.22*sin(t*4),()=>{
          path('M0 0V16M-3 18L-8 43H8L3 18Z','#e64439','#ff8240',2);
          path('M0 20V43',null,amber,2);oval(0,14,6,6,'#18c8a2',amber,2);
        });
        path('M-31 47Q0 55 31 47L27 63C52 83 72 114 46 136Q0 164 -46 136C-72 114 -52 83 -27 63Z',
          gradient(45,150,'#39d8aa','#107c79','#093e58'),cream,3);
        path('M-29 62Q0 68 29 62M-48 127Q0 154 48 127',null,amber,4);
        for(let j=-2;j<=2;j++)draw(0,122,1,j*.52,()=>{
          path('M0 0Q-21 -18 0 -43Q21 -18 0 0Z',j?'#f95168':'#ff9b7f',cream,2.4);
        });
        path('M0 65C-40 39 -35 82 0 65C36 39 40 82 0 65M0 65L-22 86M0 65L23 86',null,'#ff493e',4);
        oval(0,64,6,6,amber,cream,1.7);
      });
    }
    function rabbit(){
      const lift=(1-cos(t*8))*.5;
      wash(0,-8,138,'#ffc564a0');
      oval(0,-7,88,88,gradient(-95,75,'#fff2ae','#ffc95f','#f58b36'),cream,2);
      oval(0,74,92,13,'#ffeaaa');
      const fur=gradient(-49,68,'#fffefa','#fff2e2','#c7dcee');
      oval(-71,46,13,13,fur);oval(-34,34,41,42,fur,'#c08a84',2);
      draw(-29,-17-lift*8,1,.1-.15*lift,()=>{
        for(const s of sides)draw(s*17,-39,1,s*.29-.13,()=>{
          oval(0,0,12,36,fur,'#c08a84',2);oval(0,0,6,27,'#ffb3b2');
        });
        oval(0,0,43,36,fur,'#c08a84',2);
        for(const s of sides){oval(7+s*16,-3,3.6,5,ink);oval(7+s*23,3,6,3.3,'#ffb4af')}
        path('M4 1H10L7 4ZM7 4Q2 10 0 6M7 4Q10 10 14 6',null,'#803c53',2);
      });
      oval(37,34,45,12,'#2f6d71','#c6ffdf',3);
      // Keep the paw anchored at the shoulder as the pestle rises.
      const angle=.22+.16*lift,dx=49-9*cos(angle)+34*sin(angle),dy=19-40*lift-9*sin(angle)-34*cos(angle);
      draw(-14,21,1,Math.atan2(dy,dx),()=>{
        const half=Math.hypot(dx,dy)/2;
        oval(half,0,half+4,10,fur,'#c08a84',1.6);
      });
      draw(35,40-40*lift,1,angle,()=>{
        path('M-10 -1V-20L-6 -27V-61Q0 -70 6 -61V-27L10 -20V-1Z',gradient(-62,0,'#ffe8ae','#a8582e'),ink,2);
        oval(-9,-34,12,9,fur,'#c08a84',1.8);
      });
      path('M-8 34Q37 50 82 34Q77 81 38 81Q-2 81 -8 34Z',gradient(34,81,'#a7f6cc','#1d817c'),'#e7ffda',2.5);
      path('M-3 48Q36 63 77 48',null,cream,3);
      for(const s of sides)star(38+s*(14+19*lift),19-14*lift,10*(1-lift),'#fffdea');
    }
    function cake(){
      oval(0,46,105,35,'#297177',cream,3);oval(0,44,97,30,'#143b42','#81dabd',2);
      draw(0,-11+sin(t*3)*3,1,0,()=>{
        c.scale(1,.75);
        path('M-93 0H93V35H-93Z',gradient(0,35,'#ac4814','#de7321'));
        for(const z of [34,0]){
          const wall=z?'#b04e16':'#fac05c';
          for(let j=0;j<12;j++)draw(0,z,1,j*PI/6,()=>{
            path('M-21 -71Q-22 -100 0 -94Q22 -100 21 -71L0 -56Z',wall,'#9e4414',3);
          });
          oval(0,z,77,77,wall);
        }
        oval(0,0,74,74,gradient(-70,70,'#ffdc7b','#e7892a'),'#9e4414',3);
        oval(0,0,67,67,null,cream,2.7);
        for(let j=0;j<8;j++)draw(0,0,1,j*PI/4+.08*sin(t*3),()=>{
          path('M0 -14Q-34 -43 0 -60Q34 -43 0 -14Z','#fcbb4e','#b55516',4);
          path('M0 -27V-47',null,'#fff4a1',4);
        });
        oval(0,0,19,19,'#ae4a16',cream,2.5);blossom();
      });
      for(const s of sides){
        draw(s*81,46,.94,s*1.3,leaf);draw(s*63,49+sin(t*4+s)*3,1.13,t*.54,blossom);
      }
    }
    function bat(){
      mirror(()=>{
        c.scale(1,.74+.42*sin(t*13));
        path('M0 -4Q18 -35 44 -25Q29 -15 40 7Q25 -3 22 13Q12 5 7 18L0 10Z',
          '#361050','#dd99ff',1.8);
        path('M3 -3Q22 -23 38 -24M4 -1Q18 -13 22 11',null,'#8e48b2',1.5);
      });
      path('M-12 -22L-4 -13H4L12 -22V0Q12 13 0 15Q-12 13 -12 0Z','#210d3b','#de9fff',1.6);
      for(const s of sides)oval(5*s,-4,2.4,3,'#ffcb5a');
      path('M-5 2H5L3 7L1 4H-1L-3 7Z','#fff6c8');
    }
    function hat(){
      draw(0,4*sin(t*3),1,.12*sin(t*3),()=>{
        oval(0,49,101,27,gradient(20,75,'#a15edd','#381854','#201338'),'#d89afa',3);
        path('M-65 43Q-27 -7 -26 -66Q-25 -99 9 -86L68 -54Q37 -62 21 -41L61 43Q0 68 -65 43Z',
          gradient(-87,52,'#ba87ed','#643295','#361b63'),'#d5adff',3);
        path('M-57 30Q1 50 55 30L42 3Q0 18 -44 3Z','#f36632','#ffae52',2.5);
        path('M-17 6H17V36H-17Z','#4b274d',amber,6);
        path('M-18 20H2M67 -53V-29',null,cream,3);
        draw(67,-25,1,sin(t*4)*.33,spark);
        star(-12,-39,14,cream);star(6,-21,6,gold);
      });
      for(let j=0;j<9;j++){
        const q=(dots[j].v+t*.51)%1;
        draw((j%2?1:-1)*(64+35*q),49-147*q,.65*sin(q*PI),q*4,spark);
      }
    }
    function bats(){
      wash(0,0,139,'#ba75fabe');
      oval(0,0,84,84,gradient(-85,84,'#fff3ab','#fc933c','#bd405f'),cream,2);
      for(let i=0;i<4;i++){
        const p=dots[i];
        const q=(p.v+t*.59)%1;
        draw(q*283-142,p.u*130-92+sin(9*q)*10,.53*sin(PI*q),-.16,bat);
      }
      draw(15*sin(t*3),17+sin(t*6)*10,2.13,.17*cos(t*3),bat);
    }
    function tree(){
      oval(0,76,80,10,'#c9f8ff');
      path('M-11 50H11V78H-11Z','#853e2e',cream,2);
      for(let i=2;i>=0;i--)draw(0,-62+i*35,.72+i*.21,0,()=>{
        path('M0 -18Q27 22 64 40Q0 65 -64 40Q-25 21 0 -18Z',
          gradient(-16,58,'#5ce6ae','#00856e','#105260'),'#b2f6d7',2);
        path('M-56 36Q-20 50 42 23',null,amber,2.4);
        for(let j=-1;j<=1;j++){
          const x=j*35,y=35-j*6-j*j*4;
          const glow=.58+.42*sin(7*t+i-j);
          wash(x,y,21*glow,'#fff8bfcc');
          draw(x,y,.55,.12*sin(t*4+i+j),()=>bauble(['#e83344','#ffc038','#56a5ff'][(i+j+1)%3]));
        }
      });
      wash(0,-79,44,'#ffe17dcc');draw(0,-79,1.27+.08*cos(t*7),0,spark);
    }
    function snowman(){
      const snow=gradient(-56,83,'#e3faff','#fffef2','#acd5f6');
      oval(0,76,80,10,'#b0e1fa');
      path('M-39 29L-86 -5M-74 3L-75 -12',null,'#b5754b',6);
      draw(39,21,1,.2*sin(t*5),()=>{
        path('M0 0L42 -29M31 -20L29 -39',null,'#b5754b',6);
        draw(43,-8,1.28,.08*cos(t*5),fortune);
      });
      oval(0,35,53,46,snow,'#ecffff',2);
      for(const y of [28,49])oval(0,y,4,4,ink);
      oval(0,-26,42,38,snow,'#ecffff',2);
      for(const s of sides){oval(15*s,-29,4,5,ink);oval(24*s,-17,7,4,'#ffb4be')}
      path('M-3 -26L20 -20L-3 -16Z','#f58020','#e96029',1);
      path('M-11 -11Q0 -4 10 -11',null,ink,2.4);
      path('M-37 -2Q0 9 35 -2Q42 4 36 14Q0 26 -39 14Q-43 7 -37 -2Z','#df2840','#ff8e72',2);
      draw(-19,9,1,.21+.13*sin(t*4),()=>{
        path('M-9 0H9V41H-9Z','#c51d37');path('M-9 30H9M-9 36H9',null,amber,3);
      });
      draw(0,-55,1,-.15,()=>{
        path('M-40 0Q-35 -55 19 -39L57 -19Q37 -24 37 0Z',gradient(-43,1,'#ff8056','#bc0d37'),cream,2);
        oval(54,-20,11,11,'#fff9e7');
        path('M-40 -6H40Q50 2 40 10H-40Q-50 2 -40 -6Z','#fffdf5','#cce0fa',2);
      });
    }
    // Ambient mode has no centre or radius. Keep the small silhouettes clear of seats and controls.
    const pair={dragon:[dumplings,sachet],midautumn:[rabbit,cake],halloween:[hat,bats],christmas:[tree,snowman]}[id];
    if(ambient){
      const item={dragon:[()=>draw(0,0,.36,0,()=>rice(false)),leaf],midautumn:[moon,blossom],
        halloween:[spark,()=>draw(0,0,.51,0,bat)],christmas:[()=>bauble('#db3345'),fortune]}[id][+second];
      const count=min(22,dots.length),unit=max(.65,min(1,w/880));
      for(let i=0;i<count;i++){
        const p=dots[i],q=(p.v+t*(.18+p.u*.13))%1;
        const x=(i+.5)*w/count+sin(t*2+p.a)*31*unit,y=q*(h+48)-24;
        const opacity=coverage(x,y)*clamp(min(q,1-q)*9);
        if(opacity<.04)continue;
        c.globalAlpha=opacity;draw(x,y,unit*(.65+p.u*.47),.36*sin(t*3+i),item);
      }
      c.globalAlpha=1;
    }else{
      const entry=ease(t/.58);
      orbit(compact?13:23,R*1.33*entry);
      draw(X,Y,R*.01*entry,0,()=>{
        wash(0,0,131,id==='halloween'?'#945aff75':'#ffda6e48');
        pair[+second]();
      });
    }
    return true;
  }
  return{draw:paint};
})();
