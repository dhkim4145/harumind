'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const sky=$('#sky'), air=$('#air'), original=$('#original'), ctx=sky.getContext('2d'), fx=air.getContext('2d');
const low=matchMedia('(prefers-reduced-motion: reduce)'), pad=n=>String(n).padStart(2,'0'), clamp=x=>Math.max(0,Math.min(1,x));
const room=$('#room'), audio=$('#audio'), seek=$('#progress');
function preferredTime(){
 try{const value=sessionStorage.getItem('hm-clock');if(['morning','day','dusk','night'].includes(value))return value}catch{}
 return 'auto'
}
let period='',mode=preferredTime(),source,anim,inside=false,lastDraw=0;
const films=new Map();
const defaults={morning:'아침',day:'낮',dusk:'노을',night:'밤'};
const W=1254,H=1254;
function layer(){let c=document.createElement('canvas');c.width=W;c.height=H;return c}
function clock(){
 const d=new Date(),h=d.getHours(),name=mode==='auto'?(h<6?'night':h<11?'morning':h<17?'day':h<20?'dusk':'night'):mode;
 $('#when').textContent=mode==='auto'||inside?defaults[name]+(mode==='auto'?'  '+pad(h)+':'+pad(d.getMinutes()):''):({morning:'아침 골목',day:'한낮의 골목',dusk:'해 질 무렵',night:'밤 골목'})[name];
 if(period!==name){
 period=name;setHour(name);if(source)paint(name)
 }else if(!lights[name]&&shown!==name)setHour(name)
}
const palettes={
 morning:[[173,198,224],[255,226,181],[1.31,1.33,1.24],[15,17,14]],
 day:[[90,157,221],[208,227,244],[1.36,1.46,1.56],[10,12,13]],
 dusk:[[98,104,167],[249,157,123],[1.03,.99,.96],[2,0,2]],
 night:[[13,23,49],[86,100,155],[.57,.64,.87],[1,5,12]]
};
function halo(p,x,y,r,col){
 let g=p.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'transparent');
 p.fillStyle=g;p.fillRect(x-r,y-r,2*r,2*r)
}
function plaque(p){
 p.save();p.translate(629,814);p.rotate(-.022);
 p.shadowColor='#130c08c0';p.shadowOffsetY=6;p.shadowBlur=8;
 const g=p.createLinearGradient(-70,-40,75,40);
 ['#976334','#ecc37d','#c79753','#af7b41'].forEach((v,i)=>g.addColorStop(i/3,v));
 p.fillStyle=g;p.fillRect(-74,-43,148,86);p.shadowColor='transparent';
 p.strokeStyle='#50321b';p.lineWidth=2;p.strokeRect(-74,-43,148,86);
 p.lineWidth=1;p.strokeStyle='#79542a';p.strokeRect(-70,-39,140,78);
 for(const a of [-64,64])for(const b of [-33,33]){p.beginPath();p.arc(a,b,2,0,7);p.fillStyle='#4b331c';p.fill()}
 p.fillStyle=p.strokeStyle='#2e1c12';p.textAlign='center';p.lineWidth=1.4;
 for(const [text,y,size] of [['하루마음',-3,31],['라디오',30,29]]){
 p.font=size+'px Book,serif';p.fillText(text,0,y);p.strokeText(text,0,y)
 }
 p.restore()
}
function grade(name){
 if(films.has(name))return films.get(name);
 const c=layer(),p=c.getContext('2d'),out=p.createImageData(W,H),buf=out.data,src=source.data;
 const [top,bottom,mul,bias]=palettes[name],night=name==='night',dusk=name==='dusk';
 for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i+=4){
 const R=src[i],G=src[i+1],B=src[i+2],lum=(R+2*G+B)*.25;
 const skyMix=clamp((B-R-24)/34)*clamp((B-91)/55)*clamp((828-y)/18);
 const glass=(x>714&&x<1090&&y>681&&y<954)?clamp((R-B-19)/65)*clamp((lum-70)/60):0;
 const toward=clamp(y/785),grain=(lum-(98+.052*y))*.7;
 for(let k=0;k<3;k++){
 const a=src[i+k]*mul[k]+bias[k];
 const b=top[k]+(bottom[k]-top[k])*toward+grain;
 const w=(night||dusk)?src[i+k]*1.02:src[i+k]*.77+[53,57,71][k];
 buf[i+k]=(a+(b-a)*skyMix)*(1-glass)+w*glass
 }
 buf[i+3]=255
 }
 p.putImageData(out,0,0);p.globalCompositeOperation='screen';
 if(night){
 halo(p,898,824,336,'#ff8d1d3a');halo(p,526,174,107,'#fff3c020');
 p.fillStyle='#fff1d2';p.beginPath();p.arc(526,174,29,0,Math.PI*2);p.fill();
 }else if(dusk){
 halo(p,96,622,384,'#ff9c4873');halo(p,920,827,287,'#ff9b2230')
 }else if(name==='morning'){
 halo(p,237,442,370,'#ffd78caa');halo(p,30,781,780,'#fdc37239');p.fillStyle='#fff8dfbe';p.beginPath();p.arc(237,442,43,0,Math.PI*2);p.fill()
 }else halo(p,10,5,800,'#fff8e660');
 p.globalCompositeOperation='source-over';plaque(p);
 films.set(name,c);return c
}
let cross;
function paint(name){
 period=name;
 const frame=grade(name);cancelAnimationFrame(cross);
 const old=layer();old.getContext('2d').drawImage(sky,0,0);
 const start=performance.now();
 const animate=films.size>1&&!low.matches&&!inside;
 function mix(t){let a=animate?clamp((t-start)/640):1;
 ctx.globalAlpha=1;ctx.drawImage(old,0,0);ctx.globalAlpha=a;ctx.drawImage(frame,0,0);ctx.globalAlpha=1;
 if(a<1)cross=requestAnimationFrame(mix)
 }
 mix(start);weather()
}
let seed=19;
const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
let dots=Array.from({length:63},()=>[rnd()*611,rnd()*624,rnd()*1.5+.44,rnd()*5]);
function weather(t=0){
 cancelAnimationFrame(anim);
 if(inside||document.hidden)return;
 if(!low.matches)anim=requestAnimationFrame(weather);
 if(t&&t-lastDraw<42)return;
 lastDraw=t;fx.setTransform(2,0,0,2,0,0);fx.clearRect(0,0,W,H);
 let s=low.matches?0:t*.001;
 if(period==='night'||period==='dusk'){
 for(let [x,y,r,b] of dots){
 if(y<(x<155?312:260-x*.37)){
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
function loadPicture(){
 if(!original.complete||!original.naturalWidth||source)return;
 const p=layer().getContext('2d',{willReadFrequently:true});p.drawImage(original,0,0,W,H);
 const bitmap=p.getImageData(0,0,W,H);
 if(!bitmap.data[3])return;
 source=bitmap;paint(period);
 document.fonts.load('30px Book','하루마음 라디오').then(()=>{films.clear();paint(period)})
}

all('[data-time]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.time===mode));
all('[data-time]').forEach(b=>b.onclick=()=>{mode=b.dataset.time;try{sessionStorage.setItem('hm-clock',mode)}catch{}all('[data-time]').forEach(k=>k.setAttribute('aria-pressed',k===b));clock()});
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
let airOn=false,studioRequest=0,prevTime=-100,prevFrame=-1;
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
 p.font='16px Text,sans-serif';p.fillStyle=airOn?'#ffede1':'#958373';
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
    g.fillRect(x+6+15*k,y+8,8,9)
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
 backdrop(t,s,f);
 p.setTransform(p.canvas.width/960,0,0,p.canvas.height/600,0,0);p.clearRect(0,0,960,600);
 p.save();p.transform(...cam[f][0]);
 drawSign(p,key,0,false);drawSign(p,key,6,true);
 if(airOn){p.globalCompositeOperation='screen';halo(p,379,88,54,'#ff451649')}
 p.restore();p.save();p.transform(...cam[f][1]);
 // A small print foreshortened onto the lower right corner of the script.
 if(imprint.naturalWidth){p.save();p.transform(.87,.13,-.68,.36,402,393);p.globalAlpha=1;p.drawImage(imprint,-13,-13,26,26);p.restore()}
 const [mx,my,dx,dy]=key.slice(12);
 if(airOn){
 p.save();p.globalCompositeOperation='screen';
 const strength=motion?(level.charCodeAt(Math.floor(audio.currentTime*20))||0)/255:.45;
 halo(p,dx,dy,24,'rgba(255,168,52,'+(.15+.35*strength)+')');
 p.fillStyle='#ffba5c';p.beginPath();p.arc(dx-11+22*strength,dy-1,1.8,0,7);p.fill();p.restore()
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
 const go=!!(smooth&&!low.matches&&source&&r.top<innerHeight&&r.bottom>0&&copy.animate);
 inside=true;
 cancelAnimationFrame(anim);
 if(go){
   // Keep the masonry visible. The exterior never fills the viewport.
   cancelAnimationFrame(cross);const p=copy.getContext('2d');p.drawImage(grade(period),0,0);p.drawImage(air,0,0);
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
 document.title='세탁소 지나서 왼쪽 · 서하의 방송국';$('meta[name="theme-color"]').content='#11141d';
 window.scrollTo(0,0);$('#episode').focus({preventScroll:true});camera();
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
   for(const el of [$('.player'),$('#studioBar'),$('.props'),radioFoot,$('.radioNav')])
     animateEntry(el,[{opacity:0},{opacity:1}],{duration:505,delay:430});
   await travel.finished.catch(()=>{});
   if(id===transitionId)clean();
 }
 requestAnimationFrame(()=>{if(id===transitionId&&inside)document.body.classList.add('steady')});
}
function leave(){
 ++transitionId;clean();inside=false;audio.pause();cancelAnimationFrame(studioRequest);
 $('#landing').hidden=homeFoot.hidden=false;
 $('#station').hidden=radioFoot.hidden=true;
 $('#alleyBar').append($('.timebar'));clock();
 document.body.classList.remove('inside','steady');document.title=homeTitle;
 $('meta[name="theme-color"]').content='#eae6de';window.scrollTo(0,0);
 lastEntrance.focus({preventScroll:true});if(source){ctx.drawImage(grade(period),0,0)}weather()
}
function route(first=false){
 all('dialog[open]').forEach(d=>d.close());
 if(location.hash==='#radio'){if(!inside)enter(!first)}
 else if(inside)leave();
 if(location.hash==='#spaces')spaceMenu.showModal()
}
window.addEventListener('hashchange',()=>route());
$('#revisit').onclick=()=>camera();
const fmt=s=>pad(Math.floor(s/60))+':'+pad(Math.floor(s%60));
let duration=355,cc=true,attempt=0,queued=null;
function sync(){
 updateReader();
 const t=queued??audio.currentTime;
 seek.max=duration;seek.value=t;seek.style.setProperty('--read',100*t/duration+'%');
 $('#pos').textContent=fmt(t);$('#total').textContent=fmt(Math.round(duration));
 seek.setAttribute('aria-valuetext',fmt(t)+' / '+fmt(Math.round(duration)));
 const line=cues.find(([a,b])=>t>=a&&t<b);
 $('#sub').textContent=cc?(line?line[2]:t<3.97&&audio.paused?'“세탁소가 없어졌대요.”':audio.ended?'하루마음 라디오의 서하였습니다.':''):''
}
function display(){
 const active=!audio.paused&&!audio.ended;
 if(!active)airOn=false;
 document.body.classList.toggle('playing',airOn);
 for(const [id,label] of [['#microphone','마이크로 '],['#receiver','책상 위 라디오로 ']]){
 const el=$(id);el.title=label+(active?'일시정지':'재생');el.setAttribute('aria-label',el.title)
 }
 scene(undefined,true);
 $('#toggle use').setAttribute('href',active?'#pause':'#play');
 $('#toggle').setAttribute('aria-label',active?'일시정지':audio.ended?'처음부터 듣기':'라디오 재생');
 $('#status').textContent=active?'재생 중':audio.ended?'방송 끝':audio.currentTime>0?'일시정지':'방송 듣기';sync()
}
audio.onloadedmetadata=()=>{if(Number.isFinite(audio.duration))duration=audio.duration;if(queued!==null){audio.currentTime=queued;queued=null}sync()};
audio.onplay=()=>{if(!inside){audio.pause();return}display();$('#status').textContent='불러오는 중'};
audio.onplaying=()=>{if(!inside){audio.pause();return}airOn=true;display()};
audio.onpause=audio.onended=display;
audio.ontimeupdate=audio.onseeked=sync;
function failure(){airOn=false;display();$('#error').textContent='방송을 불러오지 못했어요. 재생을 다시 눌러 주세요.'}
audio.onerror=failure;
function jump(t){
 t=Math.min(duration,Math.max(0,t));
 if(!audio.readyState){queued=t;if(audio.networkState===0||audio.networkState===1)audio.load()}
 else audio.currentTime=t;
 sync()
}
$('#rew').onclick=()=>jump((queued??audio.currentTime)-10);
$('#fwd').onclick=()=>jump((queued??audio.currentTime)+10);
seek.oninput=()=>jump(+seek.value);
$('#toggle').onclick=()=>{
 const token=++attempt;$('#error').textContent='';
 if(!audio.paused){audio.pause();return}
 if(audio.error)audio.load();if(audio.ended)audio.currentTime=0;
 audio.play().catch(e=>{if(inside&&token===attempt&&e.name!=='AbortError')failure()})
};
$('#microphone').onclick=$('#receiver').onclick=()=>$('#toggle').click();
$('#subs').onclick=()=>{cc=!cc;$('#subs').setAttribute('aria-pressed',cc);sync()};
document.addEventListener('keydown',e=>{if(!inside||dialog.open||scriptBox.open)return;if(e.key==='Escape')location.hash='home';else if(e.code==='Space'&&!e.target.closest('button,a,input')){e.preventDefault();$('#toggle').click()}});
// The broadcast and the reader share one audio element, one cursor and the existing subtitle timings.
const scriptBox=$('#script'),paper=$('#paper'),follow=$('#follow'),readPlay=$('#readPlay');
let currentCue=-1;
function selectCue(n,force=false){
 if(!scriptBox.open)return;
 if(!force&&currentCue===n)return;
 paper.querySelector('[aria-current]')?.removeAttribute('aria-current');
 currentCue=n;
 const line=paper.children[n];if(!line)return;
 line.setAttribute('aria-current','true');
 if(follow.getAttribute('aria-pressed')==='true'){
  const y=line.getBoundingClientRect().top-paper.getBoundingClientRect().top;
  if(force||y<4||y>paper.clientHeight*.55)paper.scrollTo({top:paper.scrollTop+y-paper.clientHeight*.24,behavior:low.matches||force?'instant':'smooth'})
 }
}
function updateReader(){
 if(!scriptBox.open)return;
 readPlay.textContent=audio.paused?'재생':'일시정지';
 const t=queued??audio.currentTime;
 let n=cues.findIndex(row=>row[0]>t);
 selectCue(n<0?cues.length-1:Math.max(0,n-1))
}
function readScript(){
 if(!paper.children.length){
 cues.forEach(([start,end,text],i)=>{
 const row=document.createElement('button');row.textContent=text;
 row.onclick=()=>{follow.setAttribute('aria-pressed','true');jump(start);if(audio.paused)$('#toggle').click();selectCue(i,true)};
 paper.appendChild(row)
 })
 }
 scriptBox.showModal();follow.setAttribute('aria-pressed','true');currentCue=-1;updateReader();selectCue(currentCue,true)
}
$('#read').onclick=$('#sheet').onclick=readScript;
$('#scriptClose').onclick=()=>scriptBox.close();
scriptBox.onclick=e=>{if(e.target===scriptBox)scriptBox.close()};
readPlay.onclick=()=>$('#toggle').click();
follow.onclick=()=>{const on=follow.getAttribute('aria-pressed')!=='true';follow.setAttribute('aria-pressed',on);if(on)selectCue(currentCue,true)};
for(const event of ['wheel','touchmove','keydown'])paper.addEventListener(event,()=>follow.setAttribute('aria-pressed','false'),{passive:true});

clock();original.addEventListener('load',loadPicture);original.decode().then(loadPicture,loadPicture);setInterval(clock,15000);
window.addEventListener('pageshow',()=>{clock();if(inside)scene(undefined,true);else weather()});
window.addEventListener('pagehide',()=>{audio.pause()});sync();route(true);

document.fonts.ready.then(()=>scene(undefined,true));
