// Real canvas drawing, CSS keyframes, sender badges and clean-up on the built page.
const assert=require('node:assert/strict');
const startBrowser=require('./browser-session.cjs');
(async()=>{
  const b=await startBrowser();
  try{
    const {evaluate,send}=await b.page();
    await evaluate(`myNick='小西';myDir='S';$('#lobby').hidden=true;resetGame();G.phase='prep';render()`);
    const before=await evaluate('JSON.stringify(G)');
    assert.equal(await evaluate("document.querySelectorAll('#emoteGrid [data-id=e03] svg,#emoteGrid [data-id=e04] svg').length"),2);
    // The browser helper starts with reduced motion. A still illustration replaces each animation.
    await evaluate("Emotes.showEmote(2,'e03');Emotes.showEmote(1,'e04')");
    assert.equal(await evaluate("$('.emote-show.e04').getAnimations({subtree:true}).length"),0);
    assert.equal(await evaluate("$('.emote-show.e03 canvas').width>0"),true);
    assert.equal(await evaluate("Emotes.guestEmote(2,'g04',0)"),true);
    assert.equal(await evaluate("!!$('.emote-gift.g04[data-to=\"0\"]')&&!$('.emote-show.g04')"),true);
    await evaluate("$('#emoteMute').click()");
    assert.equal(await evaluate("document.querySelectorAll('.emote-show').length"),0);
    assert.equal(await evaluate("Emotes.showEmote(3,'e03')"),false);
    await evaluate("$('#emoteMute').click()");
    await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
    // Only an unmuted, correctly addressed red envelope starts the full-table shower.
    assert.equal(await evaluate("Emotes.guestEmote(2,'g01',1)"),true);
    assert.equal(await evaluate("Emotes.guestEmote(2,'g04',2)"),false);
    assert.equal(await evaluate("!!$('.emote-show.g04')"),false);
    assert.equal(await evaluate("Emotes.guestEmote(2,'g04',0)"),true);
    assert.equal(await evaluate(`(()=>{
      const rain=$('.emote-show.g04'),r=rain.getBoundingClientRect();
      return r.left===0&&r.top===0&&r.width===innerWidth&&r.height===innerHeight&&
        rain.querySelectorAll('.red-packet').length>1&&rain.getAnimations({subtree:true}).length>0;
    })()`),true);
    await evaluate("$('#emoteMute').click()");
    assert.equal(await evaluate("Emotes.guestEmote(3,'g04',0)"),false);
    assert.equal(await evaluate("!!$('.emote-show.g04')"),false);
    await evaluate("$('#emoteMute').click()");
    assert.equal(await evaluate("Emotes.showEmote(0,'g04',3)"),true);
    assert.equal(await evaluate("!!$('.emote-show.g04 .red-packet')"),true);
    await evaluate("Emotes.showEmote(3,'e03');Emotes.showEmote(1,'e03');Emotes.showEmote(0,'e04')");
    await b.delay(200);
    assert.equal(await evaluate("document.querySelectorAll('.emote-show.e03 canvas').length"),1);
    assert.equal(await evaluate("document.querySelectorAll('.emote-show.e04 .cheers-cup').length"),2);
    assert.equal(await evaluate("document.querySelectorAll('.emote-bubble svg').length"),3);
    assert.equal(await evaluate("[...document.querySelectorAll('.emote-show')].every(el=>getComputedStyle(el).pointerEvents==='none')"),true);
    // Seek to the impact pose. The two rims touch on the viewport's center line.
    assert.equal(await evaluate(`[...document.querySelectorAll('.cheers-cup')].every(c=>{
      const a=c.getAnimations()[0];a.pause();a.currentTime=672;
      return Math.abs(c.getScreenCTM().e-innerWidth/2)<1;
    })`),true);
    await b.delay(980);
    assert.equal(await evaluate(`(()=>{
      const c=$('.emote-show canvas'),r=c.getBoundingClientRect(),ctx=c.getContext('2d');
      if(r.width!==innerWidth||r.height!==innerHeight)return false;
      return [0,1,2].every(i=>ctx.getImageData(c.width*i/3,0,c.width/3,c.height).data.some((v,j)=>j%4===3&&v>96));
    })()`),true);
    await b.delay(2900);
    assert.equal(await evaluate("document.querySelectorAll('.emote-show,.emote-bubble,.red-packet,.emote-gift').length"),0);
    assert.equal(await evaluate('JSON.stringify(G)'),before);
    assert.equal(await evaluate("localStorage.getItem('guandan-lastError')"),null);
    console.log('Emotes: fireworks, clink position, red envelope rain, sender badges, reduced motion, mute and cleanup passed');
  }finally{await b.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
