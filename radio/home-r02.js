'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const sky=$('#sky'), air=$('#air'), ctx=sky.getContext('2d'), fx=air.getContext('2d');
const low=matchMedia('(prefers-reduced-motion: reduce)'), pad=n=>String(n).padStart(2,'0'), clamp=x=>Math.max(0,Math.min(1,x));
const room=$('#room');
function preferredTime(){return houseClock.read()}
let mobileRoom;
let period='',mode=preferredTime(),anim,inside=false,lastDraw=0;

const defaults={morning:'아침',day:'낮',dusk:'노을',night:'밤'};
const W=1254,H=1254;
function layer(){let c=document.createElement('canvas');c.width=W;c.height=H;return c}
function clock(){
 const d=new Date(),h=d.getHours(),name=houseClock.resolve(mode,d);
 $('#when').textContent=mode==='auto'||inside?defaults[name]+(mode==='auto'?'  '+pad(h)+':'+pad(d.getMinutes()):''):({morning:'아침 골목',day:'한낮의 골목',dusk:'해 질 무렵',night:'밤 골목'})[name];
 if(period!==name){
 document.documentElement.dataset.hour=name;
 period=name;setHour(name);paint(name)
 }else if(!lights[name]&&shown!==name)setHour(name)
}
function halo(p,x,y,r,col){
 let g=p.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'transparent');
 p.fillStyle=g;p.fillRect(x-r,y-r,2*r,2*r)
}
function grade(name){return newFilms.get(name)||newScene}
let cross;
function paint(name){
 period=name;
 if(!newFilms.has(name)){requestCover(name);return}
 const frame=grade(name);cancelAnimationFrame(cross);
 const old=layer();old.getContext('2d').drawImage(sky,0,0);
 const start=performance.now();
 const animate=(sky.dataset.lit==='yes')&&!low.matches&&!inside;
 function mix(t){let a=animate?clamp((t-start)/640):1;
 ctx.globalAlpha=1;ctx.drawImage(old,0,0);ctx.globalAlpha=a;ctx.drawImage(frame,0,0,W,H);ctx.globalAlpha=1;
 if(a<1)cross=requestAnimationFrame(mix)
 }
 sky.dataset.lit='yes';mix(start);weather()
}
let seed=19;
const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
let dots=Array.from({length:63},()=>[rnd()*611,rnd()*624,rnd()*1.5+.44,rnd()*5]);
function weather(t=0){
 cancelAnimationFrame(anim);
 if(inside||mobileRoom||document.hidden||$('#journey').open)return;
 if(!low.matches)anim=requestAnimationFrame(weather);
 if(t&&t-lastDraw<42)return;
 lastDraw=t;fx.setTransform(2,0,0,2,0,0);fx.clearRect(0,0,W,H);
 let s=low.matches?0:t*.001;
 if(period==='night'||period==='dusk'){
 for(let [x,y,r,b] of dots){
 if(y<(Math.min(154,285-x*.49))){
 fx.fillStyle='rgba(255,244,214,'+(.53+.21*Math.sin(.9*s+b))+')';fx.beginPath();fx.arc(x,y,r*.60,0,Math.PI*2);fx.fill()
 }
 if(period==='night'){
 fx.fillStyle='rgba(239,244,255,'+(.16+.16*r)+')';fx.beginPath();fx.arc(x+Math.sin(s*.34+b)*14,((y+s*9*r)%648)-10,r*.75,0,Math.PI*2);fx.fill()
 }
 }
 }else{
 const dx=(s*8)%860-130;
 fx.strokeStyle='#4f4d5a99';fx.lineWidth=1.8;
 for(let [x,y] of [[dx+278,108],[dx+248,124],[dx+227,96]]){
 if(y>248-x*.37||x>385||x<50)continue;
 let z=Math.sin(s*2.2+y)*2;fx.beginPath();fx.moveTo(x-8,y+z);fx.quadraticCurveTo(x-4,y-1,x,y+3);fx.quadraticCurveTo(x+4,y-1,x+8,y+z);fx.stroke()
 }
 }
}
all('[data-time]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.time===mode));
function chooseTime(value,notify=true){
 if(!houseClock.valid(value))return;
 mode=value;
 {
   try{sessionStorage.setItem('hm-clock',mode)}catch{}
   if(!history.state?.homeWalk){const u=new URL(location.href);u.searchParams.set('time',mode);history.replaceState(history.state,'',u)}
 }
 all('[data-time]').forEach(k=>k.setAttribute('aria-pressed',String(k.dataset.time===mode)));
 clock();
 window.dispatchEvent(new CustomEvent('house-time',{detail:{value,notify}}));
}
all('[data-time]').forEach(b=>b.onclick=()=>chooseTime(b.dataset.time));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)clock()});
document.addEventListener('visibilitychange',()=>weather());low.addEventListener('change',()=>weather());
const dialog=$('#channelMenu'),spaceMenu=$('#spaceMenu');
// The camera data are projected in Blender, at 12 source frames per second.
// Keep the labels in the scene while the original dolly completes, including during playback.
const imprint=new Image();imprint.src='seal.svg';
const studio=$('#insideLight').getContext('2d');
let tiny=false;
const resizeStudio=new ResizeObserver(entries=>{
 const size=entries[0].contentRect.width;
 if(!size)return;
 tiny=size<470;const scale=Math.min(2,window.devicePixelRatio||1);
 const cw=Math.round(size*scale);
 if(studio.canvas.width!==cw){
 studio.canvas.width=cw;studio.canvas.height=Math.round(cw*.625);
 scene(undefined,true)
 }
});
resizeStudio.observe(room);
let airOn=false,videoFeed=null,studioRequest=0,prevTime=-100,prevFrame=-1;
// The desk, wall and room lighting share one active source.
let spill=0,spillAt=0;
function readout(time,index){
 if(low.matches)return .58;
 if(!videoFeed||videoFeed.hasEnvelope){
   const i=Math.max(0,Math.floor(time*20)-2*index);
   if(i<level.length)return level.charCodeAt(i)/255
 }
 // A visual tuning indicator only; no access to cross-origin audio.
 const t=time*4.5-index*.72;
 return .5+.24*Math.sin(t)+.15*Math.cos(2.7*t)+.1*Math.sin(t*3.15)
}
function drawTuner(p,time,x,y){
 p.save();p.translate(x-4,y+2.5);p.transform(1,.115,0,1,0,0);
 p.fillStyle='#201915';p.fillRect(-13.2,-6.4,26.4,12.8);
 p.shadowColor='#ffa45a';p.shadowBlur=4;
 for(let bar=0;bar<7;bar++){
  const a=readout(time,bar),h=1.9+10*Math.pow(a,.7);
  p.fillStyle=bar===3?'#fff3ca':'#ffb76b';
  p.fillRect((bar-3)*3.65-1.12,-h/2,2.24,h)
 }
 p.restore()
}
const flakes=Array.from({length:65},()=>[rnd(),rnd(),.45+rnd()*.95,rnd()*6]);
function drawSign(p,key,idx,state){
 const [x,y,rx,ry,bx,by]=key.slice(idx,idx+6),w=state?82:126,h=state?30:49;
 p.save();p.transform((rx-x)/w,(ry-y)/w,(bx-x)/h,(by-y)/h,x,y);
 const g=p.createLinearGradient(0,0,0,h);
 g.addColorStop(0,state?(airOn?'#612b20':'#2d2924'):'#643b22');
 g.addColorStop(.54,state?(airOn?'#903725':'#382e25'):'#945b32');
 g.addColorStop(1,state?(airOn?'#551d17':'#241e1c'):'#754121');
 p.fillStyle=g;p.fillRect(2,2,w-4,h-4);
 if(!state){
 for(let j=0;j<20;j++){p.fillStyle=j%2?'#48261116':'#f2bf8410';p.fillRect(3,3+(j*7)%42,120,.3+j%4*.15)}
 }
 p.textAlign='center';p.textBaseline='middle';
 if(state){
 p.font=(tiny?'20px':'17px')+' Text,sans-serif';p.fillStyle=airOn?'#ffede1':'#958373';
 p.shadowColor=airOn?'#ff451d':'transparent';p.shadowBlur=12;
 if(airOn){p.fillText('방송 중',w/2,h/2);p.strokeStyle='#ffdbb5';p.lineWidth=.65;p.strokeText('방송 중',w/2,h/2)}
 }else{
 p.font='18px Book,serif';p.fillStyle='#ffe5ba';p.shadowColor='#301510';p.shadowBlur=1;
 if(tiny){
 p.font='22px Text,sans-serif';p.strokeStyle='#ffddb3';p.lineWidth=.9;p.shadowBlur=0;
 for(const [txt,cy] of [['하루마음',12.7],['라디오',34.5]]){
  p.fillText(txt,63,cy);p.strokeText(txt,63,cy)
 }
 }else p.fillText('하루마음 라디오',w/2,h/2,113)
 }
 p.restore()
}
// Render the original studio in separate light passes. The window opens onto a procedural skyline.
const bg=$('#weather').getContext('2d'),set=$('#set').getContext('2d');
let lights={},cut=0,dolly=0,shown='',previous='',change=0,lampBase=0,lampTarget=0,lampMark=0,lastSet='',manualLamp=null;
const skies={
 morning:['#8eb5d6','#ffdab0','#fff1d9','#957e79','#6b6972','#fff4cb',.78],
 day:['#5ca6d8','#b7dff0','#f8f2df','#7c97a5','#46617a','#ffffff',.1],
 dusk:['#675394','#e27f6a','#ffd491','#774969','#483555','#ffeda6',1],
 night:['#091633','#153665','#5d6b8d','#28344e','#111e36','#e7eeff',.82]
};
const cache=new Map();
function asset(name){
 if(cache.has(name))return cache.get(name);
 const im=new Image();im.src=name+'.webp';
 const ready=im.decode().then(()=>im).catch(()=>{cache.delete(name);throw Error(name)});
 cache.set(name,ready);return ready
}
async function loadStage(key){
 if(lights[key])return;
 const [wall,desk,shade,bulb]=await Promise.all([key+'-wall',key+'-desk','lamp-wall','lamp-desk'].map(asset));
 lights[key]=[wall,desk];lights.lamp=[shade,bulb]
}
function smooth(x){x=clamp(x);return x*x*(3-2*x)}
function lampValue(t){return lampBase+(lampTarget-lampBase)*smooth((t-lampMark)/550)}
function setLamp(on,instant=false){
 const t=performance.now();lampBase=instant||low.matches?Number(on):lampValue(t);lampTarget=Number(on);lampMark=t;
 for(const el of [$('#lampSwitch'),$('#banker')]){
  el.setAttribute('aria-pressed',on);el.title=on?'스탠드 끄기':'스탠드 켜기'
 }
 if(inside)scene(t,true)
}
$('#lampSwitch').onclick=$('#banker').onclick=()=>{manualLamp=!lampTarget;setLamp(manualLamp)};
async function setHour(key){
 const tag=++cut;
 document.body.dataset.hour=key;
 try{await loadStage(key)}catch{
 if(tag===cut)$('#error').textContent='장면이 열리지 않았어요. 시간대를 다시 선택해 주세요.';return
 }
 if(tag!==cut)return;
 if($('#error').textContent.startsWith('장면'))$('#error').textContent='';
 if(shown===key)return;
 previous=shown;shown=key;change=performance.now();
 const instant=!previous||!inside||low.matches;
 if(instant)previous='';
 manualLamp=null;setLamp(key==='dusk'||key==='night',instant);
 lastSet='';scene(undefined,true);
}
const clouds=Array.from({length:10},()=>[rnd(),rnd(),rnd()]);
const touched={coffee:-10,glass:-10};
for(const id of Object.keys(touched)){
 const spot=$('#'+id);
 spot.onclick=()=>{
   const t=performance.now()/1000;
   if(t-touched[id]<(id==='glass'?5:3))return;
   touched[id]=t;
   spot.classList.add('warm');
   setTimeout(()=>spot.classList.remove('warm'),850);
   scene(undefined,true)
 }
}
function viewOutside(g,night,elapsed){
 if(elapsed<0||elapsed>=5)return;
 g.save();
 g.globalAlpha=smooth(elapsed/.5)*smooth((5-elapsed)/.75);
 if(night){
   for(const [u,v,r,k] of flakes){
     const x=510+u*425+Math.sin(k+elapsed)*17+elapsed*8;
     const y=(v*341+elapsed*38*r)%341;
     g.fillStyle='rgba(252,247,236,.85)';
     g.beginPath();g.arc(x,y,1+1.35*r,0,Math.PI*2);g.fill()
   }
 }else{
   g.strokeStyle='#29273ae0';g.lineWidth=2.2;g.lineCap='round';
   for(let i=0;i<3;i++){
     const x=848-elapsed*66+i*26,y=157-elapsed*15+Math.sin(2*elapsed+i)*7+14*i;
     const wing=Math.sin(elapsed*7+i)*5;
     g.beginPath();g.moveTo(x-9,y+wing);g.quadraticCurveTo(x-3,y-2,x,y+3);
     g.quadraticCurveTo(x+4,y-2,x+9,y+wing);g.stroke()
   }
 }
 g.restore()
}
function exterior(key,s,z){
 const g=bg,pal=skies[key],night=key==='night',dusk=key==='dusk',day=key==='day';
 const grad=g.createLinearGradient(0,25,0,290);
 grad.addColorStop(0,pal[0]);grad.addColorStop(.65,pal[1]);grad.addColorStop(1,pal[2]);
 g.fillStyle=grad;g.fillRect(0,0,960,600);
 g.save();g.translate(7*z,-10*z);
 const [sx,sy,r]=night?[812,120,19]:dusk?[692,129,23]:day?[748,5,25]:[594,136,19];
 halo(g,sx,sy,night?85:130,night?'#afceff4d':'#ffeca994');
 if(!day){g.fillStyle=pal[5];g.beginPath();g.arc(sx,sy,r,0,Math.PI*2);g.fill()}
 if(!night){
 for(const [x,y,n] of clouds){
  const cx=390+((x*700+s*(.6+n))%700),cy=56+y*146;
  g.fillStyle=dusk?'#ffceac38':'#fffefb50';
  g.beginPath();g.ellipse(cx,cy,25+n*45,1.8+n*3.2,-.03,0,Math.PI*2);g.fill();
  g.beginPath();g.ellipse(cx+10,cy-3,9+n*24,n*5,0,0,Math.PI*2);g.fill()
 }
 const bird=(s*10+152)%640;
 for(let i=0;i<3;i++){
  let x=413+bird+i*17,y=112+Math.sin(i*4+s*.24)*11+i*5,h=Math.sin(3*s+i)*2;
  g.strokeStyle='#2534449e';g.lineWidth=1.25;g.beginPath();g.moveTo(x-5,y+h);g.quadraticCurveTo(x-1,y,x,y+2);g.quadraticCurveTo(x+3,y-2,x+6,y+h);g.stroke()
 }
 }else{
 for(let [u,v,r,k] of flakes){
  g.beginPath();g.arc(480+452*u,24+v*183,.78*r,0,7);g.fillStyle='rgba(231,239,255,'+(.42+Math.sin(k+s*.67)*.24)+')';g.fill()
 }
 }
 // Distant ridge, warm windows and two rows of low roofs.
 g.fillStyle=pal[3];g.globalAlpha=.55;g.beginPath();g.moveTo(410,315);
 for(let x=410;x<=970;x+=2)g.lineTo(x,210+Math.sin(x*.031)*9+Math.sin(x*.012)*15+2*Math.cos(x*.091));
 g.lineTo(970,400);g.closePath();g.fill();g.globalAlpha=1;
 for(let j=0;j<2;j++){
  g.fillStyle=pal[3+j];
  for(let i=0;i<10;i++){
   const x=410+i*56+j*19+z*(j+1)*9,y=221+j*29+Math.sin(i*8.3+j*4)*18;
   g.fillStyle=pal[3+j];g.fillRect(x,y,55,166);g.fillRect(x-1,y-2,58,4);
   if(i%2===0)g.fillRect(x+28,y-9,14,10);
   if(i%3===1){
    g.beginPath();g.moveTo(x-4,y);g.lineTo(x+26,y-14);g.lineTo(x+58,y);g.fill()
   }
   if(i===3&&j){g.strokeStyle=pal[4];g.lineWidth=1.4;g.beginPath();g.moveTo(x+19,y);g.lineTo(x+19,y-39);g.moveTo(x+7,y-33);g.lineTo(x+31,y-37);g.stroke()}
   for(let k=0;k<3;k++){
    g.fillStyle=(night||dusk)&&((i*7+k+j)%4===0)?'#f6cb87':(night?'#1b2b44':'#e4e5db46');
    g.fillRect(x+6+15*k,y+8,8,9);
    if(spill>.005&&((i*7+k+j)%5===1)){
      g.fillStyle='rgba(255,216,145,'+spill*((night||dusk) ? .84 : .33)+')';
      g.fillRect(x+6+15*k,y+8,8,9)
    }
   }
  }
 }
 if(night){
  for(const [u,v,r,k] of flakes){
   const y=(v*323+s*13*r)%325;
   g.beginPath();g.arc(465+u*482+Math.sin(.54*s+k)*9,y,r,0,7);
   g.fillStyle='rgba(247,251,255,'+(.24+.26*r)+')';g.fill()
  }
 }
 if(!low.matches)viewOutside(g,night,s-touched.glass);
 g.restore()
}
// Transform each Blender pass with the original camera's projected plane axes.
function pass(p,im,m,alpha,mode){
 p.save();p.transform(...m);p.globalAlpha=alpha;p.globalCompositeOperation=mode;
 p.drawImage(im,0,0,960,600);p.restore()
}
const frameCanvas=document.createElement('canvas');frameCanvas.width=1120;frameCanvas.height=700;
const temp=frameCanvas.getContext('2d');
function studioSet(key,f,power){
 const p=temp;
 p.setTransform(1120/960,0,0,700/600,0,0);p.clearRect(0,0,960,600);
 for(const j of [0,1]){
  const m=cam[f][j];
  pass(p,lights[key][j],m,1,'source-over');
  if(power>.001)pass(p,lights.lamp[j],m,power*(j?.87:.51),'screen')
 }
}
const prevSky=document.createElement('canvas');prevSky.width=1120;prevSky.height=700;
function backdrop(t,s,f){
 const mix=previous?smooth((t-change)/1120):1,power=lampValue(t);
 bg.setTransform(1120/960,0,0,700/600,0,0);
 if(mix<1){exterior(previous,s,f/59);prevSky.getContext('2d').drawImage(bg.canvas,0,0)}
 exterior(shown,s,f/59);
 if(mix<1){bg.globalAlpha=1-mix;bg.drawImage(prevSky,0,0,960,600);bg.globalAlpha=1}
 else previous='';
 const hash=[shown,f,Math.round(power*100),Math.round(mix*100)].join();
 if(hash===lastSet)return;
 lastSet=hash;
 set.clearRect(0,0,1120,700);
 if(mix<1){studioSet(previous,f,power);set.drawImage(frameCanvas,0,0)}
 studioSet(shown,f,power);set.globalAlpha=mix;set.drawImage(frameCanvas,0,0);set.globalAlpha=1
}
function scene(t=performance.now(),force=false){
 cancelAnimationFrame(studioRequest);
 if(!inside||document.hidden||$('#station').hidden||!shown)return;
 const motion=!low.matches;
 if(motion)studioRequest=requestAnimationFrame(stamp=>scene(stamp));
 const f=motion?Math.round(59*clamp((t-dolly)/5000)):59;
 if(!force&&t-prevTime<49&&f===prevFrame)return;
 prevTime=t;prevFrame=f;
 const key=track[0],p=studio,s=motion?t*.001:0;
 const delta=Math.max(0,Math.min(t-spillAt,110));spillAt=t;
 spill=low.matches?Number(airOn):spill+(Number(airOn)-spill)*(1-Math.exp(-delta/320));
 backdrop(t,s,f);
 p.setTransform(p.canvas.width/960,0,0,p.canvas.height/600,0,0);p.clearRect(0,0,960,600);
 p.save();p.transform(...cam[f][0]);
 drawSign(p,key,0,false);drawSign(p,key,6,true);
 if(spill>.005){
   p.globalCompositeOperation='screen';p.globalAlpha=spill;
   halo(p,379,88,83,'#ff451678');halo(p,375,142,154,'#fc893943');
   halo(p,197,194,216,'#ff9f4a22')
 }
 p.restore();p.save();p.transform(...cam[f][1]);
 // A small print foreshortened onto the lower right corner of the script.
 if(imprint.naturalWidth){p.save();p.transform(.87,.13,-.68,.36,402,393);p.globalAlpha=1;p.drawImage(imprint,-13,-13,26,26);p.restore()}
 const [mx,my,dx,dy]=key.slice(12);
 if(airOn){
 p.save();p.globalCompositeOperation='screen';
 const cursor=videoFeed?.time()||0;
 const strength=readout(cursor,0);
 halo(p,dx,dy,43,'rgba(255,168,52,'+(.25+.33*strength)+')');
 p.restore();drawTuner(p,cursor,dx,dy)
 }
 const light=lampValue(t);
 if(light>.01){
 p.save();p.globalCompositeOperation='screen';p.globalAlpha=light;
 halo(p,319,288,93,'#ff9e3138');halo(p,343,276,15,'#ffe5ad94');p.restore()
 }
 if(motion){
 p.save();p.globalCompositeOperation='screen';
 for(let i=0;i<3;i++){
 const a=(s*.19+i/3)%1,k=mx-4+i*4;
 p.beginPath();p.moveTo(k,my-2-a*48);p.bezierCurveTo(k-13,my-14-a*48,k+15,my-27-a*48,k+4*Math.sin(3*s+i),my-40-a*48);
 p.lineWidth=1.4+2*a;p.strokeStyle='rgba(255,236,214,'+Math.sin(a*Math.PI)*.125+')';p.stroke()
 }
 const age=s-touched.coffee;
 if(age>=0&&age<3.1){
   for(let i=0;i<3;i++){
     const a=clamp((age-i*.26)/2.55),x=mx+(i-1)*7,y=my-5-70*a;
     p.lineWidth=2.6+3*a;
     p.strokeStyle='rgba(255,246,219,'+Math.sin(Math.PI*a)*.39+')';
     p.beginPath();p.moveTo(x,y);
     p.bezierCurveTo(x+14,y-12,x-18,y-24,x+9*Math.cos(a*6+i),y-38);p.stroke()
   }
 }
 // Motes only in the shaft of light, not across the whole view.
 if(shown==='morning'||shown==='dusk'||light>.5){
 for(const [u,v,r,k] of flakes.slice(0,18)){
 const x=(light>.5?285:432)+u*214+Math.cos(k+t*.0003)*17,y=213+(v*170+t*.003)%170;
 p.beginPath();p.arc(x,y,.85*r,0,7);p.fillStyle='rgba(255,227,161,'+(.16+.14*Math.cos(s*.6+k))+')';p.fill()
 }
 }
 p.restore()
 }
 p.restore()
}
function camera(){dolly=performance.now();scene(dolly,true)}
document.addEventListener('visibilitychange',()=>scene(undefined,true));low.addEventListener('change',()=>{if(low.matches)previous='';scene(undefined,true)});
const homeTitle=document.title, homeFoot=$('.colophon'),radioFoot=$('#radioFoot');
let lastEntrance=$('.under'),transitionId=0;
const flights=new Set();
function animateEntry(el,frames,opts){
 const a=el.animate(frames,{fill:'both',easing:'cubic-bezier(.32,0,.23,1)',...opts});
 flights.add(a);
 return a
}
function clean(){
 $('#pass').style.display='none';
 for(const a of flights)a.cancel();
 flights.clear();
 document.body.classList.remove('arriving');
}
all('[href="#radio"]').forEach(a=>a.addEventListener('click',()=>lastEntrance=a));
async function enter(smooth){
 const id=++transitionId,pass=$('#pass'),copy=$('#pass canvas'),r=sky.getBoundingClientRect();
 const go=!!(smooth&&!low.matches&&newFilms.has(period)&&r.top<innerHeight&&r.bottom>0&&copy.animate);
 inside=true;
 cancelAnimationFrame(anim);
 if(go){
   // Keep the masonry visible. The exterior never fills the viewport.
   cancelAnimationFrame(cross);const p=copy.getContext('2d');p.drawImage(grade(period),0,0,W,H);p.drawImage(air,0,0);
   Object.assign(pass.style,{display:'block',left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
   document.body.classList.add('arriving');
   animateEntry(copy,[{transform:'scale(1)'},{transform:'scale(1.26)'}],{duration:1240,easing:'cubic-bezier(.32,.01,.22,1)'});
   const fade=animateEntry($('#landing'),[{opacity:1},{opacity:0}],{duration:480});
   for(const el of [homeFoot,$('.homeNav')])animateEntry(el,[{opacity:1},{opacity:0}],{duration:450});
   await Promise.all([fade.finished.catch(()=>{}),Promise.race([loadStage(period).catch(()=>{}),new Promise(done=>setTimeout(done,1600))])]);
   if(id!==transitionId)return;
 }
 $('#landing').hidden=homeFoot.hidden=true;
 $('#station').hidden=radioFoot.hidden=false;
 $('#studioBar').append($('.timebar'));clock();
 document.body.classList.add('inside');
 document.title='서하의 방송국 · 하루마음 라디오';$('meta[name="theme-color"]').content='#11141d';
 window.scrollTo(0,0);camera();
 if(go){
   const to=room.getBoundingClientRect();
   const dx=(to.left+to.width/2)-(r.left+r.width/2),dy=(to.top+to.height/2)-(r.top+r.height/2);
   // Crop both stages to the same aperture during the actual dissolve.
   // Movement follows a shared clock, so no two picture borders cross.
   const cw=Math.min(to.width,r.width),ch=Math.min(to.height,r.height);
   const crop=(box)=>'inset('+((box.height-ch)/2)+'px '+((box.width-cw)/2)+'px)';
   const move={duration:960,easing:'cubic-bezier(.39,.04,.25,1)'};
   const travel=animateEntry(pass,[{transform:'translate(0,0)'},{transform:'translate('+dx+'px,'+dy+'px)'}],move);
   animateEntry(room,[{transform:'translate('+(-dx)+'px,'+(-dy)+'px)'},{transform:'translate(0,0)'}],move);
   animateEntry(pass,[{clipPath:'inset(0px 0px)'},{clipPath:crop(r)}],{duration:300});
   animateEntry(pass,[{opacity:1},{opacity:0}],{duration:480,delay:245,easing:'ease-in-out'});
   animateEntry(room,[{opacity:0},{opacity:1}],{duration:200,delay:235});
   animateEntry(room,[{clipPath:crop(to)},{clipPath:'inset(0px 0px)'}],{duration:380,delay:580,easing:'ease-in-out'});
   for(const el of [$('.player'),$('#studioBar'),$('.roomTools'),radioFoot,$('.radioNav')])
     animateEntry(el,[{opacity:0},{opacity:1}],{duration:505,delay:430});
   await travel.finished.catch(()=>{});
   if(id===transitionId)clean();
 }
 requestAnimationFrame(()=>{if(id===transitionId&&inside)document.body.classList.add('steady')});
}
function leave(){
 ++transitionId;clean();inside=false;videoFeed?.pause();cancelAnimationFrame(studioRequest);
 $('#landing').hidden=homeFoot.hidden=false;
 $('#station').hidden=radioFoot.hidden=true;
 $('#alleyBar').append($('.timebar'));clock();
 document.body.classList.remove('inside','steady');document.title=homeTitle;
 $('meta[name="theme-color"]').content='#eae6de';window.scrollTo(0,0);
 lastEntrance.focus({preventScroll:true});if(newFilms.has(period)){ctx.drawImage(grade(period),0,0,W,H)}weather()
}
// A single radio history entry, with the same clock as the alley.
function openMobileRadio(){
 if(mobileRoom)return;
 const host=document.createElement('dialog');
 host.id='mobileBooth';host.setAttribute('aria-label','서하의 방송국');
 host.style.cssText='position:fixed;inset:0;border:none;border-radius:0;margin:0;padding:0;max-width:none;max-height:none;width:100%;height:100%;background:#171513;overflow:hidden';
 const frame=document.createElement('iframe');
 frame.id='radioR02';frame.title='서하의 방송국 · 하루마음 라디오';
 frame.allow='fullscreen; autoplay; encrypted-media; picture-in-picture';
 frame.style.cssText='display:block;width:100%;height:100%;border:none';
 frame.src='/radio/mobile-r02/?time='+mode;
 host.append(frame);
 mobileRoom=host;
 document.body.append(host);
 host.addEventListener('cancel',event=>{event.preventDefault();location.hash='home'});
 document.documentElement.style.overflow='hidden';
 host.showModal();cancelAnimationFrame(anim);
 document.title='서하의 방송국 · 하루마음 라디오';
 $('meta[name="theme-color"]').content='#18120f';
}
function closeMobileRadio(){
 if(!mobileRoom)return;
 mobileRoom.close();mobileRoom.remove();mobileRoom=null;
 document.documentElement.style.overflow='';
 document.title=homeTitle;$('meta[name="theme-color"]').content='#eae6de';
 lastEntrance.focus({preventScroll:true});weather()
}
window.addEventListener('message',event=>{
 if(!mobileRoom||event.origin!==location.origin||event.source!==mobileRoom.firstChild.contentWindow)return;
 if(event.data?.type==='hm-booth-time'&&event.data.mode!==mode)chooseTime(event.data.mode);
 if(event.data?.type==='hm-booth-exit')location.hash='home'
});
function route(first=false){
 all('dialog[open]:not(#journey):not(#mobileBooth)').forEach(d=>d.close());
 if(location.hash==='#radio'){
   if(inside||mobileRoom)return;
   if(matchMedia('(max-width:760px), (pointer:coarse) and (max-width:980px) and (max-height:550px)').matches)openMobileRadio();
   else enter(!first)
 }else{
   closeMobileRadio();
   if(inside)leave()
 }
 if(location.hash==='#spaces')spaceMenu.showModal()
}
document.addEventListener('keydown',event=>{
 if(inside && event.key==='Escape' && !document.querySelector('dialog[open]'))location.hash='home'
});
window.addEventListener('hashchange',()=>route());
$('#revisit').onclick=()=>camera();
$('#microphone').onclick=$('#receiver').onclick=()=>videoFeed?.toggle();
// Each other entrance uses an actual opening frame of its own film.
const newScene=$('#newScene'),newFilms=new Map();
const firstPeriod=houseClock.resolve(mode);

const fetched=new Set();
function requestCover(name){
 if(fetched.has(name))return;
 fetched.add(name);
 const art=name===firstPeriod?newScene:new Image();
 const register=()=>{
   if(!art.naturalWidth||newFilms.has(name))return;
   newFilms.set(name,art);
   if(period===name)paint(name);
 };
 art.addEventListener('load',register);
 if(art!==newScene)art.src=houseClock.cover(name);
 art.addEventListener('error',()=>fetched.delete(name));
 if(art.complete)register();
}
requestCover(firstPeriod);clock();setInterval(clock,15000);
window.addEventListener('pageshow',()=>{clock();if(inside)scene(undefined,true);else weather()});
window.addEventListener('pagehide',()=>videoFeed?.pause());route(true);

document.fonts.ready.then(()=>scene(undefined,true));

document.getElementById('journey').addEventListener('close',()=>weather());
