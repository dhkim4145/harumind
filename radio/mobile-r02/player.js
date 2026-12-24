'use strict';
// 부스 한 곳에 공식 플레이어 한 개만 둔다. 방송을 바꾸면 iframe과 이벤트를 같이 해제한다.
function connectBroadcast({host,show,notify}){
 let instance,done=false,timeout,ready=false;
 const frame=document.createElement('iframe');
 const url=new URL('https://www.youtube-nocookie.com/embed/'+show.id);
 url.search=new URLSearchParams({origin:location.origin,enablejsapi:'1',rel:'0',playsinline:'1',hl:'ko',controls:'1',autoplay:'0'}).toString();
 frame.title='하루마음 라디오 · '+show.title;frame.referrerPolicy='strict-origin-when-cross-origin';
 frame.allowFullscreen=true;frame.allow='fullscreen; encrypted-media; picture-in-picture; autoplay';frame.src=url.href;
 host.replaceChildren(frame);
 function paint(state){if(!done)notify(state)}
 function fail(){clearTimeout(timeout);paint('error')}
 timeout=setTimeout(()=>{if(!ready)paint('manual')},12000);
 function bind(){
  if(done)return;
  try{
   instance=new YT.Player(frame,{host:'https://www.youtube-nocookie.com',events:{
    onReady(e){if(done)return;ready=true;clearTimeout(timeout);frame.dataset.linked='true';change(e.target.getPlayerState())},
    onStateChange(e){if(!done)change(e.data)},
    onError(e){frame.dataset.error=String(e.data);fail()},
    onAutoplayBlocked(){paint('manual')}
   }})
  }catch{fail()}
 }
 function change(state){paint(({1:'play',2:'pause',3:'load',0:'end'})[state]||'cue')}
 if(window.YT?.Player)bind();
 else{
  window.onYouTubeIframeAPIReady=bind;
  if(!document.querySelector('#api')){
   const tag=document.createElement('script');tag.id='api';tag.src='https://www.youtube.com/iframe_api';tag.async=true;
   tag.onerror=()=>{tag.remove();fail()};document.head.append(tag)
  }
 }
 return {
  toggle(){
   if(done)return;
   if(!ready){paint('manual');return}
   try{
    const state=instance.getPlayerState();
    if(state===1||state===3)instance.pauseVideo();
    else instance.playVideo();
   }catch{paint('manual')}
  },
  stop(){
  done=true;clearTimeout(timeout);
  if(window.onYouTubeIframeAPIReady===bind)window.onYouTubeIframeAPIReady=()=>{};
  try{instance?.destroy?.()}finally{host.replaceChildren()}
 }}
}
