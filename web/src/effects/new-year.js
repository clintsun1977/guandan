/* Local decorations only. The winner's stars live on the banner so tapping to skip clears them too. */
const NewYear=(()=>{
  const YEAR=2027,greeted=new WeakMap();
  const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  let clicks=0,lastClick=0,hatTimer=0,welcome;
  function removeAfter(el,ms){setTimeout(()=>el.remove(),ms)}
  function sparkle(parent,x,y,dx,dy,delay,drop=false){
    const star=document.createElement('span');star.className='ny-star';
    star.setAttribute('aria-hidden','true');
    if(drop)star.setAttribute('data-drop','');
    star.style.left=x;star.style.top=y;
    star.style.setProperty('--dx',dx+'px');
    star.style.setProperty('--dy',dy+'px');
    star.style.setProperty('--delay',delay+'ms');
    parent.appendChild(star);removeAfter(star,delay+1500);
  }
  function halo(parent,n,delay){
    if(still())return;
    // Spread out from the edges of the lettering, keeping the words easy to read.
    for(let i=0;i<n;i++){
      const angle=(i+.25)/n*Math.PI*2,c=Math.cos(angle),s=Math.sin(angle);
      sparkle(parent,50+c*46+'%',50+s*45+'%',c*(26+Math.random()*30),s*44-8,delay+(i%5)*95);
    }
  }
  function firstRound(){
    if(TEST||SPEC||!G||G.round!==1)return false;
    const h=Holidays.spotlight(),key=h?.id||'default';
    if(greeted.get(G)===key)return false;
    greeted.set(G,key);
    Sound.say(key);
    welcome?.remove();
    const toast=document.createElement('div');
    welcome=toast;
    toast.className=(h?'holiday-intro':'ny-greeting')+(G.shuffler===2?' across':'');
    toast.setAttribute('role','status');
    document.body.appendChild(toast);
    if(h){
      Holidays.backdrop(h,toast);
      Holidays.ribbon(h,toast,true);
    }else{
      toast.textContent=YEAR+'，好牌常来';
      halo(toast,9,160);
    }
    setTimeout(()=>{toast.remove();if(welcome===toast)welcome=null},h?3400:2800);
    return true;
  }
  function hats(){
    const now=Date.now();
    if(!G||G.phase==='start'||!$('#lobby').hidden)return false;
    clicks=now-lastClick<=1200?clicks+1:1;lastClick=now;
    if(clicks<7)return false;
    clicks=0;
    clearTimeout(hatTimer);document.body.classList.remove('ny-hats');void document.body.offsetWidth;
    document.body.classList.add('ny-hats');
    if(!still())for(const plate of document.querySelectorAll('.seat .who,#mebar .meinfo')){
      const r=plate.getBoundingClientRect(),x=plate.querySelector('.holiday-pin')?r.left+7:r.right-9;
      const drift=(x>innerWidth/2?-1:1)*(18+Math.random()*22);
      sparkle(document.body,x+'px',r.top-5+'px',drift,74+Math.random()*28,190,true);
    }
    hatTimer=setTimeout(()=>document.body.classList.remove('ny-hats'),1100);
    return true;
  }
  function champion(banner,h=Holidays.spotlight()){
    if(h){Holidays.ribbon(h,banner);return}
    const year=document.createElement('span');year.className='ny-victory-year';
    for(const [i,digit] of [...String(YEAR)].entries()){
      const num=document.createElement('span');num.className='ny-digit';num.textContent=digit;
      num.style.setProperty('--delay',300+i*130+'ms');year.appendChild(num);
    }
    banner.insertBefore(year,banner.firstChild);
    halo(year,16,740);
  }
  const brand=$('.brand');
  brand.addEventListener('click',hats);
  brand.addEventListener('keydown',e=>{if(!e.repeat&&(e.key==='Enter'||e.key===' ')){e.preventDefault();brand.click()}});
  return{firstRound,champion};
})();
