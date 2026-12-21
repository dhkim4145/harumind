'use strict';
// Both effects use the artwork's own coordinate system. Only the glass and
// the small area above the cup need to be redrawn as the room sits still.
function winterScene(surface, reduced) {
  const glass=document.getElementById('snow');
  const mist=document.getElementById('steam');
  const button=document.getElementById('motion');
  const ctx=glass.getContext('2d'), vapor=mist.getContext('2d');
  const tau=Math.PI*2, {sin,cos,exp}=Math;
  const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
  const between=(a,b)=>a+(b-a)*Math.random();
  // Exclude the window frame, the folds of the curtain, the vase and lamp.
  const pane=new Path2D('M61 87 L816 82 L816 531 L802 559 Q800 568 816 575 L816 1209 L79 1212 L83 1176 L121 1138 L170 1116 L171 1092 L122 1117 L66 1065 L31 1055 L30 963 Q33 779 45 701 L49 584 L46 481 Q58 385 58 252 Z');
  const sprites=[];
  for(const edge of [.52,.36,.16]) {
    const el=document.createElement('canvas'); el.width=el.height=48;
    const paint=el.getContext('2d');
    const glow=paint.createRadialGradient(24,24,0,24,24,24);
    glow.addColorStop(0,'rgba(255,253,246,1)');
    glow.addColorStop(edge,'rgba(255,248,244,.87)');
    glow.addColorStop(.79,'rgba(235,240,255,.22)');
    glow.addColorStop(1,'rgba(240,240,255,0)');
    paint.fillStyle=glow;paint.fillRect(0,0,48,48);sprites.push(el);
  }
  const flakes=[];
  // Distant pinpoints, middle-distance flakes and a few close, soft ones.
  [[164,1.45,2.65,38,74,.42,.73],[82,2.8,5.1,74,136,.61,.95],[19,5.5,10.8,124,186,.41,.80]].forEach(([n,s0,s1,v0,v1,a0,a1],layer)=>{
    for(let i=0;i<n;i++)flakes.push({
      layer,x:between(-60,902),y:between(22,1250),phase:between(0,tau),
      fall:between(v0,v1),drift:between(-5,9),sway:between(6,14)*(layer+1),
      size:between(s0,s1),rate:between(.92,2.2),alpha:between(a0,a1)
    });
  });
  function snowfall(dt,t) {
    ctx.clearRect(0,0,glass.width,glass.height);
    ctx.save();ctx.clip(pane);
    const wind=9*sin(.42*t)+5*cos(1.04*t)+3;
    for(const f of flakes){
      const phase=t*f.rate+f.phase;
      f.y+=dt*f.fall*(1+.075*sin(phase));
      f.x+=dt*(wind*(1+.66*f.layer)+f.drift+f.sway*cos(phase)+6*sin(phase*1.92));
      if(f.x>884)f.x-=936;if(f.x<-52)f.x+=936;
      if(f.y>1250){f.y-=1228;f.x=between(-45,878)}
      const r=f.size*(.93+.09*sin(phase+.6));
      if(f.y<65||f.x<12||f.x>830||f.y>1225)continue;
      const dx=f.x-733,dy=f.y-608;
      const light=1+.36*Math.max(0,1-(dx*dx+dy*dy)/16800);
      ctx.globalAlpha=Math.min(1,f.alpha*(.89+.11*cos(1.73*phase))*light);
      ctx.drawImage(sprites[f.layer],f.x-r,f.y-1.12*r,r*2,r*2.24);
    }
    ctx.restore();
  }
  // Restore the narrow band behind the illustrated plume during composition.
  // Each sample stays on the same horizontal line of the wooden sill.
  function cupBackdrop(){
    const base=surface.getContext('2d');
    const strip=document.createElement('canvas');strip.width=100;strip.height=212;
    const paint=strip.getContext('2d');
    paint.drawImage(surface,150,1143,100,212,0,0,100,212);
    const feather=(x1,y1,x2,y2,low,high)=>{
      const a=paint.createLinearGradient(x1,y1,x2,y2);
      a.addColorStop(0,'transparent');a.addColorStop(low,'black');
      a.addColorStop(high,'black');a.addColorStop(1,'transparent');
      paint.globalCompositeOperation='destination-in';paint.fillStyle=a;paint.fillRect(0,0,100,212);
    };
    feather(0,0,100,0,.21,.79);feather(0,0,0,212,.30,.94);
    base.drawImage(strip,248,1143);
  }
  // Steam is a translucent density field. Rising warm air carries changes
  // from the rim upward, where the wisps diverge, broaden and dissipate.
  const W=mist.width,H=mist.height;
  const density=vapor.createImageData(W,H),pixels=density.data;
  for(let k=0;k<pixels.length;k+=4){pixels[k]=255;pixels[k+1]=246;pixels[k+2]=230}
  const bell=Float32Array.from({length:1025},(_,i)=>exp(-.5*(i/256)**2));
  const gauss=x=>bell[Math.min(1024,Math.abs(x*256)|0)];
  function rising(t){
    for(let row=0;row<H;row++){
      const h=(H-1-row)/H;
      const age=h*(3.10+.87*h);
      const s=t-age, w=h*h,spread=.010+.078*h;
      const phase=s*2.34+1.3*sin(.81*s);
      const breeze=sin(1.2*s)*.062+sin(2.53*s+.8)*.043;
      const eddy=.050*sin(5.2*s+.7*sin(1.7*s)+2*h)+.023*cos(6.6*s+1.13*t);
      const axis=.49-.095*h+.018*sin(t*1.07)+breeze*(h*1.71)+.084*h*sin(phase+3*h)+eddy*smooth(h/.44);
      const swirl=(.035+.16*h)*sin(4.3*s+1.2*sin(s*1.13)+h*4);
      const a=axis+swirl*.8,b=axis-swirl*.64+.022*sin(6.5*s),c=axis+.078*h*sin(phase*1.67);
      const pulse=.83+.16*sin(3.56*s)+.18*cos(1.76*s+.5)+.095*sin(6.4*s);
      const fade=smooth(h/.072)*(1-smooth((h-.24)/.74))*pulse;
      const wa=1/(spread*(.47+.22*cos(phase*1.22))+.006);
      const wb=1/(spread*(.41+.17*sin(phase*.79))+.004);
      const wc=1/(spread*.99+.032);
      const glow=(.54+.46*smooth(h/.15))*fade;
      const halo=1/(.091+.10*w);
      for(let i=0;i<W;i++){
        const x=i/W;
        const v=gauss((x-a)*wa)*.221+gauss((x-b)*wb)*.174+gauss((x-c)*wc)*.078+gauss((x-axis)*halo)*.047;
        pixels[4*(row*W+i)+3]=255*glow*v;
      }
    }
    vapor.putImageData(density,0,0);
  }
  let evening,enabled=!reduced.matches&&!document.documentElement.classList.contains('reduce-arrival'),started=false,seen=false,tea=false;
  let job=0,last=0,t=3.5;
  function tick(now){
    job=0;
    if(!last||now-last>=32){
      const dt=last?Math.min(.075,(now-last)/1000):0;
      last=now;t+=dt;snowfall(dt,t);
      if(tea)rising(t);
    }
    job=requestAnimationFrame(tick);
  }
  function sync(){
    const active=enabled&&seen&&started&&!document.hidden;
    if(!active){cancelAnimationFrame(job);job=0;last=0}
    else if(!job)job=requestAnimationFrame(tick);
  }
  function setMotion(on){
    enabled=on;
    evening?.motion(on);
    button.title=on?'풍경과 눈, 김 멈추기':'풍경과 눈, 김 움직이기';
    button.setAttribute('aria-label',button.title);
    button.querySelector('path').setAttribute('d',on?'M8 6v12m8-12v12':'M7 4.5v15l12-7.5Z');
    sync();
  }
  setMotion(enabled);
  button.onclick=()=>{setMotion(!enabled);reveal()};
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',()=>setMotion(!reduced.matches));
  return {
    pane,
    resume(){setMotion(true)},
    start(){
      cupBackdrop();started=true;
      evening=eveningScene(surface,pane);
      evening.motion(enabled);
      snowfall(0,t);rising(t);sync();
    },
    pan(left){
      const visible=left<816;
      const near=left<416;
      if(near&&!tea&&started)rising(t);
      tea=near;
      if(seen!==visible){seen=visible;sync()}
    }
  };
}
