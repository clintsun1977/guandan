// At the table and in the picker, each motif fits a box from -50 to 50.
// Static path strings let the table renderer reuse its Path2D cache.
const NatureCharms=(()=>{
  const pi=Math.PI,turn=2*pi,sides=[-1,1];
  const ivory='#fff5cf',pearl='#ecffff',light='#daf9ad',honey='#ffd872',blush='#ffe6eb';
  function draw(id,{c,path,oval,gradient:g,draw:at,t}){
    function mirror(fn){
      for(const s of sides){c.save();c.scale(s,1);fn(s);c.restore()}
    }
    function glow(x,y,r,...colors){
      const f=c.createRadialGradient(x,y,0,x,y,r);
      colors.forEach((color,i)=>f.addColorStop(i/(colors.length-1),color));
      return f;
    }
    function leaf(){
      path('M0 1C-18 -8 -17 -30 4 -44C17 -28 18 -10 0 1Z',g(-44,0,'#e7ff90','#66ca66','#127d64'),light,1.7);
      path('M0 1Q4 -20 4 -44Q26 -18 0 1Z','#095f593b');
      path('M0 0Q-1 -18 3 -38M0 -9L-7 -19M0 -15L8 -24M1 -23L-4 -29',null,light,1.6);
      path('M-10 -21Q-9 -30 1 -38Q-6 -27 -10 -21','#f5ffbb');
    }
    function heart(orange){
      const edge='M0 42C-12 32 -44 12 -44 -13C-44 -37 -19 -47 0 -25C17 -46 44 -39 44 -12C44 9 13 32 0 42Z';
      path(edge,orange?glow(-12,-20,63,'#ffdd8b','#ff9e40','#c84a12'):
        glow(-14,-20,64,'#ffb2aa','#ff4f78','#a6175b'),ivory,2.6);
      path('M-37 -9Q-35 -33 -16 -29Q-30 -23 -37 -9M6 -21Q19 -36 31 -24Q20 -27 6 -21','#fff8ecde');
      path('M-36 5Q-18 27 0 34Q29 16 41 -8Q36 10 0 39Q-29 18 -36 5',orange?'#ffb045':'#ff7b8c');
    }
    function flower(red){
      const n=red?5:13;
      for(let k=0;k<n;k++)at(0,0,1,k*turn/n,()=>{
        if(red){
          path('M0 1C-17 -2 -37 -19 -22 -37Q-18 -44 -10 -42Q-4 -49 2 -45Q15 -47 22 -37C35 -24 16 -2 0 1Z',
            g(-44,0,'#ff6b58','#e62338','#690f35'),'#ffc0ab',1.7);
          path('M-12 -35L-4 -12M2 -36L0 -11M14 -32L5 -11',null,'#8a133366',1.6);
        }else{
          path('M0 1C-21 -31 -7 -49 0 -46C10 -48 19 -28 0 1Z',
            g(-46,0,ivory,'#ffbc29','#cf520c'),ivory,1.5);
          path('M-1 -6Q-7 -23 -2 -39L2 -7','#ff8a1666');
        }
      });
      if(!red)for(let j=0;j<n;j++)at(0,0,.65,(j+.5)*turn/n,()=>{
        path('M0 -7Q-20 -38 0 -45Q17 -33 0 -7',g(-45,-6,'#fffda8','#ffad0a','#f5610e'),ivory,1.5);
      });
      oval(0,0,15,15,red?'#31263a':glow(-5,-5,19,'#fff085','#ff9010','#a13b0f'),red?'#5d1023':ivory,1.8);
      for(let j=0;j<11;j++)at(0,0,1,j*turn/11,()=>oval(0,-11,1.4,1.9,red?'#cbb6a2':ivory));
      oval(-2,-3,6,5,red?'#534555':'#ffda49');
    }
    function sun(arctic){
      const rim=arctic?pearl:ivory;
      for(let j=0;j<16;j++)at(0,0,j%2 ? .84 : 1,turn*j/16,()=>{
        path('M-5 -32L0 -49L5 -32L0 -28Z',g(-49,-28,rim,arctic?'#a3eaff':'#ffae13','#ff811a'),rim,1.6);
      });
      oval(0,0,28,28,glow(-8,-13,40,ivory,'#ffe141','#fb760f'),rim,2.8);
      path('M-22 -5Q-17 -26 2 -23Q-11 -20 -22 -5','#ffffee');
      if(arctic){
        path('M-43 6L-31 -3L-18 4L0 -10L19 5L25 -1L44 6L26 18H-26Z',g(-11,19,pearl,'#a8e7ff','#4279c5'),pearl,2);
        path('M-46 11Q-28 6 -5 12T46 11Q32 27 -2 28Q-29 26 -46 11',g(10,29,'#4ad6e1','#173880'),pearl,2);
        path('M-19 16H20M-8 21H8',null,ivory,2.3);
      }else{
        path('M-18 6Q0 29 21 2Q11 28 -10 20Z','#ffae19');
      }
    }
    function dove(){
      path('M-14 16Q-16 -10 -35 -31Q-18 -35 0 -12Q6 -5 6 11Z',g(-31,16,pearl,'#79b7ce'),pearl,2.2);
      path('M-9 17L-39 28Q-46 29 -46 24L-34 13L-46 3Q-48 -3 -41 -1L-17 4C-8 -2 5 9 13 -7C18 -18 28 -19 34 -11C37 -7 32 -2 30 5C23 32 0 29 -9 17Z',
        g(-14,25,'#fffdf8','#eefcff','#83b0ce'),pearl,2);
      path('M-13 10C-10 -10 -31 -21 -20 -43Q-8 -25 11 -24Q21 -16 13 -2Q1 17 -13 10Z',
        g(-42,12,'#fffefa','#f8fbff','#83c3db'),pearl,2);
      path('M-17 -29Q-9 -18 9 -17M-13 -18Q-5 -10 8 -10M-9 -8Q-4 -3 2 -4',null,'#86b3cc',2);
      oval(27,-10,2.3,2.3,'#253754');
      path('M33 -10L43 -6L34 -4Z',honey,ivory,1);
      path('M31 -25Q44 -12 40 8',null,light,2);
      at(37,-17,.34,.57,leaf);at(39,-9,.3,-1.1,leaf);at(41,-7,.26,.52,leaf);
    }
    switch(id){
      case 'qingming':
        path('M-19 46Q11 7 8 -30',null,light,4);
        for(const [x,y,a,s] of [[7,-15,.21,.78],[6,-3,-.95,1],[0,12,1.04,1.06],[-5,23,-.94,1.12],[-12,34,1.29,1]])
          at(x,y,s,a,leaf);
        break;
      case 'arbor':
        path('M0 33Q-12 8 7 -17',null,'#4d9254',9);
        path('M-2 33Q-14 8 7 -17',null,light,5);
        at(-4,6,1.24,-1.01,leaf);at(0,-6,1.3,.78,leaf);
        path('M-40 40Q-36 31 -22 30Q-8 17 9 25Q19 20 29 32Q40 34 39 41Q0 53 -40 40Z',
          g(22,46,'#fbd387','#ab5b32','#65344a'),ivory,2);
        for(const x of [-22,-10,4,17])oval(x,33+Math.sin(x)*4,3,2,'#ffdb90');
        break;
      case 'truth':heart(true);break;
      case 'qixi':
        path('M-45 10Q-50 -19 23 -30',null,honey,2.8);
        at(-13,-11,.77,-.26,()=>heart(false));
        at(18,15,.69,.21,()=>heart(false));
        path('M-45 10Q-52 26 -41 33Q-26 41 12 18Q42 -3 44 -18Q48 -33 23 -30',null,honey,2.8);
        oval(-33,34,4,4,ivory);oval(43,-13,3,3,ivory);
        break;
      case 'ghost':
        path('M-46 20Q0 -8 46 20Q44 37 0 40Q-38 39 -46 20Z',g(4,39,'#bbf3bb','#357d7b','#204458'),light,1.6);
        for(const [angle,len] of [[0,1.13],[.56,1.07],[1.05,.99],[1.49,.88],[.85,.77],[0,.7]]){
          for(const s of angle?sides:[1])at(0,22,len,s*angle,()=>{
            path('M0 2C-19 -8 -17 -25 0 -52C18 -25 17 -7 0 2Z',g(-51,0,blush,'#ec95c7','#934898'),blush,1.9);
            path('M0 -3Q-7 -25 0 -42Q6 -23 0 -3','#fff4e966');
          });
        }
        oval(0,22,15,4.6,honey,ivory,1.5);
        break;
      case 'remember':flower(true);break;
      case 'double9':flower(false);break;
      case 'indigenous':sun(false);break;
      case 'nunavut':sun(true);break;
      case 'victory':case 'friday':dove();break;
      case 'peace':
        oval(0,37,36,10,g(26,48,ivory,'#b18a55','#5c473d'),ivory,2);
        path('M-20 -5H20V34Q0 43 -20 34Z',g(-7,38,'#fffdf0','#e4d5b8','#ae9670'),ivory,1.7);
        path('M-15 -3V30M-9 -2V9',null,'#fff9f2',4);
        oval(0,-5,20,5.6,'#efd191',ivory,2);
        path('M0 -5Q-2 -10 1 -16',null,'#763819',2.8);
        at(0,-11,1,.075*Math.sin(t*4),()=>{
          path('M0 0C-24 -7 0 -20 2 -37C16 -15 16 -3 0 0',g(-37,0,ivory,'#ffb32a','#e66521'),ivory,1.8);
          path('M0 -1Q-9 -3 1 -22Q12 -3 0 -1','#fff9d3');
        });
        break;
      case 'patrick':
        path('M0 0Q-9 29 13 45',null,light,7);
        path('M0 0Q-9 29 13 45',null,'#399451',3);
        for(const angle of [0,1.94,-1.94])at(0,-4,.95,angle,()=>{
          path('M0 6C-51 -25 -17 -62 0 -38C23 -61 45 -26 0 6Z',g(-45,6,'#c7ff67','#46cb51','#057f4f'),light,2.2);
          path('M0 -33L0 5Q-32 -14 -16 -39Q-4 -40 0 -33','#ebffac3b');
          path('M-14 -31Q-7 -20 0 -9L15 -30M0 -33V4',null,'#dbff99',1.8);
        });
        oval(0,-2,5,5,honey,ivory,1.6);
        break;
      case 'women':
        path('M0 44Q-8 27 1 -19',null,light,6);
        at(-2,43,1.32,.8,leaf);at(-2,42,1.16,-.91,leaf);
        path('M-31 -40Q-21 -42 -15 -37Q-4 -55 11 -38L23 -42Q40 -37 26 -8Q23 10 -3 10Q-36 7 -31 -40',
          g(-45,12,'#ff878c','#ed2c59','#a11562'),blush,2.4);
        path('M-28 -40Q0 -38 19 2Q-21 22 -29 -20Z',g(-40,10,'#ffd3c2','#ff6280','#bb2063'),blush,1.5);
        path('M30 -41Q2 -30 -9 8Q31 15 30 -41Z',g(-41,10,'#ffd6d3','#ff708f','#db2056'),blush,1.8);
        path('M-24 -33Q-15 -9 -10 -5Q-21 -9 -24 -33',ivory);
        break;
      case 'mother':
        for(const a of [-1,-.5,0,.5,1])at(0,12,1.34,a,leaf);
        path('M-37 -12L-8 45H9L37 -12L1 0Z',g(-13,45,ivory,'#f3ad7d','#9d4254'),ivory,2);
        path('M-20 -6L6 41L13 18L33 -6L0 9Z',ivory);
        for(const [x,y,s] of [[-24,-16,.48],[3,-24,.5],[24,-12,.45],[-6,-4,.42]]){
          at(x,y,s,0,()=>{
            for(let i=0;i<9;i++)at(0,0,1,i*2.38,()=>{
              const z=1-i*.073;
              at(0,0,z,0,()=>path('M-28 -3Q-50 -36 -27 -38Q-12 -51 -3 -44Q21 -51 19 -38Q39 -50 32 -13Q20 19 -28 -3Z',
                g(-45,0,'#ffdad8','#ff6785','#ac1a55'),blush,2.7));
            });
            oval(0,0,9,7,'#a71058',blush,2);
          });
        }
        mirror(()=>{
          path('M0 23L20 15Q25 21 20 33Z','#dd274b',blush,1.6);
          path('M2 23L17 41L15 32L23 35L10 22Z','#ff637b',blush,1.3);
        });
        oval(0,24,5,5,'#ff5974',ivory,1.5);
        break;
      case 'heritage':
        path('M-4 23V-46',null,ivory,3);
        path('M-4 -45Q9 -53 25 -41L-4 -34Z','#e94148',ivory,1.8);
        path('M-8 -38L-39 13L-8 6Z',g(-37,13,ivory,'#fffffc','#a5e9fc'),pearl,2);
        path('M-8 6L-24 -11L-30 -2L-17 8Z','#5dbed6');
        path('M1 -31Q26 -22 40 9Q20 5 1 11Z',g(-31,10,'#ffca64','#f6654d','#c52840'),ivory,2);
        path('M1 -29Q20 -6 21 6L1 11Z','#ffe0a6');
        path('M-44 17L45 13L26 34H-26Z',g(14,35,'#9b4b31','#622937','#172e4b'),ivory,2);
        path('M-36 21L34 19',null,honey,2);
        for(const x of [-17,0,17])oval(x,27,2.3,2.3,ivory);
        path('M-47 33Q-33 26 -16 34Q-1 41 13 33Q24 26 47 33Q20 34 14 40Q-4 54 -25 41Z',
          g(32,46,'#b4fcff','#3cbbd5','#145b9c'),pearl,2);
        break;
      case 'islander':
        oval(0,32,47,12,g(20,44,'#57ebec','#079ecf','#134783'),pearl,2.2);
        path('M-41 30Q-10 2 41 31Q0 43 -41 30Z',g(18,34,ivory,honey,'#f2aa52'),ivory,2);
        path('M-15 25Q6 -8 -8 -21L-1 -22Q13 -9 -3 25Z',g(-20,24,'#8f4923','#e58f50','#a24829'),ivory,2);
        path('M-2 -8L5 -6M-3 2L5 5M-8 13L0 16',null,ivory,2);
        at(-5,-14,.86,0,()=>{
          for(const a of [-.13,1.45,-1.15,2.26,-2.13])at(0,0,1,a,()=>{
            path('M0 1Q-29 -19 4 -41L2 -28L8 -29L6 -21L10 -20L0 1Z',g(-40,0,'#caff7c','#45cb73','#037161'),light,1.8);
            path('M0 0Q-10 -14 0 -33',null,light,1.6);
          });
          oval(0,4,6,6,'#9f4f2a',honey,1.6);oval(6,1,5,5,'#e38c3c',honey,1.4);
        });
        break;
      case 'bc':
        oval(21,-21,18,18,glow(15,-26,26,ivory,'#ffc447','#f67231'),ivory,2);
        path('M-47 27L-10 -43L9 -12L16 -24L47 25L0 42Z',g(-43,42,'#e9eaff','#6ebadc','#1c587c','#113d5f'),pearl,2);
        path('M-10 -42L-6 31L11 26L3 9L11 0L-10 -42M16 -24V24H44Z','#1a387762');
        path('M-10 -43L-30 -5L-17 -12L-9 0L-4 -10L10 -8ZM16 -24L6 -6L14 -9L18 1L20 -5L30 -3Z',pearl);
        path('M-47 27L-21 16L-3 26L23 16L47 25Q8 58 -47 27Z',g(16,40,'#42d3ac','#237567','#152348'),light,1.8);
        path('M-17 32Q0 41 26 26M-10 38L10 39',null,pearl,2);
        break;
      case 'youth':
        path('M-9 10Q-15 36 8 32T32 47',null,ivory,2);
        for(const [x,y,a] of [[-8,22,-.52],[4,32,1.6],[23,34,2.2]])at(x,y,1,a,()=>{
          path('M-9 -6L8 5L9 -5L-8 5Z','#ff5672',ivory,1.5);
        });
        at(0,-14,1,.32,()=>{
          path('M0 -35L37 -8L0 37L-37 -8Z',g(-36,37,'#ffe09b','#ff6d47','#b51751'),ivory,2.6);
          path('M0 -35V-8H-37ZM0 -8H37L0 37Z',g(-35,37,'#8afafb','#2eb3e0','#444a9d'));
          path('M-37 -8H37M0 -35V37M-31 -6L0 32L32 -7',null,ivory,1.8);
          path('M0 -18L10 -8L0 4L-10 -8Z',honey,ivory,1.8);
        });
        break;
      case 'earth':
        oval(0,0,45,45,glow(-12,-20,67,'#8ff8ff','#278fde','#1945a4','#281f60'),pearl,2.8);
        path('M-37 -23Q-25 -39 -10 -39L4 -37L6 -28L15 -29L20 -34L32 -23L27 -17L22 -16L17 -7L10 -1L15 8L6 4L2 -6L-6 -6L-11 4L-18 -10L-22 -7L-21 8L-32 15L-41 5L-39 -6L-28 -11L-24 -16L-30 -22Z M12 21L22 14L26 19L33 14L33 25L24 32L17 29L10 31Z M30 -6L36 -16L36 -10L33 -4Z',
          g(-38,32,'#edffba','#63db76','#24b780'),light,1.8);
        path('M-13 10Q-4 23 3 29M-32 -27Q-22 -40 2 -39M4 10L20 12M-6 -20L6 -20M18 3H34',null,'#d7fffcad',3);
        path('M-42 1Q-33 -36 8 -38Q-37 -48 -42 1','#fff9');
        break;
      case 'eastermon':
        mirror(()=>{
          at(15,-13,1,.38,()=>{
            oval(0,-14,11,25,g(-38,10,'#fffefa','#faf3f8','#deb1da'),pearl,1.9);
            oval(0,-15,5.5,19,g(-33,4,'#ed7c91','#ffbfc4'),blush,1.5);
          });
        });
        oval(0,13,37,32,glow(-9,2,48,'#fffef2','#fff6f5','#deb8da'),pearl,2.1);
        mirror(()=>{
          oval(15,11,4.8,6.5,'#41283b');
          oval(14,8,1.8,2,pearl);oval(23,21,6.7,3.7,'#fca4a7');
          path('M0 21Q4 29 8 22',null,'#8a4558',2.1);
          oval(21,38,9,7,'#fff6ec','#e4b4c2',1.5);
        });
        path('M-4 17Q0 15 4 17L0 21Z','#db7180','#8a4558',1.4);
        break;
      case 'children':
        for(const [x,y,a,colors] of [
          [-23,-8,-.4,['#d7ffff','#39cce5','#1652c2']],
          [25,-2,.39,[ivory,'#ffce23','#f56a10']],
          [3,-20,.05,[blush,'#fc5985','#b11850']]
        ]){
          at(x,y,1,a,()=>{
            const dx=-x*Math.cos(a)+(45-y)*Math.sin(a);
            c.beginPath();c.moveTo(0,26);c.quadraticCurveTo(dx-4,35,dx,x*Math.sin(a)+(45-y)*Math.cos(a));
            c.strokeStyle=ivory;c.lineWidth=1.6;c.stroke();
            path('M0 20L-5 28H5Z',colors[1],ivory,1);
            oval(0,0,21,25,glow(-7,-9,34,...colors),ivory,2);
            path('M-16 -3Q-16 -17 -3 -19Q-12 -11 -16 -3','#ffffffdf');
            oval(-4,-18,3,1.8,ivory);
          });
        }
        break;
      default:return false;
    }
    return true;
  }
  return {draw};
})();
