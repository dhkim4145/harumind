'use strict';
// Bake a second lighting pass once. The two views share the exact same
// coordinates, so the lamp never moves relative to the furniture.
function paintDusk(surface,windowPane){
 const canvas=$('dusk'),ctx=canvas.getContext('2d');
 const w=canvas.width,h=canvas.height;
 ctx.drawImage(surface,0,0);
 const gradient=(g,stops)=>{
   for(const [at,color] of stops)g.addColorStop(at,color);
   ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 };
 ctx.globalCompositeOperation='multiply';
 gradient(ctx.createRadialGradient(344,890,275,344,890,1260),[
  [0,'#fffbfa'],[.34,'#b9b2b9'],[.56,'#706981'],[.84,'#544f70'],[1,'#5d596c']
 ]);
 // Remove the amber cast around the bulb and under the pleated fabric.
 gradient(ctx.createRadialGradient(1030,543,80,1030,543,630),[
  [0,'#625986'],[.46,'#aea4c9'],[1,'#ffffff']
 ]);
 ctx.globalCompositeOperation='screen';
 gradient(ctx.createLinearGradient(400,0,1580,0),[[0,'#080715'],[.6,'#131124'],[1,'#100d19']]);
 ctx.save();
 ctx.translate(878,0);ctx.scale(1.14,1.14);
 const linen=new Path2D('M-65 490 L0 311 L30 245 Q123 196 238 242 L337 489 Q338 516 136 526 Q-55 520 -65 490 Z');
 ctx.clip(linen);
 ctx.globalCompositeOperation='source-over';
 const blue=ctx.createLinearGradient(-64,0,334,0);
 blue.addColorStop(0,'#d8b8a967');blue.addColorStop(.4,'#9885904a');blue.addColorStop(1,'#5e50602b');
 ctx.fillStyle=blue;ctx.fillRect(-68,200,410,350);ctx.restore();
 // Leave the sunset and snow untouched. Feather the reflected light on the sill.
 ctx.globalCompositeOperation='destination-out';
 ctx.fillStyle='#000';ctx.fill(windowPane);
 gradient(ctx.createRadialGradient(411,991,215,411,991,540),[[0,'#0009'],[1,'#0000']]);
 ctx.globalCompositeOperation='source-over';
}

// The four corners of the lighting mix are sunset/night and lamp on/off.
// Prepare the two night exposures once. The dimmer and the evening clock
// each control one opacity, independent of the other and of camera position.
function paintNightRoom(surface){
 const w=surface.width,h=surface.height;
 const lit=$('nightLit').getContext('2d',{alpha:false});
 const unlit=$('nightUnlit').getContext('2d',{alpha:false});
 // Work in horizontal bands to avoid two extra full-size CPU pixel buffers.
 const source=surface.getContext('2d');
 const band=192;
 const dark=unlit.createImageData(w,band),off=dark.data;
 const step=10;
 const field=new Float32Array((Math.ceil(w/step)+1)*3);
 function lightRow(y){
   for(let x=0,i=0;x<w+step;x+=step){
     // Smooth pools of direct and reflected light in panorama coordinates.
     const pool=(cx,cy,rx,ry)=>Math.exp(-(((x-cx)/rx)**2+((y-cy)/ry)**2));
     const windowLight=pool(292,1050,720,720);
     const bulb=pool(1032,476,254,226);
     const shade=pool(1032,487,506,605);
     const books=pool(1250,1065,518,520);
     const table=pool(501,1450,435,258);
     const floor=pool(1110,1734,468,234);
     const spill=.065+.79*shade+.33*bulb+.41*books+.58*table+.32*floor;
     field[i++]=.74+.59*windowLight+.1*pool(1100,950,870,1070);
     field[i++]=Math.min(1,spill);
     field[i++]=bulb;
   }
 }
 // Spread the work over the opening seconds, while the sunset remains
 // unchanged. Never show a partially painted exposure.
 let complete;
 const painted=new Promise(resolve=>{complete=resolve});
 let top=0;
 function paintBand(){
   const rows=Math.min(band,h-top);
   const image=source.getImageData(0,top,w,rows),pixels=image.data;
   for(let row=0;row<rows;row++){
     lightRow(top+row);
     let k=row*w*4;
     for(let j=0;j<field.length-3;j+=3){
       let ambient=field[j],warm=field[j+1],glow=field[j+2];
       const da=(field[j+3]-ambient)/step,dw=(field[j+4]-warm)/step,dg=(field[j+5]-glow)/step;
       for(let n=0,count=Math.min(step,w-j/3*step);n<count;n++,k+=4,ambient+=da,warm+=dw,glow+=dg){
         const r=pixels[k],g=pixels[k+1],b=pixels[k+2];
         const l=(.28*r+.53*g+.19*b)*ambient;
         // Blue skylight still reveals the wood grain with the lamp off.
         const cr=4+.204*l+.035*r,cg=6+.277*l+.031*g,cb=14+.417*l+.028*b;
         off[k]=cr;off[k+1]=cg;off[k+2]=cb;off[k+3]=255;
         // Keep texture in the linen highlights. The lamp gives the ceramic,
         // paper and brass a warmer edge without brightening the whole room.
         const light=warm*(.88+.12*g/200);
         pixels[k]=cr+(r*1.10-cr)*light+glow*17;
         pixels[k+1]=cg+(g*.969-cg)*light+glow*8;
         pixels[k+2]=cb+(b*.74-cb)*light+glow*2;
       }
     }
   }
   lit.putImageData(image,0,top);
   unlit.putImageData(dark,0,top,0,0,w,rows);
   top+=rows;
   if(top<h)requestAnimationFrame(paintBand);
   else {$('nightRoom').hidden=false;complete()}
 }
 requestAnimationFrame(paintBand);
 return painted;
}

