/* Remember only a player's explicit choice, independently of the app build.
   Reading the preference alone must never activate uploads on a solo or spectator page. */
const Privacy=(()=>{
  const notice='rounds-nick-room-v1',dialog=$('#privacyDialog'),yes=$('#privacyAccept'),no=$('#privacyCancel');
  const key='guandan-online-consent',forget=$('#privacyForget'),memory=$('#privacyMemory');
  const accepted=()=>NET.privacyNotice===notice;
  const remembered=()=>{try{return localStorage.getItem(key)===notice}catch(_){return false}};
  const inRoom=()=>!!NET.peer||NET.mode!=='solo'||lobbyMode==='host';
  let pending=null;
  function show(request){
    if(dialog.open)return;
    pending=request;
    $('#privacyTitle').textContent=request?'联机前请了解':'隐私说明';
    $('#privacyChoice').hidden=!request;
    $('#privacyChoice').textContent=SPEC?'选择「同意并联机」后发送上场请求。也可继续观战。':'选择「同意并联机」即同意上述处理。也可以选择「暂不联机」，继续单人游戏。';
    const saved=remembered(),canForget=!request&&(saved||accepted());
    forget.hidden=!canForget||inRoom();
    memory.textContent=request?'同意后，此 App 或浏览器会记住你的选择。以后可在大厅的「隐私」中撤回。':
      canForget?(inRoom()?'如需撤回联机同意，请先退出房间，再打开大厅的「隐私」。':
        '撤回后，下次联机会再次询问。撤回不会删除已有牌谱。'):'此处可随时查看联机说明。首次作为玩家联机时才会询问是否同意。';
    yes.hidden=!request;
    no.textContent=request?'暂不联机':'关闭';
    $('#optMenu').hidden=true;
    $('#optBtn').setAttribute('aria-expanded','false');
    // The native iPad keypad mirrors #joinPad. Keep it behind the notice.
    $('#joinPad').hidden=true;
    dialog.showModal();
    dialog.scrollTop=0;
  }
  function allow(){
    NET.privacyNotice=notice;
    Outbox.flush();
  }
  function close(ok){
    const request=pending;
    pending=null;dialog.close();
    if(!$('#lobby').hidden)renderLobby();
    if(!request)return;
    if(!ok){request.cancel();return}
    // If storage is unavailable, this page and its short return ticket still work.
    try{localStorage.setItem(key,notice)}catch(_){}
    allow();request.proceed();
  }
  function online(proceed,cancel=()=>{},resuming){
    if(accepted())proceed();
    else if(resuming===notice){allow();proceed()}
    else if(remembered()){
      // The join button retries its own click. Wait until the browser clears
      // its click-in-progress flag before requesting that second click.
      allow();queueMicrotask(proceed);
    }
    else show({proceed,cancel});
  }
  forget.onclick=()=>{
    if(pending||inRoom())return;
    try{localStorage.removeItem(key)}catch(_){
      memory.textContent='无法更改本地记录。请清除此站点的本地数据，或稍后重试。';return;
    }
    delete NET.privacyNotice;
    forget.hidden=true;
    memory.textContent='已撤回联机同意。下次作为玩家联机时，会再次询问。';
    no.focus();
  };
  // A different tab may clear its consent. Do not interrupt an ongoing game.
  addEventListener('storage',e=>{
    if((e.key===key||e.key===null)&&!inRoom()&&!remembered())delete NET.privacyNotice;
  });
  yes.onclick=()=>close(true);
  no.onclick=()=>close(false);
  dialog.oncancel=e=>{e.preventDefault();close(false)};
  dialog.onkeydown=e=>e.stopPropagation();
  $('#privacyLobby').onclick=$('#privacyOptions').onclick=()=>show(null);
  return{accepted,online};
})();
