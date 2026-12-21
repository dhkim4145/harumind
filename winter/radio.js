'use strict';
// Keep one media element for the lifetime of the room. A change in viewpoint
// only changes the reachable area of the receiver, never the media source.
function connectRadio(){
  const audio=$('broadcast'), receiver=$('receiver'), controls=$('listening');
  const button=$('soundKey'), dial=$('soundGlyph'), clock=$('clock');
  const title='세탁소 지나서 왼쪽';
  let state='new',blocked=false,request=0;
  const time=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
  function report(){
    const total=Number.isFinite(audio.duration)?audio.duration:355;
    const pos=Math.min(total,audio.currentTime||0);
    const prefix={loading:'불러오는 중',playing:'재생 중',paused:'일시정지',ended:'방송 끝',error:'다시 시도해 주세요'};
    clock.textContent=prefix[state]+' · '+time(pos)+' / '+time(Math.round(total));
    $('elapsed').style.transform='scaleX('+Math.min(1,pos/total)+')';
  }
  function status(next){
    if(state===next)return;
    state=next;
    receiver.dataset.state=state;
    const on=state==='playing'||state==='loading';
    const action=on?'방송 일시정지':state==='ended'?'방송 다시 듣기':state==='paused'?'방송 이어 듣기':'방송 재생';
    receiver.setAttribute('aria-label','책장 위 라디오 · '+title+' · '+action);
    button.setAttribute('aria-label',action);
    button.title=action;
    dial.setAttribute('d',on?'M8 6v12m8-12v12':'M7 4.5v15l12-7.5Z');
    controls.hidden=false;
    $('guide').hidden=true;
    $('notice').textContent={loading:'서하의 하루마음 라디오를 불러옵니다',playing:'서하의 하루마음 라디오, '+title+' 재생 중',paused:'방송을 잠시 멈췄습니다',ended:'방송이 끝났습니다',error:'음원을 재생하지 못했습니다. 다시 눌러주세요.'}[state];
    report();reveal(state==='error'?10000:5200);
  }
  function toggle(){
    if(!ready)return;
    const token=++request;
    if(!audio.paused&&!audio.ended){
      audio.pause();status('paused');return;
    }
    if(audio.error)audio.load();
    if(audio.ended)audio.currentTime=0;
    status('loading');
    // Keep play inside the original tap so mobile browsers can authorize it.
    audio.play().catch(e=>{
      if(token!==request)return;
      status(e.name==='AbortError'?'paused':'error');
    });
  }
  receiver.dataset.state='new';
  receiver.addEventListener('click',e=>{
    if(blocked&&e.detail!==0)return;
    toggle();
  });
  button.addEventListener('click',toggle);
  audio.addEventListener('playing',()=>{if(!audio.paused)status('playing')});
  audio.addEventListener('pause',()=>{if(!audio.ended&&audio.paused&&!audio.error&&state!=='error')status('paused')});
  audio.addEventListener('waiting',()=>{if(!audio.paused)status('loading')});
  audio.addEventListener('ended',()=>status('ended'));
  audio.addEventListener('error',()=>{if(state!=='new')status('error')});
  audio.addEventListener('timeupdate',report);
  audio.addEventListener('loadedmetadata',report);
  if('mediaSession' in navigator && 'MediaMetadata' in window){
    navigator.mediaSession.metadata=new MediaMetadata({title,artist:'서하',album:'하루마음 라디오 EP.03'});
  }
  return {
    pan(edge){
      // Only let the receiver take focus once its face is actually visible.
      const hidden=edge<1460;
      if(receiver.disabled!==hidden)receiver.disabled=hidden;
    },
    begin(e){blocked=false;return receiver.contains(e.target)},
    cancelTap(){blocked=true}
  };
}
