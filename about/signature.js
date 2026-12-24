'use strict';
(()=>{
 const sign=document.querySelector('#signature');
 const pen=sign.querySelector('#pen'), halo=sign.querySelector('#halo'), point=sign.querySelector('#point');
 const stops=[...sign.querySelectorAll('stop')];
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const clamp=x=>Math.max(0,Math.min(1,x));
 const smooth=x=>x*x*(3-2*x);
 const n=x=>Number(x.toFixed(5));
 const set=(el,k,v)=>el.setAttribute(k,n(v));
 // 동일한 R01 타이밍. 글자 윤곽은 생성하지 않고 그라데이션만 바꾼다.
 function draw(t){
   const step=(a,b)=>clamp((t-a)/(b-a));
   const p=step(.12,1.39);
   pen.setAttribute('d','M242.125 17h'+n(110*(1-(1-p)**2.4*(1+1.85*p))));
   set(pen,'opacity',smooth(step(.12,.30)));
   set(pen,'stroke-width',4.6*(.32+.68*smooth(step(.12,.47))));
   const soak=smooth(step(1.69,2.07)),radius=7.35*(1-(1-step(1.56,1.76))**3)+.65*soak;
   set(point,'r',radius);set(point,'opacity',smooth(step(1.56,1.655)));
   set(halo,'r',radius+4.6*soak);
   set(halo,'opacity',.13*smooth(step(1.56,1.66))*(1-smooth(step(1.66,2.15))));
   stops.forEach((stop,i)=>{const a=1.91+.54*(1-i/24);set(stop,'stop-opacity',smooth(step(a,a+1.25)))});
 }
 let visible=false,raf=0,last=0,time=0,phase='waiting';
 function end(){
   cancelAnimationFrame(raf);raf=0;draw(5.5);phase='done';sign.disabled=false;
 }
 function frame(now){
   raf=0;
   if(last)time+=(now-last)/1000;
   last=now;
   if(time>=3.70){end();return} // 남은 1.8초와 그 뒤에도 완성된 로고를 유지한다.
   draw(time);raf=requestAnimationFrame(frame);
 }
 function sync(){
   if(phase==='done')return;
   if(document.hidden||!visible||document.querySelector('dialog[open]')){
     if(raf)cancelAnimationFrame(raf);
     raf=last=0;return;
   }
   if(!raf){phase='drawing';raf=requestAnimationFrame(frame)}
 }
 sign.addEventListener('click',()=>{
   if(phase!=='done')return;
   phase='drawing';sign.disabled=true;time=last=0;draw(0);sync();
 });
 if(!('IntersectionObserver' in window)){end();sign.disabled=true;return}
 const watch=new IntersectionObserver(([entry])=>{
   visible=entry.isIntersecting && entry.intersectionRatio>=.97;
   sync();
 },{threshold:[0,.97,1],rootMargin:'0px 0px -20px 0px'});
 watch.observe(sign);
 document.addEventListener('visibilitychange',sync);
 const menus=new MutationObserver(sync);
 document.querySelectorAll('dialog').forEach(d=>menus.observe(d,{attributes:true,attributeFilter:['open']}));
 motion.addEventListener?.('change',()=>{if(motion.matches)end()});
 if(motion.matches)end();else draw(0);
})();
