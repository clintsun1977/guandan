// Original miniatures on a 100-unit artboard. Keep the silhouettes legible even inside a gift or lantern.
const HolidayCharms=(()=>{
  const {PI,sin,cos}=Math,turn=2*PI;
  const rim='#fff1b0',snow='#fffde9',foil='#ffbd32',ink='#541b31',berry='#d91639';
  const heart='M0 31C-8 25 -36 8 -36 -10C-36 -30 -12 -37 0 -18C12 -37 36 -30 36 -10C36 8 8 25 0 31Z';
  const star5='M0 -10L2.8 -3.6L9.6 -3L4.6 1.6L5.9 8L0 4.8L-5.9 8L-4.6 1.6L-9.6 -3L-2.8 -3.6Z';
  function draw(id,{c,path,oval,gradient,star,draw:place,t=0}){
    function light(x,y,r,...colors){
      const g=c.createRadialGradient(x,y,0,x,y,r);
      colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
    }
    function gilt(x,y,r){return light(x,y,r,snow,'#ffde53','#f98b12','#af3c13')}
    function scarlet(x,y,r){return light(x,y,r,'#ffad4d','#ff4034','#c70933','#690f3a')}
    function stroke(d,color,width){path(d,null,color,width)}
    function pair(fn){
      for(const sign of [-1,1]){c.save();c.scale(sign,1);fn();c.restore()}
    }
    function face(y,spacing){
      place(0,y,spacing/13,0,()=>{
        pair(()=>{
          oval(13,-1,3.2,4.4,ink);
          oval(12,-2.7,1.2,1.3,snow);
          oval(18,5,4.5,2.4,'#fc6b72ae');
        });
        stroke('M-4 2Q0 8 4 2',ink,2);
      });
    }
    function ribbon(){
      pair(()=>{
        path('M0 0Q8 17 24 19L20 10L28 6Q17 7 7 -3Z',gradient(0,17,ink,berry,'#ff5733'),rim,1.4);
        path('M2 -4Q26 -29 30 -9Q35 10 6 4Z',scarlet(17,-10,24),rim,1.6);
        path('M5 0Q27 -11 27 -3Q26 5 5 0',ink);
        stroke('M11 -8Q19 -15 24 -13',rim,1.5);
      });
      oval(0,0,7,7,scarlet(-3,-4,12),rim,1.7);
    }
    function blossom(){
      for(let i=0;i<5;i++)place(0,0,1,i*turn/5,()=>{
        path('M0 1Q-10 -9 -3 -10Q0 -10 0 -8Q4 -13 6 -8Q7 -4 0 1Z',gradient(-10,-2,snow,'#ffb473'),rim,.5);
      });
      oval(0,0,2.9,2.9,berry);
    }
    function sunrise(){
      // Two planes of cloud scrolls frame a gilded sun. Mirror only the scrolls, not the lighting.
      for(let i=-5;i<=5;i++)place(0,0,1,i*PI/11,()=>{
        path(i%2?'M-3 -35L0 -44L3 -35Z':'M-4 -35L0 -50L4 -35Z',gradient(-47,-34,snow,foil,'#ff7b12'),rim,1);
      });
      oval(0,0,32,32,light(-10,-16,47,snow,'#ffde46','#ff8830','#c11543'),rim,2.3);
      stroke('M-26 -10Q-18 -29 3 -27','#fff8d992',2.2);
      pair(()=>{
        path('M-1 22H43C54 22 50 10 43 13C41 0 22 -1 20 10C15 5 4 9 6 15H-1Z',
          gradient(1,22,snow,'#ffdfa0','#e68039'),rim,1.7);
        stroke('M43 18H31C23 18 26 7 33 11Q38 14 33 15M4 13H15',snow,1.6);
      });
      path('M-46 26Q-23 24 -10 19Q1 13 13 20Q24 26 46 26Q32 44 0 47Q-33 44 -46 26Z',
        gradient(17,47,'#8ffff3','#1295ba','#1d316e'),rim,2.2);
      stroke('M-37 30Q-18 30 -7 23Q0 18 12 25Q21 31 34 31M-25 36Q-11 35 0 30Q12 36 25 36','#b7fff6',1.7);
      path('M-12 38L1 35L13 38L1 40Z',rim);
      star(-17,-17,6,snow);
    }
    function clock(){
      oval(0,-39,10,10,null,rim,4.5);oval(0,-39,10,10,null,foil,2.2);
      path('M-6 -42H6V-32H-6Z',gradient(-42,-32,rim,foil,'#b04d1a'),rim,1.6);
      place(0,6,1,0,()=>{
        oval(0,0,42,42,gradient(-42,42,rim,foil,'#b24c23','#ffd647'),rim,2);
        oval(0,-2,38,38,null,'#b56719',1.6);
        oval(0,-2,35,35,light(-10,-15,53,'#8070e3','#2d3a91','#1a1547'),snow,1.7);
        for(let i=0;i<12;i++)place(0,-2,1,i*PI/6,()=>{
          if(i%3)stroke('M0 -31V-26',rim,2.1);
          else path('M0 -32L3 -27L0 -22L-3 -27Z',foil,rim,1);
        });
        for(const i of [-1,1])place(0,-2,1,i*.41,()=>{
          path('M-2 3L-2 -16L0 -23L2 -16L2 3Z',snow,foil,1);
        });
        place(0,-2,1,(Math.floor(t*3)-5)*PI/30,()=>stroke('M0 7V-28','#ff5d70',1.9));
        oval(0,-2,4.6,4.6,scarlet(-2,-4,7),rim,1.6);
        path('M-30 -5Q-25 -37 5 -33Q20 -31 26 -18Q-6 -24 -30 -5Z','#ffffff1f');
        star(-28,-28,8,snow);
      });
    }
    function crackers(){
      function tube(){
        path('M-13 -25H13V25Q0 32 -13 25Z',scarlet(-7,-8,35),rim,1.7);
        path('M-13 -21Q0 -16 13 -21V-15Q0 -10 -13 -15ZM-13 14Q0 19 13 14V20Q0 25 -13 20Z',
          gradient(-22,20,rim,foil,rim));
        stroke('M-9 -12V11','#ffb7849c',2);
        oval(0,-25,13,3.4,'#8d2630',rim,1.7);
        path('M0 -10L10 0L0 10L-10 0Z',foil,rim,1);
        place(0,0,.67,0,()=>path(star5,berry));
        stroke('M0 -25Q1 -35 9 -36',foil,2.8);
        star(10,-36,8,snow);
      }
      place(-18,5,1.09,-.49,tube);
      place(19,-1,1.08,.45,tube);
      place(2,17,.98,.14,tube);
    }
    function lantern(){
      stroke('M0 -48V-35M0 21V43',foil,3.5);
      path('M-3 34H3L7 49Q0 46 -7 49Z',gradient(34,49,berry,'#ff9638'),rim,1.3);
      oval(0,30,5,5,gilt(-3,28,8),rim,1.1);
      oval(0,-7,43,30,scarlet(-12,-16,49),rim,2);
      for(const w of [14,30])oval(0,-7,w,30,null,'#ffdc7ec9',1.7);
      for(const y of [-37,22])place(0,y,1,0,()=>{
        path('M-17 -3H17Q21 0 17 4H-17Q-21 0 -17 -3Z',gradient(-3,4,rim,foil,'#c85417'),rim,1);
      });
      place(0,-7,1.65,0,blossom);
      star(-25,-23,6,snow);
    }
    function dumpling(){
      pair(()=>stroke('M13 -25C2 -32 23 -35 15 -44',rim,3));
      path('M-47 19Q-48 15 -40 8Q-35 -7 -26 -5Q-21 -20 -12 -13Q0 -26 10 -13Q19 -19 26 -5Q39 -5 40 10Q51 18 45 25Q0 58 -47 19Z',
        gradient(-18,36,snow,'#ffdc8b','#bd5720'),rim,2.7);
      pair(()=>stroke('M13 -10Q8 -6 7 3M26 -2Q20 -1 17 6M39 10L32 11','#da882c',2.4));
      path('M-43 20Q0 -22 43 20Q39 37 0 37Q-35 36 -43 20Z',light(-8,8,42,snow,'#ffebaf','#f19036'),rim,1.7);
      face(19,12);
    }
    function maple(){
      const d='M0 -49L10 -30L18 -35L14 -8L28 -22L31 -14L46 -17L41 -2L49 1L25 20L29 29L3 25L2 46H-2L-3 25L-29 29L-25 20L-49 1L-41 -2L-46 -17L-31 -14L-28 -22L-14 -8L-18 -35L-10 -30Z';
      path(d,gradient(-46,37,'#fff88f','#ff7227','#ec1838','#a51140'),rim,2.1);
      path('M0 -46L1 13L-16 -32L-10 -29ZM-44 -15L0 13L-40 -1ZM0 13L46 1L24 20ZM13 -5L28 -20L29 -13Z','#ffdf6159');
      path('M0 -46L10 -29L16 -32L0 12ZM-46 1L0 13L-24 20ZM44 -15L0 13L40 -1Z','#b71b2e61');
      stroke('M0 -34V34M-33 -8L0 14L33 -8M-21 20L0 14L21 20M-10 -22L0 -7L10 -22','#ffe19b',1.8);
    }
    function flag(){
      path('M-41 -31C-4 -55 6 -14 44 -33V27C12 47 0 5 -41 30Z',gradient(-38,35,'#ff6c33','#ef1330','#b20627'),rim,2.4);
      path('M-36 -30Q-10 -43 4 -30Q-7 -5 2 19Q-18 11 -36 22Z','#ff825245');
      path('M6 -26Q19 -20 32 -26Q24 -11 32 30Q20 32 8 23Q0 0 6 -26Z','#9d153e52');
      stroke('M-43 -38V44',rim,5);stroke('M-43 -38V44',foil,2.4);
      oval(-43,-40,5,5,gilt(-45,-42,9),rim,1.2);
      place(-25,-17,1.1,0,()=>path(star5,'#ffea46'));
      for(const [x,y] of [[-11,-29],[-4,-21],[-4,-12],[-11,-6]])
        place(x,y,.39,Math.atan2(-25-x,y+17),()=>path(star5,'#ffea46'));
    }
    function citrus(){
      oval(0,8,41,38,light(-13,-10,63,'#ffff89','#ffae19','#f95618','#a72329'),rim,2.5);
      stroke('M-32 -1Q-29 -11 -19 -15',snow,3);
      for(const [x,y] of [[22,33],[28,27],[16,28],[-15,33],[-26,25]])oval(x,y,1.5,1.5,'#dc4b1d');
      oval(0,-24,12,4,'#b84916');
      path('M0 -23Q10 -46 41 -46Q28 -23 0 -23Z',gradient(-46,-23,'#cbfa58','#35bf52','#087d52'),rim,1.9);
      stroke('M2 -24Q12 -34 31 -42','#e5ffae',1.8);
      stroke('M0 -25L-7 -39','#ce9131',5);
      place(-9,-31,1.22,-.3,blossom);
      face(9,16);
    }
    function candy(){
      pair(()=>path('M15 2L42 -22L46 -12L51 -7L47 2L51 12L42 23Z',
        gradient(-19,19,'#ffeba2','#ff527a','#bd1639','#ff8537'),rim,2));
      pair(()=>stroke('M28 0L43 -8M29 2L43 10',rim,1.4));
      oval(0,0,29,29,scarlet(-14,-17,50),rim,2.2);
      for(let i=0;i<6;i++)place(0,0,1,i*PI/3,()=>{
        path('M0 0Q16 -7 3 -27Q11 -26 17 -22Q17 -2 0 0Z',gradient(-27,1,snow,rim,'#f79531'));
      });
      oval(-10,-14,9,5,'#ffffff99');star(-18,-15,6,snow);
    }
    function baked(pie){
      for(const y of [14,-3])place(0,y,1,0,()=>{
        oval(0,0,47,31,gradient(-32,32,'#ffca46','#da681c','#96322a'),rim,1.7);
        const crust=gradient(-30,31,'#ffde80','#ff9734','#b34c15');
        for(let j=0;j<16;j++){
          const angle=j*turn/16;
          oval(cos(angle)*40,sin(angle)*26,8,7,crust,rim,1.3);
        }
      });
      oval(0,-4,40,27,gradient(-31,23,'#b8421a','#ffac21','#ffa224'),rim,2);
      if(pie){
        // Lattice and whipped cream.
        for(let i=-1;i<=1;i++){
          place(i*17,-4,1,.65,()=>stroke(i?'M0 -17V18':'M0 -26V26','#ffc659',6));
          place(i*17,-4,1,-.65,()=>stroke(i?'M0 -17V18':'M0 -26V26','#ffe19a',5));
        }
        path('M-19 -7Q-26 -14 -14 -21Q-19 -29 -4 -33Q4 -35 0 -42Q14 -38 12 -28Q23 -27 17 -17Q30 -2 4 0Q-15 1 -19 -7Z',
          gradient(-38,0,snow,'#ffefa6','#d58139'),snow,1.7);
        stroke('M-13 -20Q5 -18 11 -27M-13 -9Q8 -8 15 -15',snow,2.1);
      }else{
        oval(0,-4,34,22,null,'#983726',2);
        place(0,-4,1,0,()=>{
          c.scale(1,.69);
          for(let j=0;j<8;j++)place(0,0,1,j*PI/4,()=>{
            path('M0 -4Q-16 -28 0 -28Q16 -28 0 -4Z','#e46e1f','#ffdb68',2.5);
          });
          oval(0,0,10,10,'#b6391e','#ffd66b',2);
          place(0,0,.71,0,blossom);
        });
      }
    }
    function bell(){
      path('M-37 24Q-26 14 -26 -5Q-26 -32 0 -32Q26 -32 26 -5Q26 14 37 24Z',
        gilt(-15,-13,56),rim,2.4);
      stroke('M-19 2Q-18 -13 -13 -15M-25 14Q0 6 25 14',snow,2.4);
      oval(0,24,39,12,gradient(11,36,snow,foil,'#da6014'),rim,1.9);
      oval(0,28,33,8,'#893421',rim,1.5);
      oval(0,34,10,10,gilt(-5,31,16),rim,1.6);
      place(0,-25,1.25,0,ribbon);
      star(-20,-4,5,snow);
    }
    function tree(){
      path('M-9 27H9V46H-9Z',gradient(27,46,'#743126','#c8702c'),rim,2);
      for(let j=2;j>=0;j--)place(0,j*19-26,.6+j*.2,0,()=>{
        path('M0 -25Q17 2 41 19Q22 26 0 19Q-22 26 -41 19Q-17 2 0 -25Z',
          gradient(-22,22,'#aaff9b','#14ac79','#00525a'),rim,2);
        path('M-41 19Q-20 17 0 11Q21 18 41 19Q22 27 0 21Q-22 27 -41 19Z',
          gradient(13,25,snow,'#c7f8ff','#66dedf'),snow,1);
        pair(()=>oval(19,13,4.6,4.6,scarlet(17,11,8),rim,1));
        oval(0,9,4.6,4.6,gilt(-2,7,8),rim,1);
      });
      place(0,-37,1.3,0,()=>path(star5,gilt(-2,-5,15),snow,1.1));
    }
    function pumpkin(){
      path('M-5 -18Q0 -29 -12 -38L-1 -45Q8 -33 7 -19Z',gradient(-45,-19,'#e1fb66','#137944'),rim,1.6);
      path('M4 -23Q12 -45 36 -38Q30 -18 4 -23Z',gradient(-38,-23,'#cfff55','#329148'),rim,1.7);
      for(const x of [-25,25,-13,13,0]){
        const radius=37-Math.abs(x)*.3;
        oval(x,6,21,radius,light(x-4,-15,53,'#fff066','#ff9d14','#ed411a','#8a1636'),rim,1.6);
      }
      path('M-32 -8L-8 1L-29 7ZM32 -8L8 1L29 7ZM0 -2L6 7H-6ZM-31 12L-19 15V20H-14V15Q2 18 14 15V20H19V15L31 12Q20 30 4 30V25H-3V30Q-21 30 -31 12Z',
        gradient(-7,30,'#310e38','#721132','#380b35'),'#ffed6a',1.3);
      star(-20,-17,5,snow);
    }
    function chick(){
      pair(()=>place(33,4,1,.4,()=>oval(0,0,12,19,gilt(-3,-8,29),rim,2)));
      path('M-6 -28Q-18 -46 -2 -39Q7 -55 11 -43L6 -30Z',foil,rim,2);
      oval(0,-4,34,32,light(-11,-17,48,snow,'#ffea62','#ffa219'),rim,2);
      face(-7,13);
      path('M-7 -2Q0 -8 7 -2L0 4Z','#ff7e24','#c75d2d',1);
      path('M-35 7L-24 15L-14 7L-3 16L9 8L21 16L35 7C36 58 -35 58 -35 7Z',
        gradient(10,45,snow,'#ffd2da','#f57491','#9253a4'),rim,2);
      stroke('M-27 23L-17 28L-8 23L0 28L8 23L17 28L27 23',berry,3);
      for(let i=-1;i<=1;i++)oval(i*13,35,2.8,2.8,rim);
    }
    function letter(){
      path('M-46 -15Q-46 -20 -39 -20H39Q46 -20 46 -14V34Q46 39 39 39H-39Q-46 39 -46 34Z',
        gradient(-19,39,snow,'#ffc9b9','#e37777'),rim,2.4);
      path('M-45 35L-9 4Q0 -2 9 4L45 35Q43 38 37 38H-37Q-43 38 -45 35Z',gradient(5,38,rim,snow,'#ffbd88'),'#dc775b',1.6);
      path('M-45 -17L-5 14Q0 18 5 14L45 -17Q43 -20 38 -20H-38Q-44 -20 -45 -17Z',snow,'#d87765',1.5);
      place(0,11,.48,0,()=>path(heart,scarlet(-12,-14,50),rim,3));
      place(-10,-25,.69,-.21,()=>path(heart,scarlet(-8,-18,53),rim,2.9));
      place(21,-26,.44,.24,()=>path(heart,scarlet(-8,-18,53),rim,3.7));
      star(-21,-35,4,snow);
    }
    function dragon(){
      pair(()=>{
        path('M21 -13Q17 -31 22 -46L27 -33L39 -38Q35 -28 28 -17Z',gilt(26,-37,24),rim,2);
        path('M24 -15L47 -26L40 -10L50 -4L38 6L44 18L19 15Z',
          gradient(-26,18,'#ffd53e','#ff6725','#c4193e'),rim,1.9);
      });
      oval(0,0,37,33,light(-9,-23,55,'#deff5e','#33c690','#005c5b'),rim,2);
      pair(()=>{
        oval(17,-3,10,12,snow,'#245267',1.6);
        oval(16,-2,5.8,8.5,ink);oval(14,-5,2.7,2.7,snow);
        path('M7 -13Q18 -28 31 -15Q20 -17 8 -8Z',foil,rim,1.4);
        stroke('M20 21Q49 36 45 10',rim,2.6);
      });
      path('M0 -29L7 -21L0 -12L-7 -21Z',scarlet(-2,-27,16),rim,1.8);
      oval(0,26,22,14,ink,rim,2);oval(0,33,12,5,'#fd5877');
      oval(0,16,26,13,gradient(4,29,'#eaff76','#7de38c','#1cae88'),rim,2);
      pair(()=>oval(11,15,3.7,3,'#00685c'));
    }
    switch(id){
      case 'newyear':sunrise();break;
      case 'nye':clock();break;
      case 'spring':crackers();break;
      case 'lantern':lantern();break;
      case 'eve':dumpling();break;
      case 'canada':maple();break;
      case 'nationalcn':flag();break;
      case 'littlesouth':citrus();break;
      case 'little':place(0,0,1,-.46,candy);break;
      case 'midautumn':baked(false);break;
      case 'thanks':baked(true);break;
      case 'christmaseve':bell();break;
      case 'christmas':tree();break;
      case 'halloween':pumpkin();break;
      case 'easter':chick();break;
      case 'valentine':letter();break;
      case 'dragon':dragon();break;
      default:return false;
    }
    return true;
  }
  return {draw};
})();
