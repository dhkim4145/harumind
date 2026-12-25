(()=>{
'use strict';
const get=id=>document.getElementById(id),modal=get('journey'),film=get('film'),screen=get('cinema'),holder=get('inside');
const skip=get('skipFilm'),hold=get('hold'),vol=get('volume'),note=get('note'),exit=get('exitPath'),veil=get('veil'),ctx=veil.getContext('2d');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const base='house/portrait/',revision='house/arrival/';
const cue=document.createElement('audio');
cue.id='discovery';cue.preload='none';cue.src=revision+'HARUMIND_Find_R01.mp3';
document.body.append(cue);
function bindDiscovery(doc){
 const target=doc.getElementById(room()?'toolSheet':'card');
 if(!target)return;
 // Only a successful dialog opening counts. Drags, hover and closing the sheet stay silent.
 const observer=new MutationObserver(entries=>{
   if(!entries.some(change=>change.oldValue===null)||!target.open||quiet||document.hidden||
      !screen.hidden||frame?.contentDocument!==doc)return;
   if(target.id==='toolSheet'&&!['puzzle','tick'].includes(target.dataset.tool))return;
   cue.pause();cue.currentTime=0;
   const radio=broadcast();
   cue.volume=onAir||(radio&&!radio.paused) ? .38 : .82;
   cue.play().catch(()=>{});
 });
 observer.observe(target,{attributes:true,attributeOldValue:true,attributeFilter:['open']});
}
let space='',frame=null,entry,ready=false,waiting=false,rev=0,loop,watchdog,prev,quiet=true,bed,volumeButton;
const room=()=>space==='room';
let onAir=false,globeOpen=false;
const broadcast=()=>frame?.contentDocument?.getElementById('broadcast');
function muteView(){
 film.muted=quiet;
 if(quiet)cue.pause();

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
 bed.volume=room()?(onAir||(radio && !radio.paused) ? .095 : .58)*(period==='night' ? .76 : 1):.78
}
function hush(){if(bed){bed.pause();bed=null}}
function ambient(){
 hush();if(globeOpen||quiet||document.hidden||!screen.hidden||!space)return;
 const a=bed=new Audio(room()?'house/dec/sounds/layers/living.mp3':'house/yard/'+period+'-air.mp3');
 a.loop=room();mix();
 a.play().catch(()=>{if(bed===a){hush();quiet=true;muteView()}})
}
function toggle(){quiet=!quiet;if(!quiet&&!cue.readyState)cue.load();muteView();ambient()}
vol.onclick=toggle;
const exp=get('expand');
let innerFull;
function fullState(){
 const active=!!document.fullscreenElement;
 for(const btn of [exp,innerFull]){
  if(!btn)continue;
  btn.hidden=!document.fullscreenEnabled;
  btn.title=active?'전체 화면 종료':'전체 화면';
  btn.setAttribute('aria-label',btn.title);
  btn.querySelector('path').setAttribute('d',active?'M4 9h5V4m6 0v5h5M9 20v-5H4m16 0h-5v5':'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5');
 }
}
async function fullscreen(){
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{msg('여기서는 전체 화면을 사용할 수 없어요.')}
 fullState()
}
exp.onclick=fullscreen;fullState();document.addEventListener('fullscreenchange',fullState);
function linkFull(doc){innerFull=doc.getElementById('full');if(innerFull)innerFull.onclick=fullscreen;fullState()}

function msg(s=''){note.textContent=s;note.hidden=!s}
function reset(){
 ++rev;globeOpen=false;onAir=false;clearTimeout(watchdog);cancelAnimationFrame(loop);
 innerFull=null;cue.pause();hush();broadcast()?.pause();volumeButton=null;film.onended=film.onerror=film.onplaying=null;
 film.pause();film.removeAttribute('src');film.load();holder.getAnimations().forEach(a=>a.cancel());
 screen.getAnimations().forEach(a=>a.cancel());holder.replaceChildren();frame=null;
 ready=waiting=false;holder.style.opacity='0';holder.inert=true;screen.hidden=false;screen.inert=false;
 screen.classList.remove('resolving');
}
function playback(){
 if(film.ended||waiting)return;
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
 function tint(){if(film.paused)return;if(innerWidth>innerHeight*.52&&film.readyState>=2&&Math.abs(film.currentTime-last)>.26){ctx.drawImage(film,0,0,18,18);last=film.currentTime}if(innerWidth>innerHeight*.52)loop=requestAnimationFrame(tint)}
 tint()
};
hold.onclick=()=>{if(film.paused)play();else film.pause();playback()};
skip.onclick=()=>{if(waiting)visit(space,false);else finish()};
function fail(){
 if(!waiting||ready)return;
 screen.classList.remove('resolving');
 msg('풍경을 불러오지 못했어요.');skip.disabled=false;skip.textContent='다시 시도'
}
function finish(full=false){
 if(waiting||!space)return;
 waiting=true;screen.classList.add("resolving");film.pause();skip.disabled=hold.disabled=vol.disabled=true;
 if(ready)join(full);else{msg(room()?'거실을 준비하고 있어요.':'마당을 준비하고 있어요.');watchdog=setTimeout(fail,11000)}
}
async function join(full){
 if(!frame||!waiting||!ready||screen.inert)return;
 const token=rev;clearTimeout(watchdog);msg();screen.inert=true;
 const doc=frame.contentDocument;
 bindDiscovery(doc);
 if(room()){
  const style=doc.createElement('style');
  style.textContent='.waiting #receiver:after{animation:none!important;opacity:0}';
  doc.head.append(style)
 }
 volumeButton=doc.getElementById('audio') || doc.createElement('button');
 if(room()){
  volumeButton.className='roomAudio';volumeButton.type='button';
  doc.getElementById('timePanel').append(volumeButton);
  for(const ev of ['play','playing','pause','ended','error'])broadcast().addEventListener(ev,mix)
 }
 volumeButton.onclick=toggle;muteView();
 const animations=[];
 linkFull(doc);
 if(!reduce.matches&&screen.animate){
  animations.push(screen.animate([{opacity:1},{opacity:0}],{duration:full?(room()?850:620):300,fill:'both'}))
 }
 holder.style.opacity='1';
 if(!room()&&full)frame.contentWindow.postMessage('arrived',location.origin);
 await Promise.allSettled(animations.map(a=>a.finished));animations.forEach(a=>a.cancel());
 if(token!==rev)return;
 screen.hidden=true;holder.inert=frame.inert=false;modal.setAttribute('aria-label',frame.title);
 frame.contentWindow.focus();frame.contentWindow.postMessage('arrived',location.origin);ambient()
}
function visit(next,walk=true){
 reset();space=next;clock();const token=rev;
 const path=room()?'room.html':'yard.html';
 const cover=room()||!walk?base+period+'-yard.jpg':base+period+'-path.jpg';
 const label=room()?'마당으로':'골목으로';
 exit.setAttribute('aria-label',label);skip.textContent=room()?'거실로 바로 가기':'마당까지 건너뛰기';
 modal.setAttribute('aria-label',room()?'현관에서 거실로':'마당으로 가는 길');
 screen.querySelector('.above span').textContent=modal.getAttribute('aria-label');
 film.setAttribute('aria-label',modal.getAttribute('aria-label'));
 hold.disabled=vol.disabled=skip.disabled=false;
 ctx.clearRect(0,0,18,18);veil.style.backgroundImage='url('+cover+')';film.poster=cover;
 frame=document.createElement('iframe');frame.allowFullscreen=true;if(room())frame.allow='fullscreen; autoplay; encrypted-media; picture-in-picture';frame.inert=true;frame.title=room()?'하루마음의 집 · 겨울 거실':'하루마음의 집 · 겨울 마당';
 if(room()&&walk&&!reduce.matches){
   const from=base+period+'-yard.jpg';
   film.style.background='center / cover url('+from+')'
 }else film.style.background='none';
 const src=(room()?'house/yard/':revision)+path+(room()?'?v=sg1&time=':'?v=7&time=')+mode+'&arrival='+period;
 frame.src=src;holder.replaceChildren(frame);
 
 msg();muteView();exit.focus({preventScroll:true});
 if(!walk||reduce.matches){finish();return}
 film.onended=()=>{if(rev===token)finish(true)};
 film.onerror=()=>{if(rev===token)finish()};
 film.src=(room()?base:revision)+period+(room()?'-b.mp4?v=3':'-a.mp4?v=3');play()
}
function enter(e){
 e.preventDefault();if(space)return;
 entry=e.currentTarget.closest('dialog')?get('openSpaces'):e.currentTarget;
 get('spaceMenu').close();get('audio').pause();prev=mode;
 const r=get('newScene').getBoundingClientRect();
 modal.showModal();
 if(!reduce.matches&&modal.animate&&r.width&&r.height){
  const x=Math.max(0,r.left),y=Math.max(0,r.top);
  const crop='inset('+y+'px '+Math.max(0,innerWidth-r.right)+'px '+Math.max(0,innerHeight-r.bottom)+'px '+x+'px round 3px)';
  modal.animate([{clipPath:crop,opacity:0},{opacity:1,offset:.4},{clipPath:'inset(0px 0px 0px 0px round 0px)',opacity:1}],{duration:790,easing:'cubic-bezier(.32,0,.18,1)'});
 }
 history.pushState({homeWalk:'yard'},'',location.href);visit('yard')
}
function goIn(){
 if(space!=='yard'||!screen.hidden)return;
 history.pushState({homeWalk:'room'},'',location.href);visit('room')
}
function leave(){
 if(!space)return;
 reset();space='';quiet=true;modal.close();if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});clock();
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
 if(e.origin!==location.origin||!frame?.isConnected||e.source!==frame.contentWindow)return;
 const d=e.data;
 if(room()&&d?.kind==='snowGlobe'){globeOpen=!!d.open;if(globeOpen){cue.pause();hush()}else ambient();return}
 if(room()&&d?.kind==='roomBroadcast'&&typeof d.playing==='boolean'){onAir=d.playing;mix();return}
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
 if(document.hidden){film.pause();cue.pause();hush()}else{clock();ambient()}
});
reduce.addEventListener('change',()=>{if(reduce.matches&&space&&!waiting)finish()});
window.addEventListener('pagehide',()=>{if(room())frame?.contentWindow?.postMessage('stopRoomBroadcast',location.origin);onAir=false;innerFull=null;cue.pause();hush();broadcast()?.pause();film.pause()});
})();

