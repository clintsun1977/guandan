/* Quiet New Year details: local decorations only, never a game event or an AI input. */
const NewYear=(()=>{
  const YEAR=2027,KEY='guandan-newyear-welcome-2027';
  const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  let greeted=false,clicks=0,lastClick=0,hatTimer=0;
  function removeAfter(el,ms){setTimeout(()=>el.remove(),ms)}
  function stars(x,y,n=9,drop=false){
    if(still())return;
    for(let i=0;i<n;i++){
      const star=document.createElement('span');star.className='ny-star';star.textContent='✦';
      star.setAttribute('aria-hidden','true');
      star.style.left=x+'px';star.style.top=y+'px';
      const angle=i/n*Math.PI*2;
      star.style.setProperty('--dx',(drop?(Math.random()-.5)*36:Math.cos(angle)*(36+Math.random()*55))+'px');
      star.style.setProperty('--dy',(drop?65+Math.random()*35:Math.sin(angle)*60-25)+'px');
      star.style.setProperty('--delay',i*35+'ms');
      document.body.appendChild(star);removeAfter(star,1700);
    }
  }
  function greeting(){
    const toast=document.createElement('div');toast.className='ny-greeting';toast.setAttribute('role','status');
    toast.textContent=YEAR+'，好牌常来';document.body.appendChild(toast);
    const r=toast.getBoundingClientRect();stars(r.left+r.width/2,r.top+r.height/2);
    removeAfter(toast,2800);
  }
  function firstRound(){
    if(greeted||TEST||SPEC||!G||G.round!==1||new Date().getFullYear()!==YEAR)return false;
    try{if(localStorage.getItem(KEY))return false;localStorage.setItem(KEY,'1')}catch(_){}
    greeted=true;greeting();return true;
  }
  function hats(){
    const now=Date.now();
    if(!G||G.phase==='start'||!$('#lobby').hidden)return false;
    clicks=now-lastClick<=1200?clicks+1:1;lastClick=now;
    if(clicks<7)return false;
    clicks=0;
    clearTimeout(hatTimer);document.body.classList.remove('ny-hats');void document.body.offsetWidth;
    document.body.classList.add('ny-hats');
    for(const plate of document.querySelectorAll('.seat .who,#mebar .meinfo')){
      const r=plate.getBoundingClientRect();stars(r.right-9,r.top-5,1,true);
    }
    hatTimer=setTimeout(()=>document.body.classList.remove('ny-hats'),900);
    return true;
  }
  function champion(banner){
    const year=document.createElement('span');year.className='ny-victory-year';year.textContent=YEAR;
    banner.insertBefore(year,banner.firstChild);
    const r=banner.getBoundingClientRect();stars(r.left+r.width/2,r.top,16);
  }
  const brand=$('.brand');
  brand.addEventListener('click',hats);
  brand.addEventListener('keydown',e=>{if(!e.repeat&&(e.key==='Enter'||e.key===' ')){e.preventDefault();brand.click()}});
  return{firstRound,champion};
})();
