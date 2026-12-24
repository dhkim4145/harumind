(()=>{const qs=s=>document.querySelector(s);
'use strict';
const journey=qs('#journey'),film=qs('#film'),inside=qs('#inside'),cinema=qs('#cinema');
const note=qs('#note'),hold=qs('#hold'),volume=qs('#volume'),skip=qs('#skipFilm');
const reduce=matchMedia('(prefers-reduced-motion: reduce)'),wash=qs('#veil').getContext('2d');
let phase='dusk',requested='auto',previousMode, state='outside',frame,ready=false,loop,deadline,entry,clipping=false,lastDraw=-1,epoch=0;
function message(value=''){note.textContent=value;note.hidden=!value}
function sound(muted){
  volume.setAttribute('aria-label',muted?'환경음 켜기':'환경음 끄기');
  volume.setAttribute('aria-pressed',String(!muted));
  qs('#soundInk').setAttribute('d',muted?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8M19 5q7 7 0 14');
}
const mix=houseSound(film,sound);
volume.onclick=mix.toggle;
function playback(){
  qs('#hold span').textContent=film.paused?'계속 보기':'잠시 멈춤';
  qs('#holdInk').setAttribute('d',film.paused?'M6 4v16l13-8z':'M8 5v14M16 5v14');
}
function tint(){
  if(state!=='walking'||film.paused)return;
  if(film.readyState>=2&&Math.abs(film.currentTime-lastDraw)>.105){
    wash.drawImage(film,0,0,18,18);lastDraw=film.currentTime;
  }
  loop=requestAnimationFrame(tint);
}
function play(){
  mix.unlock();
  const token=epoch;
  film.play().catch(error=>{
    if(token!==epoch||state!=='walking'||error.name==='AbortError')return;
    if(error.name==='NotSupportedError'){arrive(false);return}
    message('계속 보기를 눌러 주세요.');playback();
  });
}
film.onplay=()=>{playback();message();cancelAnimationFrame(loop);tint()};
film.onpause=()=>{playback();cancelAnimationFrame(loop)};
film.onended=()=>arrive(true);
film.onerror=()=>arrive(false);
hold.onclick=()=>{if(state==='walking')film.paused?play():film.pause()};
skip.onclick=()=>{if(state==='error'){loadRoom();arrive(false)}else arrive(false)};
function loadRoom(){
  ready=false;state='walking';
  frame=document.createElement('iframe');frame.title='하루마음의 집 · 겨울 거실';
  frame.allowFullscreen=true;frame.inert=true;frame.src='house/dec/winter/?time='+requested+'&arrival='+phase;inside.replaceChildren(frame);
}
function enter(e){
  e.preventDefault();
  if(state!=='outside')return;
  entry=e.currentTarget.closest('dialog')?qs('#openSpaces'):e.currentTarget;
  qs('#spaceMenu').close();
  journey.showModal();
  history.pushState({homeWalk:true},'',location.href);
  clock();
  requested=previousMode=mode;
  phase=period;
  mix.begin(requested,phase);
  const still=houseClock.cover(phase);
  const mp4=phase==='dusk'?'return.mp4':'road-'+phase+'.mp4';
  const src='house/dec/'+(film.canPlayType('video/mp4; codecs="avc1.64001f"')?mp4:(phase==='dusk'?'alternate.webm':'road-'+phase+'.webm'));
  film.poster=still;
  qs('#veil').style.backgroundImage='url('+still+')';
  if(film.getAttribute('src')!==src){
   film.src=src;
   film.load();
  }
  epoch++;loadRoom();
  wash.clearRect(0,0,18,18);lastDraw=-1;
  cinema.hidden=false;cinema.inert=false;inside.style.opacity='0';
  hold.disabled=false;volume.disabled=false;skip.disabled=false;skip.textContent='바로 들어가기';
  message();
  if(reduce.matches){arrive(false);return}
  if(film.error)film.load();
  if(film.currentTime)film.currentTime=0;
  play();
}
function fail(){
  ready=false;clearTimeout(deadline);
  if(state==='waiting'){
    state='error';skip.disabled=false;skip.textContent='다시 시도';
    message('거실을 불러오지 못했어요.');
  }
}
function arrive(full){
  if(state!=='walking')return;
  state='waiting';mix.arrive(full);film.pause();
  hold.disabled=volume.disabled=skip.disabled=true;
  clipping=full&&!reduce.matches;
  if(ready){join();return}
  message('거실을 준비하고 있어요.');
  deadline=setTimeout(fail,12000);
}
window.addEventListener('message',e=>{
  if(e.origin!==location.origin||!frame||e.source!==frame.contentWindow)return;
  if(e.data?.kind==='roomTime'&&state==='room'&&houseClock.valid(e.data.value)){
    requested=e.data.value;chooseTime(requested);mix.setTime(requested);return;
  }
  if(e.data==='goHome'){leave();return}
  if(e.data==='roomFailed'){fail();return}
  if(e.data==='roomReady'){
    ready=true;
    if(state==='waiting'||state==='error')join();
  }
});
async function join(){
  clearTimeout(deadline);message();state='settling';
  const token=epoch;
  cinema.inert=true;
  const area=film.getBoundingClientRect();
  const p=frame.contentDocument.getElementById('panorama').getBoundingClientRect();
  // The right panel begins at x=878 in the 1850-pixel panorama. Use the
  // camera's original end framing for the same point on both layers.
  const unit=p.width/1850, endWidth=(1.445-(1-2.22/4.34+.95652*(1-Math.exp(-1.5978))))/.226;
  const z=area.width/(852*1.14*unit*endWidth);
  const x=area.left+area.width/2-z*(p.left+unit*(878+426*1.14));
  const y=area.top+area.height/2-z*(p.top+unit*1846*.348*1.14);
  inside.style.opacity='1';
  const ms=reduce.matches?0:clipping?1580:380;
  const animations=[];
  if(ms&&cinema.animate){
    if(clipping&&Number.isFinite(z)&&z>0){
      animations.push(inside.animate([{transform:'translate('+x+'px,'+y+'px) scale('+z+')'},{transform:'translate(0px,0px) scale(1)'}],{duration:ms,easing:'cubic-bezier(.45,0,.22,1)',fill:'both'}));
    }
    animations.push(cinema.animate([{opacity:1},{opacity:0}],{duration:clipping?410:ms,fill:'both',easing:'ease-in-out'}));
    await Promise.allSettled(animations.map(a=>a.finished));
    animations.forEach(a=>a.cancel());
  }
  if(epoch!==token)return;
  cinema.hidden=true;frame.inert=false;state='room';journey.setAttribute('aria-label','하루마음의 집');
  mix.attach(frame.contentDocument);
  frame.contentWindow.focus();frame.contentWindow.postMessage('arrived',location.origin);
}
function leave(fromHistory=false){
  if(state==='outside')return;
  state='outside';mix.close();epoch++;clearTimeout(deadline);cancelAnimationFrame(loop);
  film.pause();if(film.readyState)film.currentTime=0;
  journey.getAnimations({subtree:true}).forEach(a=>a.cancel());
  inside.replaceChildren();frame=null;
  journey.setAttribute('aria-label','집으로 가는 길');journey.close();
  entry?.focus({preventScroll:true});
  if(fromHistory!==true&&history.state?.homeWalk)history.back();
  else if(previousMode!==mode)chooseTime(mode,false);
  clock();
}
window.addEventListener('popstate',()=>{if(state!=='outside')leave(true);else if(previousMode&&previousMode!==mode&&!history.state?.homeWalk){previousMode=mode;chooseTime(mode,false)}});
qs('#exitPath').onclick=()=>leave();
journey.oncancel=e=>{e.preventDefault();leave()};
qs('#roomShortcut').onclick=enter;
document.querySelectorAll('[data-arrive]').forEach(a=>a.onclick=enter);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='walking')film.pause()});
reduce.addEventListener('change',()=>{if(reduce.matches&&state==='walking')arrive(false)});

})();