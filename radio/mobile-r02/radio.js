'use strict';
const $=id=>document.getElementById(id),app=$('booth'),room=$('room'),art=room.getContext('2d'),fx=$('shine').getContext('2d'),video=$('dolly');
const reduce=matchMedia('(prefers-reduced-motion: reduce)'),q=new URLSearchParams(location.search);
const periods=['auto','morning','day','dusk','night'],buttons=[...document.querySelectorAll('[data-time]')];
let mode=periods.includes(q.get('time'))?q.get('time'):'auto',phase,lamp,near=false,moving=false,on=false,air=false;
let pick=Math.floor(stations.length/2),floatPick=pick,feed,drag,frame=0,raf,last=0,cup=0,bird=0,toast,revision=0,started=false,transition=null;
const cache=new Map();
const lit=()=>phase==='night'||phase==='dusk';
const key=()=>phase+(lit()===lamp?'':'-alt');
function daypart(){const h=new Date().getHours();return mode!=='auto'?mode:h<6||h>=20?'night':h<11?'morning':h<17?'day':'dusk'}
function say(text,ms=2300){clearTimeout(toast);$('notice').textContent=text;if(text)toast=setTimeout(()=>say(''),ms)}
function loadImage(src){
 if(cache.has(src))return cache.get(src);
 const pic=new Image();pic.decoding='async';pic.src=src;
 const start=Promise.race([pic.decode(),new Promise((_,fail)=>setTimeout(()=>fail(new Error('image timeout')),14500))]).then(()=>pic).catch(e=>{cache.delete(src);throw e});
 cache.set(src,start);if(cache.size>4)cache.delete(cache.keys().next().value);
 return start
}
function still(close,k){return loadImage('frames/'+(close?'100':'B')+'-'+k+'.webp')}
function paint(pic,close){
 const bg=document.createElement('canvas');bg.width=576;bg.height=1248;sky(bg,'B',phase);
 art.save();art.clearRect(0,0,720,1560);
 if(close){
  art.drawImage(bg,-.564*720,-.172*1560,720*1.48,1560*1.2);
  art.save();art.translate(1440*.916,0);art.scale(-1,1);art.drawImage(bg,-.564*720,-.172*1560,720*1.48,1560*1.2);art.restore()
 }else art.drawImage(bg,0,0,720,1560);
 art.drawImage(pic,0,0,720,1560);art.restore();
 $('atmos').style.backgroundImage='url("'+pic.src+'")';
 app.classList.add('ready');app.scrollTop=0;
 if(!performance.getEntriesByName('booth-ready').length)performance.mark('booth-ready')
}
function displayTime(){
 buttons.forEach(b=>b.setAttribute('aria-pressed',String(mode===b.dataset.time)));
 for(const name of ['shade','light'])$(name).setAttribute('aria-pressed',String(lamp));
 app.dataset.phase=phase;
}
async function change(time,override){
 if(moving)return;
 const rev=++revision;const prior=[mode,phase,lamp];mode=time;phase=daypart();lamp=override??lit();displayTime();
 try{
  const pic=await still(near,key());if(rev!==revision)return;
  const first=!app.classList.contains('ready');
  if(!first&&!reduce.matches){
   const prev=document.createElement('canvas');prev.width=room.width;prev.height=room.height;prev.getContext('2d').drawImage(room,0,0);room.after(prev);
   prev.animate([{opacity:1},{opacity:0}],{duration:450,fill:'forwards'}).finished.then(()=>prev.remove());
  }
  paint(pic,near);redraw();
  $('brand').href='/?time='+mode+'#home';
  if(parent!==window)parent.postMessage({type:'hm-booth-time',mode},location.origin)
 }catch{if(rev===revision){if(prior[1])[mode,phase,lamp]=prior;displayTime();say('장면을 다시 선택해 주세요.')}}
}
function sign(p){
 const [a,b,d]=p.sign,g=fx;
 g.save();g.transform((b[0]-a[0])*576/160,(b[1]-a[1])*1248/160,(d[0]-a[0])*576/64,(d[1]-a[1])*1248/64,a[0]*576,a[1]*1248);
 g.textBaseline='middle';g.textAlign='center';g.font='25px Book,serif';g.fillStyle=air?'#fff7c5':'#fff1d4';g.shadowBlur=air?6:4;g.shadowColor=air?'#ffb042':'#582f18';
 if(air){g.save();g.shadowBlur=0;glow(g,80,32,94,'#ffaf3c48');g.restore();g.fillStyle='#fff2bf'}
 g.fillText('하루마음 라디오',80,32,152);g.restore();
 if(air){
  g.save();g.translate(124,209);glow(g,0,0,85,'#e6462a80');g.textAlign='center';g.font='600 23px sans-serif';g.fillStyle='#ffbbb0';g.shadowColor='#ea391c';g.shadowBlur=10;g.fillText('ON AIR',0,7);g.restore()
 }
}
function face(p,t){
 const g=fx,[a,b]=p.m,w=(b[0]-a[0])*576,h=(b[1]-a[1])*1248,x=a[0]*576,y=a[1]*1248;
 const v=floatPick/Math.max(1,stations.length-1),amp=reduce.matches?0:Math.sin(t*1.55);
 g.save();g.translate(x+w/2,y+h/2);g.rotate(.043*(1-frame/48));
 g.scale(w/126,h/62);
 if(!near||moving)glow(g,0,0,96,'rgba(255,178,75,'+(air?.55:.24+.1*amp)+')');
 g.beginPath();g.roundRect(-63,-31,126,62,5);g.fillStyle=on?'#49301c':'#211e1b';g.fill();g.strokeStyle=on?'#ffce80':'#ab8858';g.lineWidth=1.4;g.stroke();
 const grad=g.createLinearGradient(0,-31,0,31);grad.addColorStop(0,on?'#ffa82361':'#95765330');grad.addColorStop(.4,'#e4ac5e12');grad.addColorStop(.96,'#eba44128');g.fillStyle=grad;g.fill();
 g.fillStyle=on?'#ffe5a2':'#cfab77';
 for(let j=0;j<=24;j++){let len=j%6===0?11:j%3===0?8:5;g.fillRect(-54+j*4.5,-23,1.2,len)}
 g.fillStyle='#ffd597';g.fillRect(-54,-10,109,1);
 g.fillStyle='#ff8050';g.shadowColor='#ff844a';g.shadowBlur=5;g.fillRect(-46+90*v,-26,2.7,22);g.shadowBlur=0;
 const f=stations[Math.round(floatPick)].mhz.toFixed(1);
 g.textAlign='center';g.fillStyle=on?'#fff0c4':'#ffdfa3';g.font='bold 21px sans-serif';g.fillText(f,10,19);g.font='13px sans-serif';g.fillText('FM',-39,17);
 g.restore();
 const [power,tuner]=p.center;
 if(frame>5||near||on){
 const factor=(tuner[0]-power[0])*576/100;
 const drawKnob=([u,z],angle,main)=>{
  g.save();g.translate(u*576,z*1248);g.scale(factor,factor*.94);g.rotate(angle);
  const metal=g.createLinearGradient(-26,-26,26,26);
  for(const [j,c] of [[0,'#6a3f22'],[.23,'#f4d38f'],[.38,'#b48650'],[.61,'#765032'],[.87,'#9d6f3d'],[1,'#48301f']])metal.addColorStop(j,c)
  dot(g,0,0,28.2,'#392714');dot(g,0,0,26.8,metal);g.strokeStyle='#f7d6a986';g.lineWidth=1.05;
  for(let i=0;i<52;i++){g.rotate(Math.PI/26);g.beginPath();g.moveTo(0,-26);g.lineTo(0,-23.5);g.stroke()}
  dot(g,0,0,22,'#513720');dot(g,0,0,20.8,metal);
  if(!main){g.fillStyle='#fff0c6';g.fillRect(-1.65,-22,3.3,13)}
  else{
   if(air)glow(g,0,0,33,'#ffd485b0');
   g.fillStyle=air?'#fff1c6':'#452c18';
   if(air){g.fillRect(-9,-10,6,20);g.fillRect(3,-10,6,20)}
   else{g.beginPath();g.moveTo(-6,-11);g.lineTo(11,0);g.lineTo(-6,11);g.fill()}
  }
  g.restore()
 };
 drawKnob(power,0,true);drawKnob(tuner,(v-.5)*4.55,false)
 }
 if(air){
  g.save();g.translate(x+w*.5,y+h+9);g.scale(w/125,w/125);
  for(let j=0;j<21;j++){
   const height=3+Math.sin(Math.PI*j/20)*(4+Math.abs(Math.sin(t*4+j*.42)*Math.cos(t*2-j*.28))*16);
   g.fillStyle='#ffdb8c';g.fillRect(-51+j*5,-height/2,2.7,height)
  }
  g.restore()
 }
}
function redraw(){
 if(!app.classList.contains('ready'))return;
 const g=fx,stamp=performance.now(),t=reduce.matches?0:stamp*.001;
 g.setTransform(.9375,0,0,.9375,0,0);g.clearRect(0,0,576,1248);
 const p=poses[frame];
 if(!video.classList.contains('show')&&!near)sign(p);
 if(lamp)glow(g,p.light[0]*576,p.light[1]*1248,106,'#ffb8534d');
 face(p,t);
 if(reduce.matches)return;
 const [x,y]=p.tea;
 g.save();g.lineCap='round';
 for(let j=0;j<3;j++){
  const a=(t*.21+j/3)%1,u=x*576+j*8-8,v=y*1248-a*49-7;
  g.beginPath();g.moveTo(u,v);g.bezierCurveTo(u-12,v-18,u+19,v-36,u+Math.sin(5*a+j)*9,v-58);
  g.strokeStyle='rgba(255,244,222,'+Math.sin(Math.PI*a)*(.16+(stamp-cup<2700&&cup?.21:0))+')';g.lineWidth=2.4+a*1.8;g.stroke()
 }
 const k=frame/48,bx=(.653-.224*k)*576,by=(.108-.12*k)*1248;
 g.beginPath();g.rect(bx,by,576-bx,345);g.clip();
 const age=(stamp-bird)*.001;
 if(phase==='night'){
  for(let i=0;i<(age<5&&bird?68:26);i++)dot(g,bx+(i*.618%1)*(576-bx)+Math.sin(t*.6+i)*9,by+((i*.183%1)*345+t*(11+i*.371%1*18))%345,1+(i*.497%1)*1.5,'#fffbf29c')
 }else if(age<4.7&&bird){
  for(let i=0;i<3;i++){const xx=576-(576-bx)*age/4+i*17,yy=by+125-12*age+i*10,h=Math.sin(age*6+i)*4;
  g.beginPath();g.moveTo(xx-10,yy+h);g.quadraticCurveTo(xx-3,yy,xx,yy+3);g.quadraticCurveTo(xx+3,yy,xx+9,yy+h);g.strokeStyle='#3b3043d8';g.lineWidth=2;g.stroke()}
 }
 g.restore()
}
function tick(ts){
 if(document.hidden||reduce.matches)return;
 if(ts-last>=(moving?30:65)){
  if(moving&&transition&&video.classList.contains('show')){let i=Math.min(48,Math.round(video.currentTime*24));frame=transition.to?i:48-i}
  redraw();last=ts
 }
 raf=requestAnimationFrame(tick)
}
function wake(){cancelAnimationFrame(raf);redraw();if(!document.hidden&&!reduce.matches)raf=requestAnimationFrame(tick)}
function ui(){
 app.scrollTop=0;app.classList.toggle('near',near);app.classList.toggle('on',on);app.classList.toggle('moving',moving);app.classList.toggle('air',air);
 $('brand').hidden=near;$('back').hidden=!near;$('wide').hidden=near;$('detail').hidden=!near;
 $('deskTools').hidden=near||on;$('playingDesk').hidden=near||!on;
 $('station').hidden=!near;
 $('player').hidden=$('glass').hidden=$('external').hidden=!on;
 showTransport();
 $('light').disabled=$('back').disabled=$('help').disabled=moving;
 $('wide').inert=$('detail').inert=$('station').inert=moving;
 redraw()
}
function selection(index=pick){
 const s=stations[index];
 $('fm').textContent='FM '+s.mhz.toFixed(1);$('title').textContent=s.title;$('episode').textContent=s.label;
 $('tune').setAttribute('aria-valuenow',index+1);$('tune').setAttribute('aria-valuemax',stations.length);$('tune').setAttribute('aria-valuetext','FM '+s.mhz+', '+s.title);
 if(index===pick)$('external').href='https://www.youtube.com/watch?v='+s.id;
 document.title='서하의 방송국 · 하루마음 라디오';
}
function showTransport(){
 const action=air?'일시정지':'재생';
 $('power').setAttribute('aria-label',action);$('power').querySelector('span').textContent=action
}
function off(){
 const old=feed;feed=null;started=on=air=false;
 try{old?.stop()}catch{$('screen').replaceChildren()}
 app.dataset.play='off';ui();
}
const states={load:'연결 중',cue:'재생 대기',play:'방송 중',pause:'일시정지',error:'연결 확인 필요',manual:'영상에서 재생해 주세요',end:'방송 끝'}
function playback(state){
 if(!on)return;
 if(state==='play')started=true;
 if(state==='end'){if(near)openStation();else off();return}
 air=state==='play';app.dataset.play=state;$('state').textContent=states[state];app.classList.toggle('air',air);showTransport();redraw()
}
function openStation(){
 if(!near||moving)return;
 if(on)off();
 say('');on=true;ui();playback('load');
 feed=connectBroadcast({host:$('screen'),show:stations[pick],notify:playback})
}
function select(i){
 if(moving)return;
 const n=stations.length,j=(Math.round(i)+n)%n;
 const switched=j!==pick;
 pick=j;floatPick=pick;selection();
 if(switched||!on)openStation();else redraw()
}
function dialInput(el,scale=false){
 const clamp=i=>Math.min(stations.length-1,Math.max(0,i));
 const read=e=>{
  const r=el.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
  return {angle:Math.atan2(y-r.height/2,x-r.width/2),x,y,r}
 };
 function move(e){
  if(!drag||drag.id!==e.pointerId)return;
  const p=read(e),dx=p.x-drag.x,dy=p.y-drag.y;
  if(scale){floatPick=clamp((p.x/p.r.width-.14)/.72*(stations.length-1));drag.moved=true}
  else{
   if(!drag.moved&&Math.hypot(dx,dy)<5)return;
   if(!drag.moved)drag.kind=Math.abs(dx)>Math.abs(dy)*1.2?'slide':'rotate';
   drag.moved=true;
   if(drag.kind==='slide')floatPick=clamp(drag.initial+dx/43);
   else{
    const delta=p.angle-drag.angle;
    drag.sum+=Math.atan2(Math.sin(delta),Math.cos(delta));
    floatPick=clamp(drag.initial+drag.sum/1.03);drag.angle=p.angle
   }
  }
  if(Math.round(floatPick)!==drag.read){drag.read=Math.round(floatPick);selection(drag.read)}
  redraw()
 }
 el.onpointerdown=e=>{
  if(!e.isPrimary||drag||moving||e.button!==0)return;
  drag={...read(e),initial:pick,sum:0,id:e.pointerId,moved:false};
  el.setPointerCapture(e.pointerId);if(scale)move(e)
 };
 el.onpointermove=move;
 el.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  move(e);const idx=drag.moved?floatPick:pick+1;drag=null;select(idx)
 };
 el.onpointercancel=el.onlostpointercapture=e=>{if(drag&&drag.id===e.pointerId){drag=null;floatPick=pick;selection();redraw()}};
 el.onclick=e=>{if(e.detail===0)select(pick+1)};
 el.onkeydown=e=>{
  const val={ArrowLeft:pick-1,ArrowDown:pick-1,ArrowRight:pick+1,ArrowUp:pick+1,Home:0,End:stations.length-1}[e.key];
  if(val!==undefined){e.preventDefault();select(clamp(val))}
 }
}
async function travel(to){
 if(moving||to===near||!app.classList.contains('ready'))return;
 say('');moving=true;drag=null;floatPick=pick;selection();revision++;ui();
 app.scrollTop=0;const k=key(),step={to};transition=step;
 const finish=async()=>{
  if(step.ending||transition!==step)return;
  step.ending=true;clearTimeout(step.fail);clearTimeout(step.slow);
  try{
   const pic=await step.image;
   near=to;frame=near?48:0;paint(pic,near);
   if(step.missed){app.dataset.motion='fallback';say('')}
   else app.dataset.motion=reduce.matches?'reduced':'complete'
  }catch{
   frame=near?48:0;say('잠시 후 다시 시도해 주세요.')
  }
  transition=null;moving=false;video.classList.remove('show');video.pause();video.onplaying=video.onerror=video.onended=null;
  if(near&&!on)openStation();else if(!near&&on&&!started)off();else ui();
  if(!reduce.matches)setTimeout(()=>{if(!moving){video.removeAttribute('src');video.load()}},250);
  if(mode==='auto'&&daypart()!==phase)change(mode)
 };
 step.image=still(to,k);
 step.image.catch(finish);
 if(reduce.matches){finish();return}
 step.slow=setTimeout(()=>{if(!video.classList.contains('show')&&!on)say('라디오를 준비하고 있어요.')},900);
 step.fail=setTimeout(()=>{step.missed=true;finish()},7300);
 video.onplaying=()=>{if(step!==transition||step.ending)return;clearTimeout(step.slow);say('');video.classList.add('show')};
 video.onended=finish;video.onerror=()=>{step.missed=true;finish()};
 video.src='move/'+k+'-'+(to?'in':'out')+'.mp4';video.muted=true;
 video.play().catch(()=>{step.missed=true;finish()})
}
$('approach').onclick=$('near').onclick=()=>travel(true);
$('back').onclick=()=>travel(false);
$('power').onclick=()=>{if(!moving&&near){if(!feed||app.dataset.play==='error')openStation();else feed.toggle()}};
$('shut').onclick=()=>{if(!moving)off()};
$('prev').onclick=()=>select(pick-1);$('next').onclick=()=>select(pick+1);
dialInput($('tune'));dialInput($('scale'),true);
$('shade').onclick=$('light').onclick=()=>change(mode,!lamp);
$('cup').onclick=()=>{cup=performance.now()};$('window').onclick=()=>{bird=performance.now()};
$('help').onclick=()=>{if(!on)$('guide').showModal()};
$('exit').onclick=$('ok').onclick=()=>$('guide').close();
buttons.forEach(b=>b.onclick=()=>change(b.dataset.time));
document.addEventListener('keydown',e=>{if($('guide').open||moving)return;if(e.key==='Escape'&&near)travel(false)});
document.addEventListener('visibilitychange',()=>{wake();if(!document.hidden&&daypart()!==phase)change(mode)});
reduce.addEventListener('change',wake);
setInterval(()=>{if(daypart()!==phase&&!document.hidden)change(mode)},15000);
selection();ui();change(mode);wake();

$('brand').addEventListener('click',event=>{
 if(parent!==window && window.frameElement?.id==='radioR02'){
  event.preventDefault();parent.postMessage({type:'hm-booth-exit'},location.origin)
 }
});
