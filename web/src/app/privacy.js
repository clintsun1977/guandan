/* Player consent is limited to this page and an immediately resumed table.
   It isn't a saved preference. Spectating and solo play don't require it. */
const Privacy=(()=>{
  const notice='rounds-nick-room-v1',dialog=$('#privacyDialog'),yes=$('#privacyAccept'),no=$('#privacyCancel');
  let pending=null;
  function show(request){
    if(dialog.open)return;
    pending=request;
    $('#privacyTitle').textContent=request?'联机前请了解':'隐私说明';
    $('#privacyChoice').hidden=!request;
    $('#privacyChoice').textContent=SPEC?'选择「同意并联机」后发送上场请求。也可继续观战。':'选择「同意并联机」即同意上述处理。也可以选择「暂不联机」，继续单人游戏。';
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
    if(ok){allow();request.proceed()}
    else request.cancel();
  }
  const accepted=()=>NET.privacyNotice===notice;
  function online(proceed,cancel=()=>{},resuming){
    if(accepted())proceed();
    else if(resuming===notice){allow();proceed()}
    else show({proceed,cancel});
  }
  yes.onclick=()=>close(true);
  no.onclick=()=>close(false);
  dialog.oncancel=e=>{e.preventDefault();close(false)};
  dialog.onkeydown=e=>e.stopPropagation();
  $('#privacyLobby').onclick=$('#privacyOptions').onclick=()=>show(null);
  return{accepted,online};
})();
