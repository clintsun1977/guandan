// Little keepsakes for the holiday ribbons, the emote picker and the table.
// Geometry uses a 100-unit square. Mirror the ornaments, keeping highlights on the left.
const KeepsakeCharms=(()=>{
  const cream='#fff4ca',white='#fffef7',dark='#42213e',amber='#ffbf40';
  const sides=[-1,1];
  function paint(id,{c,path,oval,gradient,draw,t}){
    function pair(fn){
      for(const side of sides){c.save();c.scale(side,1);fn(side);c.restore()}
    }
    function metal(a,b){return gradient(a,b,'#fffbd4','#ffce5b','#e78316','#ffcd55','#b85318')}
    function steel(a,b){return gradient(a,b,white,'#c5f4ff','#6593c9','#354d89')}
    function silk(a,b){return gradient(a,b,'#ff9174','#fa3945','#b10837','#770d3f')}
    function jade(a,b){return gradient(a,b,'#c0ffb0','#30cf9a','#077e7f','#104962')}
    function blue(a,b){return gradient(a,b,'#83ebff','#3085da','#4345a3','#231d66')}
    function gem(x,y,r,color){
      oval(x,y,r,r,color,cream,1.8);
      oval(x-r*.28,y-r*.35,r*.36,r*.21,white);
    }
    function eyes(x,y){
      pair(side=>{
        oval(x,y,4.2,5.7,dark);
        oval(x-side*1.3,y-2,1.7,1.7,white);
        oval(x+6,y+7,5.3,2.3,'#ff7269ae');
      });
    }
    function steam(){
      for(let i=-1;i<2;i++)draw(i*15,-25+1.5*Math.sin(3*t+i),i===0?1:.7,0,()=>{
        path('M1 1C-10 -7 7 -11 0 -23C12 -12 -4 -8 1 1Z',gradient(-24,0,'#fff9e43d',white));
      });
    }
    function bowl(){
      steam();
      path('M-23 26H23V39Q0 50 -23 39Z',blue(26,45),cream,2);
      path('M-46 -8Q-43 36 0 37Q43 36 46 -8Z',gradient(-8,38,white,'#94eeff','#258ddd','#1e2d74'),cream,2.5);
      path('M-40 3Q0 22 40 3M-35 13Q0 30 35 13',null,'#2367a9',2);
      for(let i=-3;i<=3;i++)oval(i*10,17-i*i,2,2,cream);
      oval(0,-8,46.4,15,'#c1e5ff',white,2.5);
      oval(0,-7,41,11.6,gradient(-18,6,'#8f3639','#e08162','#ffde84'),'#70609e',1.7);
      for(const [x,y,r,f] of [[-24,-9,7,amber],[-12,-12,7,'#bb1e35'],[2,-10,9,cream],[18,-14,7,'#9e1933'],
        [27,-7,6,amber],[12,-6,5,'#cd2234'],[-22,-3,5,'#991738'],[-8,-3,6,amber],[0,-2,4,cream]]){
        oval(x,y,r,r*.65,f,'#a95736',.95);
        oval(x-1,y-r*.22,r*.4,r*.15,'#ffffffc9');
      }
      path('M4 -10Q8 -23 23 -20Q16 -7 4 -10Z',jade(-21,-9),cream,1);
      path('M-37 0Q0 13 37 0',null,white,2.2);
    }
    function dumpling(){
      steam();
      path('M-46 12Q-41 2 -35 -9Q-33 -20 -24 -17Q-17 -29 -8 -23Q1 -33 10 -23Q21 -26 25 -16Q35 -16 37 -5Q46 3 48 17Q46 37 4 39Q-40 38 -46 20Z',
        gradient(-25,39,white,'#fff2bc','#ffc477','#e97947'),cream,2.7);
      path('M-43 19Q-34 -7 -16 -10Q0 -18 18 -9Q36 -3 44 20Q14 44 -30 29Z',
        gradient(-12,33,white,'#fff7db','#ffcd8c'),cream,1.8);
      pair(()=>{
        path('M9 -22Q2 -19 4 -11M25 -16Q13 -16 14 -8M36 -6Q26 -8 25 0M42 4Q35 2 34 8',null,'#de884f',2.9);
      });
      eyes(14,9);
      path('M-5 15Q0 22 5 15',null,dark,2.5);
      path('M-28 0Q-23 -7 -14 -7',null,white,4.5);
    }
    function dragon(){
      pair(()=>{
        path('M14 -21Q18 -29 20 -42Q24 -48 26 -34L39 -44Q44 -45 39 -36L22 -15Z',metal(-44,-15),cream,2);
        path('M24 -16Q42 -29 48 -18L40 -6L48 1L39 6L45 18L23 24Z',silk(-23,24),cream,1.8);
        path('M25 -9L42 -14L33 -6L40 -3L31 -1',null,amber,2.8);
      });
      path('M0 -44L8 -31Q25 -32 33 -17Q44 12 22 27Q18 45 0 47Q-18 45 -22 27Q-44 12 -33 -17Q-25 -32 -8 -31Z',jade(-44,44),cream,2.2);
      path('M0 -33L9 -24L0 -15L-9 -24Z',metal(-33,-15),cream,1.5);
      pair(side=>{
        oval(17,-4,13.6,14.8,white,'#104962',1.8);
        oval(16,-3,8.6,10,dark);
        oval(16-side*2,-6,3.4,3.4,white);
        path('M4 -9Q18 -29 35 -15Q21 -17 11 -5Z',metal(-23,-5),cream,1.5);
      });
      oval(0,27,18,12,dark,amber,3);
      oval(0,33,10,4.5,'#ff716a');
      path('M-22 12Q-22 3 -9 4Q0 6 9 4Q22 3 22 13Q24 27 0 27Q-24 27 -22 12Z',gradient(4,27,cream,'#ffca62','#ef6b42'),cream,2.2);
      pair(()=>{
        oval(10,13,3.4,4.6,'#7c3637');
        path('M17 19Q27 13 38 26C49 38 52 18 42 20',null,cream,2.8);
      });
    }
    function hammer(pick){
      const turn=pick ? .69 : -.73;
      if(pick){
        path('M-44 26L-37 10L-21 6L-12 14L-8 27L-25 34Z',metal(7,33),cream,2.1);
        path('M-44 26L-28 19L-21 6L-20 17L-8 27L-28 21L-25 34Z','#fff09b');
        path('M3 41L7 30L19 28L29 39L24 46H11Z',metal(29,44),cream,1.7);
      }else draw(0,0,1,.73,()=>{
        path('M-6 9L-8 -14Q-31 -29 -11 -49V-29L1 -23L12 -31V-49Q33 -31 7 -13L9 38Q7 51 -3 48Q-12 45 -9 37Z',steel(-49,48),cream,2.8);
        path('M-3 -8V27',null,'#406e9c',3);oval(0,38,4,4,dark,cream,1.5);
      });
      draw(0,0,1,turn,()=>{
        path('M-6 -38H6L8 46Q0 50 -8 46Z',metal(-44,46),cream,2.4);
        path('M-7 14H7L9 44Q0 49 -9 44Z',silk(14,48),cream,1.9);
        for(let i=0;i<3;i++)pathAt(-6,20+i*8,'M0 1L12 -2','#ffac64',2.3);
        path(pick?'M-55 -9Q-34 -43 -11 -41L0 -45L11 -41Q35 -42 55 -9Q25 -27 8 -24H-8Q-27 -24 -55 -9Z':
          'M-29 -43H-15V-39H10Q25 -38 33 -16Q19 -23 9 -22H-16V-18H-29Z',steel(-41,-11),cream,2.3);
        path('M-9 -42H9V-23H-9Z',blue(-42,-23),cream,1.6);
        oval(0,-33,4,4,'#c8f9ff');
      });
    }
    function pathAt(x,y,d,color,width){draw(x,y,1,0,()=>path(d,null,color,width))}
    function medal(){
      path('M0 -49L15 -16L49 -12L24 13L30 46L0 30L-30 46L-24 13L-49 -12L-15 -16Z',metal(-49,46),cream,2.6);
      path('M0 -44L0 1L-12 -14ZM-45 -11L0 1L-21 12ZM-27 41L0 1V26ZM27 41L0 1L21 12ZM45 -11L0 1L12 -14Z','#ffea70');
      path('M0 -44L12 -14L0 1ZM-45 -11L-12 -14L0 1ZM-27 41L-21 12L0 1ZM27 41L0 26V1ZM45 -11L21 12L0 1Z','#ca54077a');
      path('M-42 -10L-13 -14L0 -43L12 -14L42 -10M0 0L-13 -14',null,white,2);
    }
    function cap(){
      path('M-36 9L-47 -21Q-46 -32 -8 -43Q0 -47 8 -43Q46 -32 47 -21L36 9Z',gradient(-45,11,'#dcf68a','#56854e','#174b3d'),cream,2.8);
      path('M-36 5Q0 -9 36 5V20Q0 34 -36 20Z',silk(-2,27),amber,2.2);
      path('M-36 21Q0 4 36 21C29 54 -29 54 -36 21Z',gradient(15,44,'#45677a','#142342','#09152c'),cream,2.2);
      path('M-29 24Q0 36 29 24M-19 35Q-9 40 4 39',null,'#7b9cae',2.5);
      path('M-32 12Q0 24 32 12',null,amber,3.7);
      pair(()=>gem(31,12,4,'#dd8d26'));
      oval(0,-12,17,17,silk(-29,5),cream,2);
      draw(0,-12,.27,0,medal);
    }
    function books(){
      const stack=[[-3,24,-.055,'#269486'],[4,0,.065,'#bc2544'],[-3,-24,-.065,'#3657a9']];
      for(const [x,y,a,color] of stack)draw(x,y,1,a,()=>{
        path('M41 -11H-29Q-44 -11 -44 1Q-44 13 -30 13H41V8H36V-6H41Z',color,cream,2);
        path('M-29 -6H37Q33 1 37 8H-29Q-42 1 -29 -6Z',gradient(-6,8,'#de9b60',cream,white,'#e5b670'));
        path('M-31 3H27M-39 -6Q-38 -9 -30 -9H18',null,'#ffdc93',1.3);
      });
      path('M11 -23L24 -24L26 12L19 6L13 14Z',silk(-23,13),cream,1.6);
      path('M-35 -37L22 -44L39 -37L-15 -33Z',blue(-45,-33),cream,1.7);
    }
    function camera(){
      path('M-37 -21V-34H-22V-21Z',silk(-34,-21),cream,2);
      path('M-47 -17Q-47 -27 -38 -27H-18L-12 -38H15L21 -27H38Q47 -27 47 -17V27Q47 36 38 36H-38Q-47 36 -47 27Z',steel(-38,36),cream,2.6);
      path('M-46 -9H46V24Q46 30 38 30H-38Q-46 30 -46 24Z',gradient(-10,30,'#416281','#142447','#17223c'));
      oval(0,5,30,30,steel(-27,36),dark,2);
      oval(0,5,24,24,'#16203d',white,2.6);
      oval(0,5,18,18,gradient(-13,24,'#9aefff','#1e7fba','#29236c','#a770e2'),'#93b9f1',1.4);
      oval(0,5,10,10,'#152045');oval(-6,-3,6,5,white);oval(6,14,3,3,'#a0ecff');
      oval(36,-16,4,4,'#ff384d',cream,1.4);
      path('M-6 -32H9M-38 -18H-30',null,white,3);
    }
    function mapleFlag(){
      path('M-47 -32Q-25 -41 0 -33T47 -32V31Q25 40 0 32T-47 31Z',silk(-36,39),cream,2.4);
      path('M-25 -35Q-13 -35 0 -31Q14 -26 25 -26V34Q14 34 0 30Q-13 26 -25 26Z',gradient(-34,32,'#fff8e5',white,'#e3daea'));
      path('M0 -23L5 -11L10 -14L7 0L14 -8L15 -5L21 -6L19 0L22 2L11 10L13 13L1 12L1 21H-1L-1 11L-12 10L-10 7L-22 -4L-19 -5L-21 -11L-14 -8L-13 -11L-7 -2L-10 -16L-5 -12Z',silk(-23,21));
      path('M-41 -29Q-30 -33 -22 -32M31 -23L42 -26',null,'#ffe0c9',2.4);
    }
    function house(){
      path('M19 -32V-44H31V-20Z',silk(-44,-19),cream,2);
      path('M-37 -6L0 -34L37 -6V38H-37Z',gradient(-34,41,'#ffae54',cream,'#e88b3b'),cream,2);
      path('M-47 -10L-6 -43Q0 -49 6 -43L47 -10Q51 -4 42 1L0 -30L-42 1Q-51 -4 -47 -10Z',silk(-47,0),cream,2.7);
      path('M-42 -11L-3 -42Q0 -44 3 -42L42 -11',null,white,4.1);
      pair(()=>{
        path('M15 5H29V23H15Z',blue(5,23),white,2);
        path('M22 6V22M16 14H28',null,cream,1.5);
      });
      path('M-10 38V17A10 10 0 0 1 10 17V38Z',silk(7,38),cream,2);
      oval(5,24,2,2,cream);
      path('M-7 -10A4 4 0 0 1 0 -13A4 4 0 0 1 7 -10Q7 -6 0 -2Q-7 -6 -7 -10Z','#df3236');
      path('M-46 42Q-48 29 -31 34Q-23 28 0 35Q20 29 27 35Q40 28 47 42Q3 51 -46 42Z',steel(33,50),white,2);
    }
    function infinity(){
      const band='M0 0C-11 -16 -20 -24 -29 -24C-47 -24 -47 23 -29 23C-12 23 9 -24 28 -24C47 -24 47 23 28 23C18 23 11 14 0 0';
      path(band,null,cream,14);path(band,null,blue(-30,30),10);
      path('M-40 -10Q-32 -33 -15 -14M12 -15Q28 -33 37 -18M38 10Q34 21 25 20',null,'#bbfbff',3);
      path('M-8 10L8 -10',null,cream,14);
      path('M-10 12L10 -12',null,blue(-30,30),10);
      path('M-9 10L6 -9',null,'#bbfbff',2.2);
    }
    function crown(){
      path('M-46 -22L-22 -4L0 -42L22 -4L46 -22L33 31Q0 44 -33 31Z',metal(-42,39),cream,2.7);
      path('M-35 -5L-26 18L-6 13L-17 -1L-21 4ZM35 -5L26 18L6 13L17 -1L21 4Z','#d7641b');
      path('M-34 23Q0 32 34 23V35Q0 45 -34 35Z',metal(22,41),cream,2.4);
      path('M0 -27L15 -4L0 18L-15 -4Z',gradient(-27,18,'#ffc2e8','#eb1c6a','#8f0d4b'),cream,2.1);
      path('M0 -21L-10 -4H0Z',white);
      gem(0,-41,6,silk(-48,-35));
      pair(()=>{
        gem(43,-22,6,metal(-28,-16));gem(25,10,5,blue(5,15));
        oval(19,31,3,3,cream);
      });
      gem(0,33,5,silk(27,38));
    }
    function fleur(){
      const q=id==='quebec';
      const fill=q?steel(-48,50):metal(-48,50);
      path('M0 -48Q21 -24 14 -11Q3 10 7 28L0 48L-7 28Q-3 10 -14 -11Q-21 -24 0 -48Z',fill,white,2.4);
      path('M0 -40L0 14Q-21 -16 0 -40Z',white);
      pair(()=>{
        path('M8 13C9 -27 43 -28 46 -6Q49 9 34 14Q37 -5 23 0Q15 4 16 15Q16 26 29 24Q21 40 8 25Z',fill,white,2);
        path('M15 -3Q26 -21 38 -12',null,white,3);
      });
      path('M-21 11H21V21H-21Z',q?blue(10,21):metal(10,21),cream,2);
      gem(0,16,7,q?steel(9,23):blue(9,23));
    }
    function parasol(){
      path('M-45 39Q-26 27 -8 34Q12 25 45 40Q18 50 -45 39Z',metal(32,48),cream,2);
      draw(0,-10,1,.29,()=>{
        path('M-2 -34H2V51H-2Z',metal(-34,51),cream,1.8);
        path('M-47 2Q-39 -32 0 -30Q39 -32 47 2Q36 -4 24 8Q12 1 0 9Q-13 1 -24 8Q-36 -4 -47 2Z',silk(-30,9),cream,2.7);
        path('M-24 8Q-23 -22 0 -30Q-3 -6 0 9Q-10 2 -24 8ZM24 8Q23 -22 0 -30Q32 -24 47 2Q36 -4 24 8Z',steel(-30,20),cream,1.5);
        path('M-37 -10Q-31 -21 -18 -23',null,white,2.5);
        gem(0,-31,4.8,amber);
      });
    }
    function parcel(box){
      if(box){
        path('M-17 -13V-27Q-17 -36 -8 -36H8Q17 -36 17 -27V-13',null,cream,11);
        path('M-17 -13V-27Q-17 -36 -8 -36H8Q17 -36 17 -27V-13',null,'#29395e',7);
      }else pair(()=>{
        path('M0 -20Q15 -54 30 -43Q49 -17 0 -20Z',metal(-45,-20),cream,2.2);
        path('M8 -23Q27 -43 28 -31Q30 -25 8 -23Z','#991d2a');
      });
      path('M-41 -9H41V32Q41 40 32 40H-32Q-41 40 -41 32Z',silk(-8,40),cream,2.5);
      path('M-46 4V-12Q-46 -21 -35 -21H35Q46 -21 46 -12V4Z',silk(-21,11),cream,2.5);
      path('M-40 8H40M-38 -15H-15',null,'#ffb67c',2.2);
      if(box){
        pair(()=>{
          path('M18 -3H30V18H18Z',steel(-3,18),cream,1.6);
          oval(24,11,2.8,2.8,dark);
          path('M27 35H36V26',null,'#7798be',4);
        });
      }else{
        path('M-8 -21H8V40H-8Z',metal(-21,40),cream,1.8);
        gem(0,-24,8,silk(-32,-16));
        pair(()=>path('M10 -21L28 0L27 -10L37 -8L18 -22Z',metal(-22,0),cream,1.6));
      }
    }
    function clown(){
      pair(()=>{
        oval(32,-12,14,15,silk(-28,2),cream,2);
        oval(37,4,11,15,silk(-13,20),cream,2);
      });
      oval(0,8,34,33,gradient(-25,41,white,'#fff9da','#ffb288'),cream,2.5);
      path('M-28 -11L-16 -40L5 -16Z',blue(-42,-12),cream,2);
      path('M-22 -24L-6 -27L-2 -23L-25 -19Z',amber);
      gem(-16,-40,6,metal(-47,-33));
      pair(()=>path('M5 -8L14 -15L20 -5L15 4H9Z','#6bd2fb'));
      eyes(13,0);
      path('M-17 17Q0 27 17 17Q0 47 -17 17Z','#97203a','#ed2637',3.7);
      path('M-11 21Q0 25 11 21Q0 30 -11 21Z',white);
      gem(0,9,9,silk(0,18));
      path('M-20 38L-19 48L0 41L19 48L20 38L0 41Z',blue(38,48),cream,1.6);
      gem(0,42,5,'#dd2948');
    }
    function stethoscope(){
      const line='M-38 -37Q-50 -36 -40 -7Q-23 22 -5 -6Q5 -35 -7 -37M-23 5V21C-23 54 30 54 30 16';
      path(line,null,white,10);path(line,null,steel(-43,32),6.7);
      path('M-40 -7Q-23 22 -5 -6M-23 5V21C-23 54 30 54 30 16',null,'#00999e',7.4);
      path('M-20 24Q-14 45 10 37',null,'#cafff5',2.1);
      for(const x of [-36,-9])gem(x,-37,6,blue(-43,-31));
      oval(30,1,17,17,steel(-16,18),white,2);
      oval(30,1,13.6,13.6,'#e3ffff','#436591',1.6);
      path('M30 10Q14 -1 23 -6Q27 -8 30 -4Q33 -8 37 -6Q46 -1 30 10Z',silk(-7,10));
    }
    function shirt(){
      path('M-45 -6Q-47 -24 -19 -31L-13 -39H13L19 -31Q47 -24 45 -6L40 31Q0 44 -40 31Z',gradient(-39,40,white,'#d0f5ff','#6bafe3','#3d5aa4'),cream,2.3);
      pair(()=>{
        path('M13 -39L28 -26L17 -6L0 -21Z',steel(-39,-1),white,2.1);
        path('M27 33V8M28 9L35 4',null,'#b1e9ff',2.1);
      });
      path('M-10 -24H10L6 -10L13 33L0 48L-13 33L-6 -10Z',silk(-24,48),cream,2);
      path('M-8 5L7 -3L8 5L-9 14ZM-11 24L10 13L11 22L-12 33Z',amber);
      path('M-6 -10H6',null,'#982438',2.8);
      path('M22 7H38L30 21L22 16Z',steel(7,27),white,1.5);
    }
    switch(id){
      case'laba':bowl();break;
      case'dragonhead':dragon();break;
      case'winter':dumpling();break;
      case'labourcn':hammer(false);break;
      case'discovery':hammer(true);break;
      case'party':medal();break;
      case'army':cap();break;
      case'teachers':books();break;
      case'journalist':camera();break;
      case'flag':mapleFlag();break;
      case'family':house();break;
      case'riel':infinity();break;
      case'victoria':crown();break;
      case'patriots':case'quebec':fleur();break;
      case'civic':parasol();break;
      case'labourca':parcel(true);break;
      case'boxing':parcel(false);break;
      case'april':clown();break;
      case'nurses':stethoscope();break;
      case'father':shirt();break;
      default:return false;
    }
    return true;
  }
  return {draw:paint};
})();
