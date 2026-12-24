'use strict';
const $=id=>document.getElementById(id);
const room=$('room'),stage=$('view'),panorama=$('panorama'),motion=$('motion');
const bar=document.querySelector('#controls input'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
if(new URLSearchParams(location.search).get('still')==='1'){
 document.documentElement.classList.add('reduce-arrival');
}
const clamp=n=>Math.max(0,Math.min(1,n));
// Each setting replaces its previous value. No visit or interaction history.
function roomSetting(name){
 const key='harumind.arrival.r11.'+name;
 let initial=null,pending=null,timer=0;
 try{initial=JSON.parse(localStorage.getItem(key))}catch{}
 function flush(){
   clearTimeout(timer);
   if(pending===null)return;
   try{localStorage.setItem(key,JSON.stringify(pending))}catch{}
   pending=null;
 }
 // A mobile browser may freeze the tab before the next timeout.
 document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
 window.addEventListener('pagehide',flush);
 return {initial,flush,save(value,immediate=false){
   pending=value;
   clearTimeout(timer);
   if(immediate)flush();
   else timer=setTimeout(flush,160);
 }};
}
const viewpoint=roomSetting('wide-view'),lightSetting=roomSetting('wide-lamp');
let position=innerWidth/innerHeight<1.44 ? 1 : .5;
let frame=0,drag=null,hideTimer=0,visited=false,usingRange=false,ready=false;
const toolSheet=$('toolSheet');
const tools={
 puzzle:{place:'창가의 퍼즐북',title:'스도쿠',text:'한 칸씩 천천히 채워 볼까요?',url:'https://sudoku.harumind.kr/'},
 tick:{place:'책장의 탁상시계',title:'타이머',text:'얼마 동안 집중해 볼까요?',url:'https://timer.harumind.kr/'}
};
let propTap=null;
for(const prop of document.querySelectorAll('.prop')){
 prop.addEventListener('click',e=>{
   const tapped=e.detail===0||propTap===prop;
   propTap=null;
   if(!tapped||toolSheet.open||!ready)return;
   stop();clearTimeout(hideTimer);
   const tool=tools[prop.id];
   toolSheet.dataset.tool=prop.id;
   $('toolPlace').textContent='거실　/　'+tool.place;
   $('toolTitle').textContent=tool.title;
   $('toolText').textContent=tool.text+' 새 탭에서 열립니다.';
   $('visit').href=tool.url;
   $('visit').setAttribute('aria-label','도구 열기 · '+tool.title+' (새 탭)');
   toolSheet.showModal();
 });
}
$('stay').onclick=$('visit').onclick=()=>toolSheet.close();
toolSheet.addEventListener('close',()=>reveal());
toolSheet.addEventListener('click',e=>{if(e.target===toolSheet)toolSheet.close()});


const radio=connectRadio(),lamp=connectLamp(lightSetting);
$('guide').hidden=true;
let width,height;
function resize(){width=stage.clientWidth;height=stage.clientHeight;render(position)}
function render(p){
 position=clamp(p);
 const weight=Math.abs(2*position-1);
 const z=Math.max(height/941,width/1672)*(1+.165*weight*weight);
 const space=Math.max(0,1672*z-width),more=941*z-height;
 const x=space*position,y=more*(.5+.27*(1-position*2));
 panorama.style.transform='translate3d('+(-x)+'px,'+(-y)+'px,0) scale('+z+')';
 const edge=(x+width)/z;
 room.classList.toggle('byWindow',position<.42);
 $('puzzle').hidden=x/z>397;
 $('tick').hidden=edge<1453;
 radio.pan(edge+128);lamp.pan(edge);
 bar.value=Math.round(100*position);bar.setAttribute('aria-valuetext',position<.25?'창가':position>.75?'라디오 쪽':'거실 가운데');
 $('left').classList.toggle('active',position<.25);
 $('right').classList.toggle('active',position>.75);
}
function stop(){cancelAnimationFrame(frame);frame=0}
function glide(target,ms){
 stop();const from=position,diff=clamp(target)-from,t0=performance.now();
 if(reduced.matches||Math.abs(diff)<.001){render(target);viewpoint.flush();return}
 function tick(now){const t=clamp((now-t0)/ms);render(from+diff*(1-Math.pow(1-t,3)));if(t<1)frame=requestAnimationFrame(tick);else {frame=0;viewpoint.flush()}}
 frame=requestAnimationFrame(tick);
}
function idle(ms=3500){
 clearTimeout(hideTimer);
 if(!ready||usingRange||drag||!visited||!$('timePanel').hidden)return;
 hideTimer=setTimeout(()=>{if(!room.querySelector(':focus-visible')){room.classList.add('quiet');lamp.close()}},ms);
}
function reveal(ms){room.classList.remove('quiet');idle(ms)}
function tour(p){if(Math.abs(position-p)<.01)p=.5;lamp.close();visited=true;$('guide').hidden=true;reveal();glide(p,840)}
$('left').onclick=()=>tour(0);$('right').onclick=()=>position>.97?radio.open():tour(1);
bar.addEventListener('change',viewpoint.flush);
bar.addEventListener('pointerdown',()=>{lamp.close();usingRange=true;stop();reveal()});
bar.addEventListener('input',()=>{stop();visited=true;$('guide').hidden=true;reveal();render(Number(bar.value)/100)});
for(const name of ['pointerup','pointercancel'])window.addEventListener(name,()=>{if(usingRange){usingRange=false;idle()}});
stage.addEventListener('pointerdown',e=>{
 if(!ready||!e.isPrimary||e.button!==0)return;
 stop();clearTimeout(hideTimer);
 const onRadio=radio.begin(e),onLamp=e.target===$('shade');
 propTap=e.target.closest(".prop");
 (propTap|| (onRadio?$("receiver"):onLamp?$("shade"):stage)).setPointerCapture(e.pointerId);
 drag={object:propTap,onRadio,onLamp,light:lamp.value,id:e.pointerId,x:e.clientX,y:e.clientY,p:position,last:e.timeStamp,v:0,moved:false};
});
stage.addEventListener('pointermove',e=>{
 if(!drag||e.pointerId!==drag.id)return;
 const dx=e.clientX-drag.x;
 if(Math.hypot(dx,e.clientY-drag.y)>8)propTap=null;
 if(drag.onLamp){
  const dy=drag.y-e.clientY;
  if(!drag.axis){
   if(Math.max(Math.abs(dy),Math.abs(dx))<7)return;
   drag.axis=Math.abs(dy)>Math.abs(dx)?'light':'pan';
  }
  if(drag.axis==='light'){
   lamp.adjust(drag.light+dy/Math.min(210,height*.26)*100);
   return;
  }
 }
 if(drag.onRadio && (Math.abs(dx)>=5||Math.abs(e.clientY-drag.y)>=10))radio.cancelTap();
 if(!drag.moved&&Math.abs(dx)<5)return;
 if(!drag.moved){lamp.close();drag.moved=true;visited=true;$('guide').hidden=true;room.classList.add('quiet')}
 const next=clamp(drag.p-dx/(width*.65));
 const dt=Math.max(1,e.timeStamp-drag.last);
 drag.v=dt>90?0:.45*drag.v+.55*(next-position)/dt;
 drag.last=e.timeStamp;render(next);
});
function release(e){
 if(!drag||drag.id!==e.pointerId)return;
 const d=drag;drag=null;
 if(d.onLamp&&!d.moved){
  if(!d.axis&&e.type==='pointerup'&&Math.hypot(d.y-e.clientY,d.x-e.clientX)<9)lamp.toggle();
  else lamp.finish();
  return;
 }
 if(d.moved){
  const coast=(e.type==='pointerup'&&e.timeStamp-d.last<70&&!reduced.matches)?Math.max(-.38,Math.min(.38,d.v*113)):0;
  let dest=clamp(position+coast);if(Math.abs(dest-.5)<.055)dest=.5;if(Math.abs(d.v)>.0017&&Math.abs(position-d.p)>.16&&!reduced.matches&&e.timeStamp-d.last<65)dest=d.v>0?1:0;if(dest<.055)dest=0;if(dest>.945)dest=1;
  glide(dest,330);
 }else if(d.object||d.onRadio){idle()}else if(e.type==='pointerup'&&Math.abs(d.y-e.clientY)<10){if(room.classList.toggle('quiet'))lamp.close();idle()}
}
for(const ev of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(ev,release);
room.addEventListener('focusin',()=>reveal());
room.addEventListener('focusout',()=>idle());
window.addEventListener('keydown',e=>{
 if($('tuner').open||toolSheet.open||!$('timePanel').hidden||e.target.tagName==='INPUT'||e.ctrlKey||e.metaKey||e.altKey)return;
 if(['ArrowRight','ArrowLeft','Home','End'].includes(e.key)){e.preventDefault();tour(['ArrowRight','End'].includes(e.key)?1:0)}
 if(e.key==='Escape')reveal()
});
const full=$('full');
full.hidden=!document.fullscreenEnabled;
full.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{full.hidden=true}reveal()};
document.addEventListener('fullscreenchange',()=>{
 const f=!!document.fullscreenElement;
 full.title=f?'전체 화면 종료':'전체 화면';full.setAttribute('aria-label',full.title);
 $('corners').setAttribute('d',f?'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5':'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5');resize()
});
resize();
new ResizeObserver(resize).observe(stage);
$('retry').onclick=()=>location.reload();
const key=$('timeKey'),panel=$('timePanel'),choices=[...panel.querySelectorAll('[data-phase]')];
let selected=houseClock.read(),selectedLayer=$('base'),shown='',generation=0;
let frozen=reduced.matches, replay=null, replaying=false;
const label={auto:'자동',morning:'아침',day:'낮',dusk:'노을',night:'밤',replay:'노을 다시 보기'};
const tell=data=>parent!==window&&parent.postMessage(data,location.origin);
function displayClock(){
 const d=new Date();
 $('localTime').textContent=[d.getHours(),d.getMinutes()].map(x=>String(x).padStart(2,'0')).join(':');
 const effective=replaying?'replay':selected;
 key.title='시간대 선택 · '+label[effective];key.setAttribute('aria-label',key.title);
 key.toggleAttribute('data-preview',selected!=='auto');
 for(const b of choices)b.setAttribute('aria-pressed',String(houseClock.homeMode(b.dataset.phase)===effective))
}
// Each exposure is composed in panorama coordinates. The clock blends whole
// scenes, and the lamp crossfades just the indoor contribution within each.
function buildExposure(layer,photo,phase){
 const W=1672,H=941;
 const lit=layer.querySelector('.litView'),unlit=layer.querySelector('.offView');
 const ctx=lit.getContext('2d',{alpha:false,willReadFrequently:true});
 const shadow=unlit.getContext('2d',{alpha:false});
 ctx.drawImage(photo,0,0,W,H);
 const a=ctx.getImageData(0,0,W,H), b=shadow.createImageData(W,H);
 const on=a.data,off=b.data;
 const night=phase==='night',dusk=phase==='dusk',am=phase==='morning';
 const field=(length,c,r)=>Float32Array.from({length},(_,x)=>Math.exp(-(((x-c)/r)**2)));
 const sx=field(W,1018,279),sy=field(H,216,290);
 const bx=field(W,1300,582),by=field(H,440,450);
 const fx=field(W,978,479),fy=field(H,808,132);
 const tx=field(W,285,429),ty=field(H,743,195);
 const wx=field(W,459,775),wy=field(H,515,620);
 const sun=field(2500,1010,271);
 const fade=v=>Math.max(0,Math.min(1,v));
 for(let y=0,i=0;y<H;y++){
   const rim=1018.8, half=61.5+Math.max(0,y-125)*.409;
   const top=fade((y-114)/6),foot=fade((291-y)/4);
   for(let x=0;x<W;x++,i+=4){
     const r=on[i],g=on[i+1],c=on[i+2];
     off[i+3]=255;
     // A change of lamp power can never change the sky, snow or street lamps.
     if(x>=106&&x<858&&y>=50&&y<586){
       off[i]=r;off[i+1]=g;off[i+2]=c;continue
     }
     const h=Math.abs(x-rim), k=h/125;
     const shade=top*foot*fade((half-h+2)/4)*fade((y-114-13*(h/65)**2)/4+(y>157?70:0))*fade((291-y-16*k*k)/4);
     const light=sx[x]*sy[y],books=bx[x]*by[y],floor=fx[x]*fy[y],table=tx[x]*ty[y];
     const ambient=wx[x]*wy[y], L=.263*r+.617*g+.12*c;
     const spill=Math.min(1,.10+.57*light+.48*books+.59*floor+.31*table);
     let R,G,B,dr,dg,db;
     if(night){
       // Leave enough blue skylight for the grain of wood to remain visible.
       const q=.68+.54*ambient;
       dr=5+q*(.187*L+.053*r);dg=9+q*(.246*L+.039*g);db=17+q*(.358*L+.036*c);
       const power=Math.min(1,.17+.84*light+.47*books+.36*floor+.22*table+shade*.38);
       R=dr+(r-dr)*power;G=dg+(g-dg)*power;B=db+(c-db)*power;
     }else if(dusk){
       R=r;G=g;B=c;
       const q=.85+.35*ambient-.23*spill-.20*shade;
       dr=6+q*(.354*r+.25*L);dg=7+q*(.29*g+.248*L);db=18+q*(.23*c+.359*L);
     }else{
       // Glancing warm morning rays, broader cool daylight at noon.
       const ray=am?sun[x+Math.floor(.72*(940-y))]:ambient;
       const A=(am?.75:.91)+.09*ambient+(am?.07:.025)*ray;
       const drop=1-(am?.20:.155)*spill-.34*shade;
       dr=(r*.72+L*.28)*A*drop+(am?6:3);
       dg=(g*.78+L*.22)*A*drop+(am?7:6);
       db=(c*.69+L*.31)*A*drop+(am?7:14);
       const fill=am?(ray*.15+.03)*ambient:.065*ambient;
       dr+=(255-dr)*fill;dg+=(246-dg)*fill;db+=(am?209-db:254-db)*fill;
       const glow=Math.min(1,spill*(am?.86:.70)+shade*.65);
       R=dr+(r-dr)*glow+10*spill;G=dg+(g-dg)*glow+3*spill;B=db+(c-db)*glow-7*spill;
     }
     on[i]=R;on[i+1]=G;on[i+2]=B;
     off[i]=dr;off[i+1]=dg;off[i+2]=db;
   }
 }
 ctx.putImageData(a,0,0);shadow.putImageData(b,0,0);
 layer.dataset.period=phase;
}
async function prepare(layer,phase,n){
 if(layer.dataset.period===phase)return n===generation;
 const img=new Image();
 img.src=phase+'-room.webp';
 try{await img.decode()}catch{
   if(n===generation){$('status').hidden=false;if(!ready)tell('roomFailed')}
   return false
 }
 if(n!==generation)return false;
 buildExposure(layer,img,phase);
 $('status').hidden=true;
 return true;
}
const secondLayer=() => selectedLayer===$('base')?$('next'):$('base');
async function lightScene(phase,initial=false){
 const n=++generation;
 if(phase===shown&&!initial){$('status').hidden=true;return true}
 // A second choice may arrive before the previous crossfade is over.
 if(!initial){
  await Promise.allSettled(selectedLayer.getAnimations().map(a=>a.finished));
  if(n!==generation)return false;
 }
 const layer=initial?selectedLayer:secondLayer();
 if(!await prepare(layer,phase,n)||n!==generation)return false;
 const old=selectedLayer;
 old.style.transition='none';old.style.opacity=1;old.style.zIndex=0;
 layer.style.transition='none';layer.style.opacity=0;layer.style.zIndex=1;
 layer.getBoundingClientRect();
 layer.style.transition=initial||reduced.matches?'none':'opacity 1.15s ease-in-out';
 layer.style.opacity=1;selectedLayer=layer;shown=phase;
 if(initial){
  ready=true;visited=true;room.classList.add('ready');key.disabled=false;resize();reveal(6500);tell('roomReady');
 }
 return true;
}
function stopReplay(){
 if(replay){replay.onfinish=null;replay.cancel()}
 replay=null;replaying=false;
}
async function sunset(){
 stopReplay();replaying=true;displayClock();glide(0,1020);
 const started=lightScene('dusk'),request=generation;
 if(!await started||!replaying||shown!=='dusk'){
  if(request===generation){stopReplay();displayClock()}
  return;
 }
 const layer=secondLayer(),n=generation;
 // Never overwrite the outgoing day scene while it is still visible.
 await Promise.allSettled(selectedLayer.getAnimations().map(a=>a.finished));
 if(!replaying||n!==generation)return;
 if(!await prepare(layer,'night',n)){
   if(n===generation){stopReplay();displayClock()}
   return;
 }
 if(!replaying||n!==generation)return;
 layer.style.transition='none';layer.style.opacity=0;
 selectedLayer.style.zIndex=0;layer.style.zIndex=1;
 replay=layer.animate([{opacity:0,offset:0},{opacity:0,offset:.08},{opacity:1}],{duration:48000,easing:'ease-in-out',fill:'forwards'});
 if(frozen)replay.pause();
 replay.onfinish=()=>{
  layer.style.opacity=1;selectedLayer=layer;shown='night';stopReplay();selected='night';displayClock();tell({kind:'roomTime',value:'night'})
 };
}
function closeTime(focus=false){
 panel.hidden=true;key.setAttribute('aria-expanded','false');if(focus)key.focus({preventScroll:true});reveal()
}
key.onclick=()=>{if(!panel.hidden){closeTime();return}lamp.close();displayClock();panel.hidden=false;key.setAttribute('aria-expanded','true');reveal()};
for(const b of choices)b.onclick=()=>{
 const next=houseClock.homeMode(b.dataset.phase);closeTime(true);stopReplay();
 if(next==='replay'){setMotion(true);sunset();return}
 selected=next;displayClock();lightScene(houseClock.resolve(selected));tell({kind:'roomTime',value:selected});
};
document.addEventListener('pointerdown',e=>{if(!panel.hidden&&!panel.contains(e.target)&&!key.contains(e.target))closeTime()},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden)closeTime(true)});
function setMotion(active){
 frozen=!active;room.classList.toggle('frozen',frozen);
 motion.setAttribute('aria-label',frozen?'풍경과 눈, 김 움직이기':'풍경과 눈, 김 멈추기');
 motion.querySelector('path').setAttribute('d',frozen?'M6 4v16l13-8Z':'M8 5v14M16 5v14');
 if(replay)frozen?replay.pause():replay.play();
}
motion.onclick=()=>setMotion(frozen);setMotion(!frozen);
for(let i=0;i<48;i++){
 const flake=document.createElement('i');
 flake.style.cssText='left:'+((i*37)%99)+'%;animation-duration:'+(10+i*41%11)+'s;animation-delay:-'+(i*34.61%22)+'s;width:'+(1+i%3)+'px;height:'+(1+i%3)+'px;';
 $('snowfall').append(flake);
}
function sync(){
 displayClock();
 if(!document.hidden&&!replaying&&selected==='auto'&&ready&&shown!==houseClock.resolve(selected))lightScene(houseClock.resolve(selected));
}
setInterval(sync,15000);document.addEventListener('visibilitychange',sync);
displayClock();lightScene(houseClock.resolve(selected),true);

window.addEventListener('pointermove',event=>{
 if(event.pointerType==='mouse'&&room.classList.contains('quiet'))reveal(4500);
},{passive:true});
room.addEventListener('focusin',()=>reveal(4500));

if(parent!==window){
  document.documentElement.classList.add('waiting');
  $('home').onclick=e=>{e.preventDefault();if($('tuner').open)radio.close();parent.postMessage('goHome',location.origin)};
  window.addEventListener('message',e=>{
    if(e.source!==parent||e.origin!==location.origin||e.data!=='arrived')return;
    document.documentElement.classList.remove('waiting');
    reveal(8200);
  });
}
