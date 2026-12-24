'use strict';
const $=id=>document.getElementById(id);
const room=$('room'),stage=$('view'),scene=$('scene'),still=$('still'),right=new Image();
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
const viewpoint=roomSetting('view'),lightSetting=roomSetting('lamp');
let position=1;
let frame=0,drag=null,hideTimer=0,visited=false,usingRange=false,ready=false;
right.src='../dec/winter/radio.webp';
const propsArt=new Image();
propsArt.src='props.webp';
function placeObjects(ctx){
 if(!propsArt.naturalWidth)return;
 ctx.save();
 ctx.translate(-83,1446);ctx.scale(.63,.61);
 ctx.shadowColor='#250e08af';ctx.shadowBlur=7;ctx.shadowOffsetY=4;
 // Reuse the book and the clock in the original coordinate space before light passes.
 const book=new Path2D('M61 120 Q157 51 290 55 Q341 54 364 99 Q390 61 484 56 L649 55 L671 73 L822 313 L819 321 L504 341 Q443 371 414 337 Q384 302 302 319 L160 338 L70 300 Z');
 ctx.fillStyle='#713518';ctx.fill(book);ctx.shadowColor='transparent';ctx.clip(book);
 ctx.drawImage(propsArt,0,416,887,410,0,0,887,410);ctx.restore();
 ctx.save();ctx.translate(878,0);ctx.scale(1.14,1.14);ctx.translate(620,957);ctx.scale(.78,.78);
 const body=new Path2D('M109 144 C55 105 87 33 144 34 C191 30 236 91 182 148 Q193 170 164 158 L110 154 Q86 160 93 142 Z');
 ctx.shadowColor='#1f0e03c9';ctx.shadowBlur=9;ctx.shadowOffsetY=4;
 ctx.fillStyle='#613214';ctx.fill(body);ctx.shadowColor='transparent';ctx.clip(body);ctx.drawImage(propsArt,1486,424,288,225,0,0,288,225);ctx.restore()
}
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
window.addEventListener('pagehide',()=>$('broadcast').pause());

