(()=>{
'use strict';
const get=id=>document.getElementById(id),modal=get('journey'),film=get('film'),screen=get('cinema'),holder=get('inside');
const skip=get('skipFilm'),hold=get('hold'),vol=get('volume'),note=get('note'),exit=get('exitPath'),veil=get('veil'),ctx=veil.getContext('2d');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const base='house/yard/';
let space='',frame=null,entry,ready=false,waiting=false,rev=0,loop,watchdog,prev,quiet=true,bed,volumeButton;
const room=()=>space==='room';
const broadcast=()=>frame?.contentDocument?.getElementById('broadcast');
function muteView(){
 film.muted=quiet;
 for(const btn of [vol,volumeButton]){
   if(!btn)continue;
   btn.setAttribute('aria-label',quiet?'환경음 켜기':'환경음 끄기');
   btn.setAttribute('aria-pressed',String(!quiet));
   if(btn!==vol)(btn.querySelector('span')||btn).textContent=btn.getAttribute('aria-label');
   const mark=btn.querySelector('#soundInk, #ink');
   if(mark)mark.setAttribute('d',quiet?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8M19 5q7 7 0 14');
 }

}
function mix(){
 if(!bed)return;
 const radio=broadcast();
 bed.volume=room()?(radio && !radio.paused ? .095 : .58)*(period==='night' ? .76 : 1):.78
}
function hush(){if(bed){bed.pause();bed=null}}
function ambient(){
 hush();if(quiet||document.hidden||!screen.hidden||!space)return;
 const a=bed=new Audio(room()?'house/dec/sounds/layers/living.mp3':base+period+'-air.mp3');
 a.loop=room();mix();
 a.play().catch(()=>{if(bed===a){hush();quiet=true;muteView()}})
}
function toggle(){quiet=!quiet;muteView();ambient()}
vol.onclick=toggle;
function msg(s=''){note.textContent=s;note.hidden=!s}
function reset(){
 ++rev;clearTimeout(watchdog);cancelAnimationFrame(loop);
 hush();broadcast()?.pause();volumeButton=null;film.onended=film.onerror=film.onplaying=null;
 film.pause();film.removeAttribute('src');film.load();holder.getAnimations().forEach(a=>a.cancel());
 screen.getAnimations().forEach(a=>a.cancel());holder.replaceChildren();frame=null;
 ready=waiting=false;holder.style.opacity='0';holder.inert=true;screen.hidden=false;screen.inert=false;
}
function playback(){
 get('hold').querySelector('span').textContent=film.paused?'계속 보기':'잠시 멈춤';
 get('holdInk').setAttribute('d',film.paused?'M6 4v16l13-8z':'M8 5v14M16 5v14')
}
function play(){
 const id=rev;
 film.play().catch(e=>{
  if(id!==rev||waiting||e.name==='AbortError')return;
  if(e.name==='NotSupportedError'){finish();return}
  msg('계속 보기를 눌러 주세요.');playback()
 })
}
film.onpause=()=>{cancelAnimationFrame(loop);playback()};
film.onplay=()=>{msg();playback();cancelAnimationFrame(loop);let last=-1;
 function tint(){if(film.paused)return;if(film.readyState>=2&&Math.abs(film.currentTime-last)>.1){ctx.drawImage(film,0,0,18,18);last=film.currentTime}loop=requestAnimationFrame(tint)}
 tint()
};
hold.onclick=()=>{if(film.paused)play();else film.pause();playback()};
skip.onclick=()=>{if(waiting)visit(space,false);else finish()};
function fail(){
 if(!waiting||ready)return;
 msg('풍경을 불러오지 못했어요.');skip.disabled=false;skip.textContent='다시 시도'
}
function finish(full=false){
 if(waiting||!space)return;
 waiting=true;film.pause();skip.disabled=hold.disabled=vol.disabled=true;
 if(ready)join(full);else{msg(room()?'거실을 준비하고 있어요.':'마당을 준비하고 있어요.');watchdog=setTimeout(fail,11000)}
}
async function join(full){
 if(!frame||!waiting||!ready||screen.inert)return;
 const token=rev;clearTimeout(watchdog);msg();screen.inert=true;
 const doc=frame.contentDocument;
 volumeButton=doc.getElementById('audio') || doc.createElement('button');
 if(room()){
  volumeButton.className='roomAudio';volumeButton.type='button';
  doc.getElementById('timePanel').append(volumeButton);
  for(const ev of ['play','playing','pause','ended','error'])broadcast().addEventListener(ev,mix)
 }
 volumeButton.onclick=toggle;muteView();
 const animations=[];
 if(!reduce.matches&&screen.animate){
  if(full&&room()){
   const area=film.getBoundingClientRect(),p=doc.getElementById('panorama').getBoundingClientRect();
   const unit=p.width/1850,endWidth=(1.445-(1-2.22/4.34+.95652*(1-Math.exp(-1.5978))))/.226;
   const z=area.width/(852*1.14*unit*endWidth);
   const x=area.left+area.width/2-z*(p.left+unit*(878+426*1.14));
   const y=area.top+area.height/2-z*(p.top+unit*1846*.348*1.14);
   if(Number.isFinite(z)&&z>0)animations.push(holder.animate([{transform:'translate('+x+'px,'+y+'px) scale('+z+')'},{transform:'none'}],{duration:1450,easing:'cubic-bezier(.45,0,.22,1)',fill:'both'}))
  }
  animations.push(screen.animate([{opacity:1},{opacity:0}],{duration:full?490:250,fill:'both'}))
 }
 holder.style.opacity='1';await Promise.allSettled(animations.map(a=>a.finished));animations.forEach(a=>a.cancel());
 if(token!==rev)return;
 screen.hidden=true;holder.inert=frame.inert=false;modal.setAttribute('aria-label',frame.title);
 frame.contentWindow.focus();frame.contentWindow.postMessage('arrived',location.origin);ambient()
}
function visit(next,walk=true){
 reset();space=next;clock();const token=rev;
 const path=room()?'room.html':'yard.html';
 const cover=room()?base+period+'-yard.jpg':houseClock.cover(period);
 const label=room()?'마당으로':'골목으로';
 exit.setAttribute('aria-label',label);skip.textContent=room()?'거실로 바로 가기':'마당까지 건너뛰기';
 modal.setAttribute('aria-label',room()?'현관에서 거실로':'마당으로 가는 길');
 screen.querySelector('.above span').textContent=modal.getAttribute('aria-label');
 film.setAttribute('aria-label',modal.getAttribute('aria-label'));
 hold.disabled=vol.disabled=skip.disabled=false;
 ctx.clearRect(0,0,18,18);veil.style.backgroundImage='url('+cover+')';film.poster=cover;
 frame=document.createElement('iframe');frame.allowFullscreen=true;frame.inert=true;frame.title=room()?'하루마음의 집 · 겨울 거실':'하루마음의 집 · 겨울 마당';
 frame.src=base+path+'?v=7&time='+mode+'&arrival='+period;holder.replaceChildren(frame);
 msg();muteView();exit.focus({preventScroll:true});
 if(!walk||reduce.matches){finish();return}
 film.onended=()=>{if(rev===token)finish(true)};
 film.onerror=()=>{if(rev===token)finish()};
 film.src=base+period+(room()?'-b.mp4?v=7':'-a.mp4?v=7');play()
}
function enter(e){
 e.preventDefault();if(space)return;
 entry=e.currentTarget.closest('dialog')?get('openSpaces'):e.currentTarget;
 get('spaceMenu').close();get('audio').pause();prev=mode;
 modal.showModal();history.pushState({homeWalk:'yard'},'',location.href);visit('yard')
}
function goIn(){
 if(space!=='yard'||!screen.hidden)return;
 history.pushState({homeWalk:'room'},'',location.href);visit('room')
}
function leave(){
 if(!space)return;
 reset();space='';quiet=true;modal.close();clock();
 if(mode!==prev)chooseTime(mode,false);
 entry?.focus({preventScroll:true})
}
function back(){if(!space)return;if(history.state?.homeWalk)history.back();else leave()}
exit.onclick=back;modal.oncancel=e=>{e.preventDefault();back()};
window.addEventListener('popstate',e=>{
 const to=e.state?.homeWalk;
 if(!to){leave();return}
 if(!modal.open){get('spaceMenu').close();modal.showModal()}
 if(to===space)return;
 visit(to==='room'?'room':'yard',false)
});
window.addEventListener('message',e=>{
 if(e.origin!==location.origin||!frame||e.source!==frame.contentWindow)return;
 const d=e.data;
 if(d==='goHome'){back();return}
 if(d==='enterHouse'){goIn();return}
 if(d?.kind==='roomTime'&&houseClock.valid(d.value)){chooseTime(d.value);if(!room())ambient();else mix();return}
 if(d==='roomFailed'){fail();return}
 if(d==='roomReady'&&!ready){ready=true;if(waiting)join(false)}
});
get('roomShortcut').onclick=enter;
document.querySelectorAll('[data-arrive]').forEach(a=>a.onclick=enter);
document.addEventListener('visibilitychange',()=>{
 if(!space)return;
 if(document.hidden){film.pause();hush()}else{clock();ambient()}
});
reduce.addEventListener('change',()=>{if(reduce.matches&&space&&!waiting)finish()});
window.addEventListener('pagehide',()=>{hush();broadcast()?.pause();film.pause()});
})();