function connectLamp(setting){
 const shade=$('shade'),panel=$('dimmer'),lights=$('lights'),power=$('power'),slider=$('brightness');
 const saved=setting.initial;
 const valid=n=>Number.isInteger(n)&&n>=0&&n<=100;
 let value=valid(saved?.value)?saved.value:100;
 let last=valid(saved?.last)&&saved.last>0?saved.last:100;
 function remember(immediate){
   setting.save({value,last:value||last},immediate);
 }
 function close(){
   panel.hidden=true;lights.setAttribute('aria-expanded','false');
 }
 function open(){
   $('guide').hidden=true;
   panel.hidden=false;lights.setAttribute('aria-expanded','true');reveal(5200);
 }
 function set(n,sliding){
   value=Math.max(0,Math.min(100,Math.round(n)));
   if(value&&!sliding)last=value;
   document.body.classList.toggle('dimming',sliding);
   const powerLevel=value/100;
   document.body.style.setProperty('--dusk',1-powerLevel);
   // At low power, retain the soft amber filament colour in the fabric.
   $('nightRoom').style.setProperty('--filament',4*powerLevel*(1-powerLevel));
   slider.value=value;
   slider.setAttribute('aria-valuetext',value?value+'%':'꺼짐');
   $('percent').textContent=value+'%';
   for(const b of [shade,power])b.setAttribute('aria-pressed',String(value>0));
   lights.classList.toggle('lit',value>0);
 }
 set(value,false);
 function toggle(){set(value?0:last,false);remember(true);open()}
 function adjust(n){set(n,true);remember(false);open()}
 function finish(){if(value)last=value;remember(true);document.body.classList.remove('dimming');idle(5200)}
 // Pointer taps are handled after directional gesture recognition in room.js.
 shade.onclick=e=>{if(e.detail===0)toggle()};
 power.onclick=toggle;
 lights.onclick=()=>{if(panel.hidden)open();else{close();reveal()}};
 slider.onpointerdown=()=>{usingRange=true;open()};
 slider.oninput=()=>adjust(Number(slider.value));
 slider.onchange=finish;
 slider.onpointerup=finish;
 slider.onpointercancel=finish;
 return {
   get value(){return value},toggle,adjust,finish,close,
   prepare(surface,pane){paintDusk(surface,pane);return paintNightRoom(surface)},
   pan(edge){shade.disabled=edge<940}
 };
}