// Build one stationary panorama; the viewport moves across this single canvas.
function compose(){
 const ctx=scene.getContext('2d',{alpha:false});
 const s=1.14,origin=878;
 // The reference frames have different sill heights. Align the right-hand floor and window.
 ctx.drawImage(still,0,0);
 ctx.save();ctx.translate(0,3692);ctx.scale(1,-1);
 ctx.drawImage(still,0,1586,852,260,0,1586,852,260);
 ctx.restore();
 // Blend the rug along its diagonal edge, keeping the lamp foot on the wooden floor.
 const floor=document.createElement('canvas');floor.width=256;floor.height=676;
 const wood=floor.getContext('2d');
 wood.drawImage(still,650,1430,202,416,0,0,256,416);
 wood.drawImage(still,650,1710,202,136,0,416,256,260);
 ctx.drawImage(floor,650,1430);
 ctx.drawImage(right,0,1290,852,556,origin,1290*s,852*s,556*s);
 wood.clearRect(0,0,256,676);
 wood.save();
 wood.translate(228,0);wood.scale(-1,1);
 wood.drawImage(right,0,1290,43,205,0,41,228,235);
 wood.restore();
 wood.save();
 wood.transform(1,.32,0,1,0,198);
 wood.drawImage(still,605,1634,247,212,0,0,228,235);
 wood.drawImage(still,605,1738,247,108,0,235,228,119);
 wood.drawImage(still,605,1738,247,108,0,354,228,125);
 wood.restore();
 const fade=wood.createLinearGradient(3,0,228,0);
 fade.addColorStop(0,'transparent');fade.addColorStop(.86,'black');
 wood.globalCompositeOperation='destination-in';wood.fillStyle=fade;wood.fillRect(0,0,256,676);
 ctx.drawImage(floor,650,1430);
 ctx.save();ctx.translate(origin,0);ctx.scale(s,s);
 // Expose the undisturbed folds of the curtain at the window edge.
 ctx.drawImage(right,68,0,784,1302,68,0,784,1302);
 const fold=(x,w,from,len,y,h,mirror=false)=>{
   ctx.save();ctx.translate(x+(mirror?w:0),y);ctx.scale(mirror?-1:1,1);
   ctx.drawImage(right,76,from,33,len,0,0,w,h);ctx.restore()
 };
 fold(-37,58,10,191,0,222,true);fold(21,49,8,195,0,222);
 fold(-37,58,535,244,222,304,true);fold(21,49,535,240,222,304);
 fold(-37,58,526,780,526,780,true);fold(21,49,526,780,526,780);
 const curtain=ctx.createLinearGradient(-37,0,70,0);
 [[0,'#57241169'],[.27,'#ffb04323'],[.6,'#7e37192e'],[1,'transparent']].forEach(([x,c])=>curtain.addColorStop(x,c));
 ctx.fillStyle=curtain;ctx.fillRect(-37,0,107,1294);
 // Wood return between the glazing and the pleated fabric.
 const oak=ctx.createLinearGradient(-53,0,-36,0);
 [[0,'#713224'],[.18,'#c06f3d'],[.28,'#854324'],[.92,'#552216'],[1,'#9e4726']].forEach(([x,c])=>oak.addColorStop(x,c));
 ctx.fillStyle=oak;ctx.fillRect(-53,0,17,1302);
 // The left edge of the shade extends just beyond the original radio framing.
 ctx.save();ctx.beginPath();ctx.moveTo(0,315);ctx.lineTo(30,245);ctx.lineTo(45,235);ctx.lineTo(82,222);
 ctx.lineTo(125,216);ctx.lineTo(127,523);ctx.lineTo(46,520);ctx.lineTo(0,512);ctx.closePath();ctx.clip();ctx.drawImage(right,0,0);ctx.restore();
 ctx.save();ctx.scale(-1,1);ctx.beginPath();ctx.moveTo(0,311);ctx.lineTo(65,490);ctx.quadraticCurveTo(62,505,0,514);ctx.closePath();ctx.clip();ctx.drawImage(right,272,310,68,210,0,310,68,210);ctx.restore();
 ctx.restore();placeObjects(ctx);
}
const panorama=$('panorama'), winter=winterScene(scene,reduced);
const radio=connectRadio(),lamp=connectLamp(lightSetting);
// The original sunset stays hidden until the local lighting is ready.
if(position===1)$('guide').hidden=true;
let width,height;
function resize(){width=stage.clientWidth;height=stage.clientHeight;render(position)}
function render(p){
 const next=clamp(p);
 if(next!==position){
   position=next;
   viewpoint.save(position);
 }
 const v=position, ease=v*v*(3-2*v);
 const z=Math.max(height/1846,width/955)/(1+0.14*ease);
 const x=v*((1848*z-width));
 const y=(height-1846*(1+.14*ease)*z)*.47;
 winter.pan(x/z);
 room.classList.toggle('byWindow',x/z<350);
 $('puzzle').hidden=x/z>285;
 $('tick').hidden=(x+width)/z<1740;
 radio.pan((x+width)/z);
 lamp.pan((x+width)/z);
 panorama.style.transform='translate3d('+(-x)+'px,'+y+'px,0) scale('+z+')';
 $('tint').style.opacity=v;
 bar.value=Math.round(v*100);
 bar.setAttribute('aria-valuetext',v<.08?'창가':v>.92?'라디오':'창가에서 라디오 쪽으로 '+bar.value+'%');
 $('left').classList.toggle('active',v<.15);
 $('right').classList.toggle('active',v>.85);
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
function tour(p){lamp.close();visited=true;$('guide').hidden=true;reveal();glide(p,840)}
$('left').onclick=()=>tour(0);$('right').onclick=()=>tour(1);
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
 const next=clamp(drag.p-dx/(width*.91));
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
  let dest=clamp(position+coast);if(Math.abs(d.v)>.0017&&Math.abs(position-d.p)>.16&&!reduced.matches&&e.timeStamp-d.last<65)dest=d.v>0?1:0;if(dest<.055)dest=0;if(dest>.945)dest=1;
  glide(dest,330);
 }else if(d.object||d.onRadio){idle()}else if(e.type==='pointerup'&&Math.abs(d.y-e.clientY)<10){if(room.classList.toggle('quiet'))lamp.close();idle()}
}
for(const ev of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(ev,release);
room.addEventListener('focusin',()=>reveal());
room.addEventListener('focusout',()=>idle());
window.addEventListener('keydown',e=>{
 if(toolSheet.open||!$('timePanel').hidden||e.target.tagName==='INPUT'||e.ctrlKey||e.metaKey||e.altKey)return;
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
Promise.all([still.decode(),right.decode(),propsArt.decode()]).then(async()=>{
 compose();resize();winter.start();
 const night=lamp.prepare(scene,winter.pane);
 if(Number($('nightRoom').style.opacity)>.01)await night;
 ready=true;visited=true;room.classList.add('ready');$('timeKey').disabled=false;
 reveal(6200);if(parent!==window)parent.postMessage('roomReady',location.origin);
}).catch(()=>{$('status').hidden=false;if(parent!==window)parent.postMessage('roomFailed',location.origin)});

window.addEventListener('pointermove',event=>{
 if(event.pointerType==='mouse'&&room.classList.contains('quiet'))reveal(4500);
},{passive:true});
room.addEventListener('focusin',()=>reveal(4500));

if(parent!==window){
  document.documentElement.classList.add('waiting');
  $('home').onclick=e=>{e.preventDefault();$('broadcast').pause();parent.postMessage('goHome',location.origin)};
  window.addEventListener('message',e=>{
    if(e.source!==parent||e.origin!==location.origin||e.data!=='arrived')return;
    document.documentElement.classList.remove('waiting');
    reveal(8200);
  });
}
