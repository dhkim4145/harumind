'use strict';
// A single clock follows the view, even while the radio is in frame.
// All coordinates refer to the original 852px window, before the pan transform.
function eveningScene(surface,pane){
 const layer=$('evening'), width=layer.width,height=layer.height;
 const out=layer.getContext('2d');
 const duration=48;
 const interior=$('nightRoom'),surround=$('tint');
 const mix=(a,b,t)=>a+(b-a)*t;
 const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
 const ramp=(a,b,x)=>ease((x-a)/(b-a));
 const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 const source=surface.getContext('2d').getImageData(0,0,width,height);
 const rgb=source.data;
 // Window groups, in seconds. Neighbours in one room share a switch.
 const homes=[
  [7.5,[[548,844,580,863],[587,841,604,858],[618,835,645,856]]],
  [12,[[122,902,161,929],[99,862,119,879]]],
  [15.8,[[692,891,715,912],[721,890,747,907]]],
  [20.5,[[573,953,594,981],[611,953,638,986],[669,951,713,984]]],
  [25.6,[[213,897,236,929],[266,894,294,933]]],
  [29,[[479,855,506,873],[453,837,474,853]]],
  [33.5,[[508,902,543,924],[548,902,574,923]]],
  [37.8,[[799,878,820,967]]],
  [42,[[331,896,413,939]]]
 ];
 // Extract the lamp light from the painted panes, keeping mullions, branches
 // and wires in front. The very same mask removes the light at sunset.
 const patches=[];
 for(const [time,rects] of homes)for(const [x0,y0,x1,y1] of rects){
   const w=x1-x0,h=y1-y0,patch=canvas(w,h),pc=patch.getContext('2d');
   const pixels=pc.createImageData(w,h),p=pixels.data;
   for(let y=0;y<h;y++)for(let x=0;x<w&&x+x0<width;x++){
     const k=4*((y0+y)*width+x0+x),i=4*(y*w+x);
     const r=rgb[k],g=rgb[k+1],b=rgb[k+2];
     const amber=ramp(20,80,r-b)*ramp(110,185,r)*ramp(40,115,g);
     const light=Math.max(amber,ramp(210,245,r)*ramp(138,200,g));
     p[i]=r*1.08+7;p[i+1]=g*1.12+5;p[i+2]=b*1.1;p[i+3]=255*light;
     rgb[k]=mix(r,96+g*.19,light);
     rgb[k+1]=mix(g,70+g*.19,light);
     rgb[k+2]=mix(b,82+g*.27,light);
   }
   pc.putImageData(pixels,0,0);
   patches.push({time,patch,x:x0,y:y0,w,h});
 }
 const sundown=canvas(width,height);
 sundown.getContext('2d').putImageData(source,0,0);
 // Compute blue hour and the night palette once. Preserve the warm edge of
 // the horizon longer than the zenith and retain blue light on snow.
 const dawn=canvas(width,height),day=canvas(width,height);
 paintDaylight(rgb,dawn,day,ramp);
 const blue=canvas(width,height),night=canvas(width,height);
 const mid=blue.getContext('2d'),end=night.getContext('2d');
 const twilight=mid.createImageData(width,height),dark=end.createImageData(width,height);
 const m=twilight.data,d=dark.data;
 for(let y=80;y<height;y++){
   const horizon=ramp(280,750,y);
   const afterglow=ramp(440,750,y);
   for(let x=29;x<width;x++){
     const k=(y*width+x)*4,r=rgb[k],g=rgb[k+1],b=rgb[k+2];
     const l=.28*r+.48*g+.24*b;
     const sky=(1-ramp(745,794,y))*ramp(83,150,l)*ramp(80,158,b);
     const cloud=sky*ramp(8,100,r-g);
     const snow=ramp(775,830,y)*ramp(121,212,l)*ramp(100,150,b);
     const red=ramp(32,120,r-b)*ramp(45,120,r-g)*(1-sky);
     const base=Math.max(0,l-38);
     const glint=afterglow*sky;
     m[k]=10+base*.34+glint*117+red*48+cloud*23;
     m[k+1]=12+base*.38+glint*39+sky*9;
     m[k+2]=34+base*.59+sky*21+snow*21;
     d[k]=6+base*.14+sky*(2+19*horizon)+red*41+snow*35;
     d[k+1]=10+base*.23+sky*(1+13*horizon)+snow*35;
     d[k+2]=23+base*.424+sky*(6+24*horizon)+snow*35;
     // Steady streetlight, little hillside windows and light on the utility pole.
     if(y>565){
       const bulb=1-ramp(.15,1,((x-734)/46)**2+((y-622)/34)**2);
       const pole=(1-ramp(2,8,Math.abs(x-665)))*ramp(602,657,y)*(1-ramp(732,824,y));
       const far=ramp(766,796,y)*(1-ramp(868,915,y));
       const berries=x<180&&y>1030?ramp(52,98,r-b)*ramp(1030,1130,y)*(1-ramp(132,180,x)):0;
       const power=ramp(24,85,r-b)*ramp(118,206,r);
       const keep=Math.max(bulb*Math.max(power,ramp(180,224,g)),power*.92*pole,power*.96*far,berries);
       if(keep>0)for(let i=0;i<3;i++){
         m[k+i]=mix(m[k+i],rgb[k+i],keep);
         d[k+i]=mix(d[k+i],rgb[k+i]*1.06,keep);
       }
     }
     m[k+3]=d[k+3]=255;
   }
 }
 mid.putImageData(twilight,0,0);end.putImageData(dark,0,0);
 // Feather light on the plaster and the street below each source.
 function glow(ctx,x,y,rx,ry,strength){
   ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
   ctx.globalCompositeOperation='screen';ctx.globalAlpha=strength;
   const grad=ctx.createRadialGradient(0,0,0,0,0,1);
   grad.addColorStop(0,'#ffd078');grad.addColorStop(.34,'#fa863bb0');
   grad.addColorStop(.67,'#fa7e393e');grad.addColorStop(1,'#ff773300');
   ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
 for(const [ctx,v] of [[mid,.62],[end,1]]){
   glow(ctx,733,623,109,99,.57*v);
   glow(ctx,733,620,31,24,.69*v);
   glow(ctx,742,694,95,125,.12*v);
   glow(ctx,713,814,128,30,.14*v);
   glow(ctx,513,1061,126,171,.11*v);
 }
 // Composite the sky with opacity alone. Only the narrow strip of
 // windows needs to be redrawn as a group of lights comes on.
 out.clip(pane);out.drawImage(sundown,0,0);
 for(const c of [dawn,day,blue,night]){
   const ctx=c.getContext('2d');
   ctx.globalCompositeOperation='destination-in';ctx.fill(pane);
   c.style.opacity=0;c.setAttribute('aria-hidden','true');
   $('snow').before(c);
 }
 const street=canvas(width,273),houses=street.getContext('2d');
 street.style.top='743px';street.setAttribute('aria-hidden','true');
 $('snow').before(street);
 houses.translate(0,-743);houses.clip(pane);
 const air=$('dayAir'),beam=$('sunlight'),dusk=$('dusk');
 let previous=-1,current=null;
 function paint(values){
   const [morning,noon,a,b,shade,t,sun]=values;
   current=values;
   dawn.style.opacity=morning.toFixed(4);day.style.opacity=noon.toFixed(4);
   blue.style.opacity=a.toFixed(4);night.style.opacity=b.toFixed(4);
   // Redraw even when crossing switch times backwards (dawn or a preview).
   if(previous!==t){
     houses.clearRect(0,743,width,273);
     for(const {time,patch,x,y,w,h} of patches){
       if(t<=time)continue;
       houses.globalAlpha=ramp(time,time+1.18,t);houses.drawImage(patch,x,y);
       glow(houses,x+w*.5,y+h*.51,w*.98+16,h*1.21+12,ramp(time,time+2.1,t)*(.20+.11*ramp(10,42,time)));
     }
     previous=t;
   }
   const daylight=(noon+morning*(1-noon))*(1-a);
   const cool=(.57*morning*(1-noon)+noon)*(1-a);
   const exposure=daylight<.001?'none':'saturate('+(1-.35*cool).toFixed(3)+') brightness('+(1+.118*daylight).toFixed(3)+')';
   surface.style.filter=dusk.style.filter=exposure;
   beam.style.opacity=sun.toFixed(3);
   air.style.opacity=(.68*daylight).toFixed(3);
   interior.style.opacity=shade.toFixed(4);
   surround.style.setProperty('--night',shade.toFixed(3));
   $('horizon').style.opacity=(.78*a+.22*b).toFixed(3);
 }
 const key=$('timeKey'),panel=$('timePanel'),clock=$('localTime');
 const choices=Array.from(panel.querySelectorAll('button'));
 const samples={morning:480,day:750,evening:1030,night:1260};
 const arrival=new URLSearchParams(location.search).get('arrival');
 let pinned=parent!==window&&houseClock.periods.includes(arrival);
 let mode=houseClock.roomMode(houseClock.read()),enabled=false,timer=0,job=0,offset=0;
 function refreshKey(){
   for(const choice of choices)choice.setAttribute('aria-pressed',String(choice.dataset.phase===mode));
   key.toggleAttribute('data-preview',mode!=='live');
   const label=mode==='live'?'자동':choices.find(b=>b.dataset.phase===mode).textContent.trim();
   key.title='시간대 선택 · '+label;
   key.setAttribute('aria-label',key.title);
   return label;
 }
 refreshKey();
 addEventListener('message',e=>{
   if(e.source!==parent||e.origin!==location.origin||e.data!=='arrived'||!pinned)return;
   pinned=false;
   if(mode==='live'&&houseClock.resolve('auto')!==arrival)sync(true);
 });
 function readClock(){
   const now=new Date();
   clock.textContent=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
   return localMinutes(now);
 }
 function target(){
   if(mode==='replay'){
     const t=offset;
     return [0,0,ramp(2,27,t),ramp(20,duration,t),.52*ramp(4,29,t)+.48*ramp(19,duration,t),t,0];
   }
   if(mode==='live'){
     readClock();
     const phase=pinned?arrival:houseClock.resolve('auto');
     return winterAt(samples[houseClock.roomMode(phase)]);
   }
   return winterAt(samples[mode]);
 }
 function cancel(){
   clearTimeout(timer);cancelAnimationFrame(job);job=0;
 }
 function run(){
   job=0;
   if(!enabled||document.hidden)return;
   if(mode==='live'){
     // Sample the wall clock instead of accumulating drift with frame deltas.
     timer=setTimeout(()=>{const next=target();if(next.some((n,i)=>n!==current[i]))sync(true);else run()},10000);
   }else if(mode==='replay'&&offset<duration){
     const started=performance.now(),base=offset;
     function replayFrame(now){
       offset=Math.min(duration,base+Math.max(0,now-started)/1000);
       if(offset-previous>=.075||offset===duration)paint(target());
       if(offset<duration)job=requestAnimationFrame(replayFrame);
       else job=0;
     }
     job=requestAnimationFrame(replayFrame);
   }
 }
 function sync(animate=false){
   cancel();
   if(document.hidden)return;
   const goal=target();
   if(animate&&current&&!reduced.matches){
     const origin=current,begin=performance.now();
     function transition(now){
       const t=ramp(0,1050,now-begin);
       paint(goal.map((v,i)=>mix(origin[i],v,t)));
       if(t<1)job=requestAnimationFrame(transition);
       else run();
     }
     job=requestAnimationFrame(transition);
   }else {paint(goal);run()}
 }
 function dismiss(focus=false){
   panel.hidden=true;key.setAttribute('aria-expanded','false');
   if(focus)key.focus({preventScroll:true});
   reveal();
 }
 key.onclick=event=>{
   if(!panel.hidden){dismiss();return}
   lamp.close();$('guide').hidden=true;panel.hidden=false;
   key.setAttribute('aria-expanded','true');readClock();reveal();
   if(event.detail===0)choices.find(b=>b.dataset.phase===mode).focus({preventScroll:true});
 };
 for(const button of choices)button.onclick=()=>{
   mode=button.dataset.phase;
   pinned=false;const label=refreshKey();
   if(mode!=='replay'&&parent!==window)parent.postMessage({kind:'roomTime',value:houseClock.homeMode(mode)},location.origin);
   $('notice').textContent=mode==='replay'?label:label+' 풍경';
   dismiss(true);
   if(mode==='replay'){
     offset=0;tour(0);
     if(!enabled)winter.resume();
   }
   sync(true);
 };
 document.addEventListener('pointerdown',e=>{
   if(!panel.hidden&&!panel.contains(e.target)&&!key.contains(e.target))dismiss();
 },true);
 document.addEventListener('focusin',e=>{
   if(!panel.hidden&&!panel.contains(e.target)&&e.target!==key)dismiss();
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden)dismiss(true)});
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden)cancel();
   else if(enabled||!current)sync();
   else if(!panel.hidden)readClock();
 });
 window.addEventListener('pageshow',e=>{if(e.persisted&&enabled)sync()});
 paint(target());
 return {motion(on){
   enabled=on;
   if(on)sync();
   else cancel();
 }};
}
