(()=>{
'use strict';
const base=new URL('.',document.currentScript.src),url=name=>new URL(name,base).href;
const host=document.createElement('div'),wide=document.body.classList.contains('wide');
host.style.cssText='position:absolute;z-index:4;pointer-events:auto;overflow:visible;'+(wide?'left:380px;top:618px;width:132px;height:146px':'left:406px;top:1298px;width:160px;height:177px');
document.getElementById('panorama').append(host);
const s=host.attachShadow({mode:'open'});
s.innerHTML=`<style>
*{box-sizing:border-box}button{font:15px system-ui;color:#fff4dd;cursor:pointer;background:#161928c9;border:1px solid #fff5d94d;border-radius:40px;padding:12px 16px;-webkit-tap-highlight-color:transparent}
#orb{position:absolute;inset:0;width:100%;height:100%;padding:0;background:none;border:none;filter:drop-shadow(1px 5px 4px #2a14097a);touch-action:manipulation}
#orb:focus-visible{outline:3px dashed #ffe6a9}
#orb img{display:block;width:100%;height:100%;clip-path:polygon(50% 1%,66% 3%,80% 10%,92% 22%,97% 34%,97% 51%,90% 65%,84% 73%,86% 77%,86% 84%,89% 90%,84% 95%,70% 98%,30% 98%,16% 95%,11% 90%,14% 84%,14% 77%,17% 73%,10% 65%,3% 51%,3% 34%,8% 22%,20% 10%,34% 3%);pointer-events:none}
#orb:after{position:absolute;content:"";inset:2% 3% 13%;border-radius:50%;background:radial-gradient(circle at 62% 61%,#ffdf916d,transparent 48%);animation:light 5s infinite ease-in-out}
@keyframes light{50%{opacity:.25}}
#orb:before{content:'';position:absolute;inset:2% 3% 13%;border-radius:50%;z-index:1;background:radial-gradient(ellipse 8% 16% at 50% 16%,#fff6d5ba,transparent);opacity:0;transform:rotate(22deg);transition:.7s}
#orb:hover:before,#orb:active:before{opacity:.85;transform:rotate(55deg)}
#hint{position:absolute;bottom:105%;left:50%;transform:translateX(-50%);background:#151629ce;font:500 21px system-ui;white-space:nowrap;padding:9px 17px;border-radius:35px;pointer-events:none}
dialog{border:0;color:#fff4df;padding:0;background:#151a29}
#world{width:100vw;height:100%;max-width:none;max-height:none;overflow:hidden}
#world>img,canvas,video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:63% 54%;pointer-events:none}
#world.travel.portrait,#world.travel.portrait::backdrop{background:transparent}
.portrait.travel>img{opacity:0}
.portrait.travel.ready>img{opacity:1}
video{opacity:0;transition:opacity .35s}
header,footer{position:absolute;left:0;right:0;padding:clamp(20px,4vw,56px);text-shadow:0 1px 10px #101323;background:linear-gradient(#101522a6,transparent);transition:opacity .6s}
header{top:0;font:clamp(22px,3vw,38px) serif}small{display:block;font:13px system-ui;letter-spacing:.2em;color:#ffe3b8;margin-bottom:8px}
footer{bottom:0;display:flex;align-items:center;justify-content:center;gap:9px;padding:42px 5px max(18px,env(safe-area-inset-bottom));background:linear-gradient(transparent,#101425aa);font:13px system-ui}
.travel header,.travel footer{opacity:0}
#end{width:min(360px,90vw);padding:28px 20px;text-align:center;border-radius:24px;background:#161c2df2;font:21px serif}
#end::backdrop{background:#11172a55}#end button{display:block;width:100%;margin-top:14px}#again{background:#ffe3b5;color:#291909}
@media(max-width:410px){footer{gap:5px}footer button{font-size:13px;padding:12px 10px}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
</style>
<button id="orb" aria-label="스노우글로브 열기" aria-haspopup="dialog"><img draggable="false" src="${url('glass.webp')}" alt=""><span hidden id="hint">스노우글로브 열기</span></button>
<dialog id="world" aria-label="불을 끄지 않은 거실"><img alt="겨울 마당"><canvas></canvas><video muted playsinline></video><header><small>하루마음 풍경음악</small>불을 끄지 않은 거실</header><footer><button id="back">‹ 거실로</button><button id="play">재생</button><span id="time">0:00</span><button id="snow">눈 멈춤</button></footer><audio></audio></dialog>
<dialog id="end" aria-label="음악 감상 종료">음악이 잠시 쉬어갑니다<button id="again">한 번 더 듣기</button><button id="leave">거실로 돌아가기</button></dialog>`;
const get=id=>s.getElementById(id),orb=get('orb'),world=get('world'),end=get('end'),m=s.querySelector('audio'),v=s.querySelector('video'),c=s.querySelector('canvas'),ctx=c.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const send=open=>{if(parent!==window)parent.postMessage({kind:'snowGlobe',open},location.origin)};
let raf,last=0,snow=!reduced,guard,token=0;
const flakes=Array.from({length:290},()=>[Math.random(),Math.random(),Math.random(),Math.random()*6]);
function draw(t){
 if(!world.open||!snow)return;
 raf=requestAnimationFrame(draw);if(t-last<32)return;last=t;
 if(c.width!==innerWidth||c.height!==innerHeight){c.width=innerWidth;c.height=innerHeight}
 ctx.clearRect(0,0,c.width,c.height);
 for(let [x,y,z,p] of flakes.slice(0,Math.min(290,c.width*.24))){
 ctx.fillStyle='rgba(255,246,235,'+(.2+.38*z)+')';ctx.beginPath();ctx.arc(x*c.width+11*Math.sin(t*.00045+p),((y*c.height+t*(.009+.025*z))%c.height),.55+z*z*2,0,7);ctx.fill()}
}
function state(){get('play').textContent=m.ended?'다시 듣기':m.paused?'재생':'일시정지';get('snow').textContent=snow?'눈 멈춤':'눈 내리기'}
function play(){m.play().catch(state)}
m.onpause=m.onplay=state;
m.ontimeupdate=()=>get('time').textContent=Math.floor(m.currentTime/60)+':'+String(Math.floor(m.currentTime%60)).padStart(2,'0');
m.onended=()=>{state();if(world.open&&!end.open)end.showModal()};
const portrait=()=>!wide&&innerWidth*3<=innerHeight*2;
function prepare(){
 if(reduced||!portrait()||navigator.connection?.saveData||world.open)return;
 v.preload='auto';v.muted=true;v.src=url('portrait.mp4');
 world.querySelector('img').src=url('yard.webp')
}
function finish(){
 const traveling=world.classList.contains('travel');
 clearTimeout(guard);v.pause();v.style.opacity=0;world.classList.remove('travel','ready');if(traveling&&world.open&&snow)raf=requestAnimationFrame(draw);get('back').disabled=get('snow').disabled=get('play').disabled=false}
v.onended=v.onerror=finish;
v.ontimeupdate=()=>{if(world.classList.contains('portrait')){if(v.currentTime>4)world.classList.add('ready');return}let p=Math.min(1,Math.max(0,(v.currentTime-1.45)/3.15));p=p*p*(3-2*p);v.style.objectPosition=(23+40*p-4*Math.sin(p*Math.PI*2))+'% '+(68-14*p+5*Math.sin(p*Math.PI))+'%'};
function close(){if(!world.open)return;token++;finish();m.pause();cancelAnimationFrame(raf);end.close();world.close();send(false);orb.focus({preventScroll:true})}
function open(){
 if(world.open||document.querySelector('dialog[open]'))return;
 get('hint').hidden=true;send(true);world.showModal();
 if(!m.src){world.querySelector('img').src=url('yard.webp');m.src=url('b01.mp3')}
 play();state();
 if(!reduced){
 let id=++token;world.classList.add('travel');get('back').disabled=get('snow').disabled=get('play').disabled=true;
 const vertical=portrait();
 world.classList.toggle('portrait',vertical);
 v.muted=true;v.style.objectPosition=vertical?'63% 54%':'23% 68%';
 const src=url(vertical?'portrait.mp4':'entry.mp4');
 if(v.src!==src)v.src=src;else if(v.currentTime)v.currentTime=0;guard=setTimeout(finish,10500);
 v.play().then(()=>{if(id===token&&world.open&&!v.paused)v.style.opacity=1}).catch(()=>{if(id===token)finish()})}
}
get('back').onclick=get('leave').onclick=close;
get('again').onclick=()=>{end.close();m.currentTime=0;play()};
get('play').onclick=()=>m.paused?play():m.pause();
get('snow').onclick=()=>{snow=!snow;cancelAnimationFrame(raf);ctx.clearRect(0,0,c.width,c.height);if(snow)raf=requestAnimationFrame(draw);state()};
world.oncancel=e=>{e.preventDefault();close()};
for(const d of [world,end])for(const type of ['pointerdown','pointerup','pointermove','click','keydown'])d.addEventListener(type,e=>e.stopPropagation());
orb.onpointerdown=e=>e.stopPropagation();orb.onclick=e=>{e.stopPropagation();open()};
window.addEventListener('pagehide',close);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&world.open){m.pause();finish()}});
function hint(){prepare();try{if(localStorage.getItem('hm-globe-1'))return;localStorage.setItem('hm-globe-1','1')}catch{}
 if(!world.open){get('hint').hidden=false;setTimeout(()=>get('hint').hidden=true,3000)}}
window.addEventListener('message',e=>{if(e.source===parent&&e.origin===location.origin&&e.data==='arrived')hint()});
if(parent===window)hint()
})();
