'use strict';
const $=id=>document.getElementById(id), reduced=matchMedia('(prefers-reduced-motion: reduce)'),stage=document.querySelector('.scene'),frame=document.querySelector('.frame');
const hit=$('hit'),light=$('lights'),slide=$('slide'),timeKey=$('timeKey'),motion=$('motion'),tour=$('tour'),dialog=$('card');
const state='yard', names={dusk:'노을',morning:'아침',day:'낮',night:'밤'};
let mode=houseClock.read(),phase=houseClock.resolve(mode),first=true;
const tell=data=>parent!==window&&parent.postMessage(data,location.origin);
for(let i=0;i<19;i++){
 const a=document.createElement('i');
 a.style.cssText='left:'+((i*37+7)%100)+'%;animation-duration:'+(11+(i*53%90)*.1)+'s;animation-delay:-'+(i*4.32%17)+'s;width:'+(1+i%3)+'px;height:'+(1+i%3)+'px;';
 $('snow').append(a)
}
const viewport=$('view'),wide=$('wide');
// Camera stops use a single 1983 × 793 painting. Keep the same active aperture as the film.
const center=.5,limit=1;let edgeL,edgeR,distance;
let span=1408,origin=0;
$('props').append(hit);const project=px=>(px-origin)/span;
function fit(){
 const w=viewport.clientWidth,h=viewport.clientHeight;
 if(!w||!h)return;
 const scale=Math.max(w/1408,h/792);
 edgeL=1+w/scale/2;edgeR=1982-w/scale/2;distance=edgeR-edgeL;
 const top=(h-793*scale)/2;
 hit.style.top=(top+210*scale)+'px';hit.style.height=(360*scale)+'px';
 $('porch').style.top=(top+187*scale)+'px';$('porch').style.height=(55*scale)+'px';
 $('seat').style.top=(top+490*scale)+'px';$('seat').style.height=(148*scale)+'px';
 span=w/scale;wide.style.width=(1983*scale)+'px';wide.style.height=(793*scale)+'px';
 wide.style.top=(h-793*scale)/2+'px';
 hit.style.width=(180*scale)+'px';$('seat').style.width=(284*scale)+'px';$('porch').style.width=(89*scale)+'px';
 position(offset)
}
let offset=center,turn=0,gliding=false,looping=false,hand=null,entering=false;
const caption=()=>Math.abs(offset-center)<.075?'현관 앞':offset<center?'장독대 쪽':'감나무 쪽';
function position(value){
 offset=Math.max(0,Math.min(limit,value));
 const mid=956.5;
 origin=(offset<.5?edgeL+(mid-edgeL)*offset*2:mid+(edgeR-mid)*(offset-.5)*2)-span/2;wide.style.transform='translate3d('+(-100*origin/1983)+'%,0,0)';
 
 props();const x=project(882);
 hit.style.left=(x*100)+'%';
 hit.hidden=x<.05||x>.95||entering;
 $('place').textContent=names[phase]+'　·　'+caption();
}
function cancelPan(){
 cancelAnimationFrame(turn);gliding=false;looping=false;hand=null;entering=false;
 tour.textContent='천천히 둘러보기';
 if(state==='yard'){position(offset)}
}
function route(list,end){
 let index=0,from=offset,start=performance.now();gliding=true;
 function frame(now){
  const [next,ms]=list[index];
  const t=Math.min(1,Math.max(0,(now-start)/ms));
  position(from+(next-from)*(.5-.5*Math.cos(Math.PI*t)));
  if(t===1){
   if(++index===list.length){gliding=false;end?.();return}
   from=next;start=now
  }
  turn=requestAnimationFrame(frame)
 }
 turn=requestAnimationFrame(frame)
}
function choose(x){
 
 cancelPan();
 if(stop||reduced.matches||Math.abs(x-offset)<.01){position(x);return}
 route([[x,680+1850*Math.abs(x-offset)]])
}
tour.onclick=()=>{
 if(stop)freeze(false);if(looping){cancelPan();return}
 cancelPan();looping=true;tour.textContent='여기서 멈추기';
 const points=offset>center+.1?[limit,0]:[0,limit];
 const [a,b]=points;
 route([[a,Math.max(160,Math.abs(offset-a)*5000)],[a,1300],[b,9450],[b,1550],[center,5000]],cancelPan)
};
function enterDoor(){
 if(entering)return;panels('');
 cancelPan();
 if(stop||reduced.matches||Math.abs(offset-center)<.002){position(center);tell('enterHouse');return}
 entering=true;
 route([[center,680+1830*Math.abs(offset-center)]],()=>{entering=false;tell('enterHouse')})
}
function down(e){
 if(state!=='yard'||!e.isPrimary||e.button!==0)return;
 cancelPan();hand={x:e.clientX,start:offset,id:e.pointerId,moved:false};
 if(e.currentTarget===viewport)viewport.setPointerCapture(e.pointerId)
}
function drag(e){
 if(!hand||e.pointerId!==hand.id)return;
 const dx=e.clientX-hand.x;
 if(!hand.moved&&Math.abs(dx)<6)return;
 if(!hand.moved)viewport.setPointerCapture(e.pointerId);avoidClick=performance.now()+250;
 hand.moved=true;position(hand.start-dx*span/(distance*viewport.clientWidth))
}
viewport.onpointerdown=down;hit.onpointerdown=down;hit.style.touchAction='pan-y pinch-zoom';
window.addEventListener('pointermove',drag);
window.addEventListener('pointerup',()=>{hand=null});
window.addEventListener('pointercancel',()=>{hand=null});
window.addEventListener('keydown',e=>{
 if(e.target.tagName==='INPUT'||$('card').open||state!=='yard'||e.altKey||e.ctrlKey||e.metaKey||e.repeat||window.scrollY>viewport.parentElement.offsetHeight)return;
 if(e.key==='Escape'){cancelPan();return}
 if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
 e.preventDefault();choose(e.key==='ArrowLeft'?(offset>center+.08?center:0):(offset<center-.08?center:limit))
});

const vIcon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+d+'</svg>';
const drawings=[
'<path d="M6 4h12l1 2H5zM7 6c0 3-4 4-4 8 0 3 2 6 4 7h10c2-1 4-4 4-7 0-4-4-5-4-8M4 11h16M4 17h16"/>',
'<path d="M12 2 5 10h3l-5 7h18l-5-7h3zM12 17v5"/>',
'<rect height="16" width="17" x="3.5" y="4" rx="1"/><path d="M12 4v16M4 10.5h16M2 21h20"/>',
'<path d="M5 8 18 2"/><rect height="13" rx="2.4" width="20" x="2" y="8"/><circle cx="8.3" cy="14.5" r="3.2"/><path d="M14 13h5m-5 3h3"/>'];
const brightness={room:85,yard:100},remember={room:85,yard:100};
let scope=1,stop=false,roomStart=null,avoidClick=0;

function brightnessNow(){
 
 const lev=brightness[state];
 $('bright').value=lev;$('pct').textContent=lev+'%';$('power').setAttribute('aria-pressed',String(lev>0));
 const wash=$('wash'),x=project(882)*100;
 wash.style.background=state==='yard'?'radial-gradient(ellipse 13% 10% at '+x+'% 23%,#160e1d 1%,#473758 28%,transparent 90%),radial-gradient(ellipse 33% 85% at '+x+'% 48%,#5d485b 5%,#958792 55%,transparent 100%),#e1dce8':'linear-gradient(110deg,#3d3049,#69516a)';
 wash.style.opacity=(100-lev)*.009;
}
function track(){
 const q=(offset<center?.5*offset/center:.5+.5*(offset-center)/(limit-center));
 slide.value=Math.round(1000*q);
 slide.setAttribute('aria-valuetext',caption());
 $('lSide').setAttribute('aria-pressed',String(q<.08));$('rSide').setAttribute('aria-pressed',String(q>.92))
}
function props(){
 const x=project(882),seatX=project(1472);
 $('porch').style.left=100*x+'%';$('seat').style.left=100*seatX+'%';
 $('porch').hidden=x<.06||x>.94||entering;
 $('seat').hidden=seatX<.027||seatX>.973||entering;
 brightnessNow();track();

}
function panels(key){
 const dim=key==='light',clock=key==='time';
 $('dimmer').hidden=!dim;$('clockBox').hidden=!clock;
 timeKey.setAttribute('aria-expanded',String(clock));light.setAttribute('aria-expanded',String(dim));

}
function freeze(v){
 stop=v;stage.classList.toggle('frozen',v);
 if(v&&gliding)cancelPan();
 motion.innerHTML=vIcon(v?'<path d="M8 5l11 7-11 7z"/>':'<path d="M8 6v12m8-12v12"/>');
 motion.setAttribute('aria-label',v?'풍경 재생':'풍경 일시정지');
 motion.title=motion.getAttribute('aria-label');
}
function loadPhase(){
 phase=houseClock.resolve(mode);
 const url='../portrait/'+phase+'-wide.webp';
 wide.onload=()=>{if(first){fit();first=false;tell('roomReady')}};
 wide.onerror=()=>tell('roomFailed');
 if(wide.getAttribute('src')!==url)wide.src=url;document.body.style.setProperty('--land','url('+url+')');
 position(offset);
 timeKey.setAttribute('aria-label','시간대 선택 · '+names[phase]);
 for(const b of $('clockBox').children)b.setAttribute('aria-pressed',String(mode===b.dataset.mode))
}
for(const b of $('clockBox').children)b.onclick=()=>{mode=b.dataset.mode;panels('');loadPhase();tell({kind:'roomTime',value:mode});timeKey.focus()};
setInterval(()=>{if(!document.hidden&&phase!==houseClock.resolve(mode)){loadPhase();tell({kind:'roomTime',value:mode})}},15000);
$('out').onclick=()=>tell('goHome');
$('lSide').innerHTML=vIcon(drawings[0])+'장독대';
$('rSide').innerHTML=vIcon(drawings[1])+'감나무';
hit.onclick=$('into').onclick=enterDoor;
$('porch').onclick=()=>light.click();
$('seat').onclick=()=>{
 cancelPan();panels('');
 $('detailImage').src=wide.src;$('detailImage').alt='감나무와 벤치';
 $('location').textContent='마당　/　감나무 아래';
 $('concept').textContent='잠시 앉아 갈까요?';
 $('why').textContent='이대로 쉬어도 좋고, 오늘 마음에 남은 감정을 돌아봐도 좋습니다.';
 dialog.showModal()
};
$('rest').onclick=()=>dialog.close();
$('endDay').onclick=()=>dialog.close();
$('lSide').onclick=()=>{panels('');choose(0)};
$('rSide').onclick=()=>{panels('');choose(limit)};
slide.oninput=e=>{panels('');const q=+e.target.value/1000;cancelPan();position(q<=.5?2*q*center:center+(q-.5)*2*(limit-center))};
timeKey.onclick=()=>panels($('clockBox').hidden?'time':'');
light.onclick=()=>{if(state==='yard')cancelPan();panels($('dimmer').hidden?'light':'')};
$('bright').oninput=e=>{brightness[state]=+e.target.value;if(brightness[state])remember[state]=brightness[state];brightnessNow()};
$('power').onclick=()=>{brightness[state]=brightness[state]?0:remember[state];brightnessNow()};
motion.onclick=()=>{panels('');freeze(!stop)};
for(const name of ['seat','porch'])$(name).onpointerdown=down;
function fullUI(on){
 frame.classList.toggle('wideMode',on);document.body.classList.toggle('big',on);
 $('full').title=on?'전체 화면 닫기':'전체 화면';
 $('full').setAttribute('aria-label',$('full').title);
 $('corners').setAttribute('d',on?'M4 9h5V4m6 0v5h5M9 20v-5H4m16 0h-5v5':'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5');
}
function exitBig(){if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});fullUI(false)}
$('full').onclick=()=>{
 if(frame.classList.contains('wideMode')){exitBig();return}
 fullUI(true);if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>fullUI(false))
};
document.addEventListener('fullscreenchange',()=>fullUI(!!document.fullscreenElement));
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog.open){panels('');if(frame.classList.contains('wideMode'))exitBig()}});
stage.addEventListener('click',e=>{if(performance.now()<avoidClick){e.preventDefault();e.stopImmediatePropagation()}},true);
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#clockBox,#dimmer,#lights,#timeKey,#porch'))panels('')});
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelPan()});
for(const k of ['porch','seat','hit']){
 const mark=document.createElement('span');mark.className='reflex';mark.setAttribute('aria-hidden','true');$(k).append(mark);
}
$('seat').classList.add('source');stage.classList.add('soft');
$('full').hidden=!document.fullscreenEnabled;tour.hidden=reduced.matches;viewport.hidden=false; $('props').hidden=false;
new ResizeObserver(fit).observe(viewport);fit();freeze(false);loadPhase();

if(parent!==window){
 document.body.classList.add('loading');
 window.addEventListener('message',e=>{
  if(e.source===parent&&e.origin===location.origin&&e.data==='arrived')document.body.classList.remove('loading')
 })
}
