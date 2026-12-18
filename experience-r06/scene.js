import * as T from './vendor/three.module.js';
import {SoftwareRenderer} from './software-renderer.js';
const host=document.getElementById('scene-wrap'),canvas=document.getElementById('room-canvas');
let renderer;try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'});host.dataset.renderer='webgl';}catch{try{renderer=new SoftwareRenderer({canvas});host.dataset.renderer='canvas';}catch{host.dataset.ready='false';}}
if(renderer){
renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=renderer.isSoftwareRenderer?.96:1.25;
const camera=new T.PerspectiveCamera(40,1,.1,45),cache=new Map();let building;
const M=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.88,...extra});
const B=(color,extra={})=>new T.MeshBasicMaterial({color,...extra});
function group(parent=building){const g=new T.Group();parent.add(g);return g;}
function mesh(geo,mat,pos=[0,0,0],parent=building){const o=new T.Mesh(geo,mat);o.position.set(...pos);o.castShadow=o.receiveShadow=true;parent.add(o);return o;}
function box(w,h,d,mat,pos,parent){return mesh(new T.BoxGeometry(w,h,d,Math.max(1,Math.ceil(w/.5)),Math.max(1,Math.ceil(h/.5)),Math.max(1,Math.ceil(d/.5))),mat,pos,parent);}
function cyl(rt,rb,h,mat,pos,parent){return mesh(new T.CylinderGeometry(rt,rb,h,24),mat,pos,parent);}
function ellipsoid(x,y,z,mat,pos,parent){const o=mesh(new T.SphereGeometry(1,20,12),mat,pos,parent);o.scale.set(x,y,z);return o;}
function rounded(w,h,d,r,mat,pos,parent){const sh=new T.Shape(),x=-w/2,y=-h/2;sh.moveTo(x+r,y);sh.lineTo(x+w-r,y);sh.quadraticCurveTo(x+w,y,x+w,y+r);sh.lineTo(x+w,y+h-r);sh.quadraticCurveTo(x+w,y+h,x+w-r,y+h);sh.lineTo(x+r,y+h);sh.quadraticCurveTo(x,y+h,x,y+h-r);sh.lineTo(x,y+r);sh.quadraticCurveTo(x,y,x+r,y);const g=new T.ExtrudeGeometry(sh,{depth:Math.max(.01,d-.06),bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:2,steps:1,curveSegments:8});g.translate(0,0,-d/2);return mesh(g,mat,pos,parent);}
function pool(color,pos,sx,sz,alpha=.016,parent=building){const g=group(parent);g.position.set(...pos);for(let i=0;i<10;i++){const o=mesh(new T.CircleGeometry(1,36),B(color,{transparent:true,opacity:alpha,side:T.DoubleSide,depthWrite:false}),[0,i*.0003,0],g);o.rotation.x=-Math.PI/2;o.scale.set(sx*(1-i*.065),sz*(1-i*.065),1);o.castShadow=o.receiveShadow=false;}return g;}
function point(color,intensity,pos){const l=new T.PointLight(color,intensity,14,2);l.position.set(...pos);l.castShadow=true;l.shadow.mapSize.set(768,768);l.shadow.bias=-.002;l.shadow.normalBias=.04;building.add(l);return l;}
function base(w=7,d=7,wallColor='#666e66',floorColor='#6b5746',height=4){const wall=M(wallColor),floor=M(floorColor);box(w,.12,d,floor,[0,-.09,0]);box(w,height,.14,wall,[0,height/2,-d/2]);box(.14,height,d,wall,[-w/2,height/2,0]);box(w,.12,.06,M('#3a3c33'),[0,.04,-d/2+.1]);return {wall,floor};}
function floorLines(w,d){const m=M('#393b32');for(let i=0;i<16;i++)box(.008,.004,d,m,[-w/2+i*w/16,.001,0]);}
function sky(w,h,pos,color='#263c47'){return box(w,h,.035,M(color,{emissive:color,emissiveIntensity:.48}),pos);}
function cup(pos,scale=1,parent=building){const g=group(parent);g.position.set(...pos);g.scale.setScalar(scale);const ceramic=M('#c8bda3',{roughness:.4});cyl(.28,.29,.035,ceramic,[0,.02,0],g);cyl(.17,.14,.25,ceramic,[0,.16,0],g);cyl(.142,.142,.007,M('#3c3023'),[0,.29,0],g);mesh(new T.TorusGeometry(.1,.025,10,20),ceramic,[.21,.17,0],g);return g;}
function curtains(x,y,z,width=1,height=3){const g=group();g.position.set(x,y,z);const geo=new T.PlaneGeometry(width,height,24,20),p=geo.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,.065*Math.sin(p.getX(i)*32));geo.computeVertexNormals();const o=mesh(geo,M('#b7b59f',{side:T.DoubleSide}),[0,0,0],g);const rest=Float32Array.from(p.array);return t=>{for(let i=0;i<p.count;i++){const yy=rest[i*3+1],lower=((height/2-yy)/height)**2;p.setXYZ(i,rest[i*3]+.14*lower*t,yy,rest[i*3+2]+.09*lower*t);}p.needsUpdate=true;geo.computeVertexNormals();};}
function steam(parent,pos){const ribbons=[];for(let j=0;j<4;j++){const g=new T.PlaneGeometry(.035,.5,2,18),o=mesh(g,B('#d8d6c5',{transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false}),pos,parent);o.castShadow=false;const rest=Float32Array.from(g.attributes.position.array);ribbons.push({o,rest,j});}return (t,settle)=>{for(const {o,rest,j} of ribbons){const phase=(t/11+j*.24)%1;o.position.y=pos[1]+phase*.35;o.material.opacity=.12*Math.sin(Math.PI*phase)**2*settle;const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++)p.setX(i,rest[i*3]+.04*Math.sin(rest[i*3+1]*9+t*.4+j));p.needsUpdate=true;}};}
function plant(pos,size=1){const g=group();g.position.set(...pos);g.scale.setScalar(size);cyl(.25,.17,.4,M('#80785a'),[0,.2,0],g);cyl(.22,.22,.01,M('#303327'),[0,.405,0],g);const leaves=[];for(let i=0;i<9;i++){const a=i*2.4,h=.5+(i%4)*.13;const stem=cyl(.009,.014,h,M('#4a6346'),[Math.sin(a)*.09,.4+h/2,Math.cos(a)*.09],g);stem.rotation.z=Math.sin(a)*.17;const leaf=ellipsoid(.085,.25,.025,M(i%2?'#688554':'#879a69'),[Math.sin(a)*.23,.4+h,Math.cos(a)*.23],g);leaf.rotation.z=Math.sin(a)*.9;leaf.userData.rest=leaf.rotation.z;leaves.push(leaf);}return {g,leaves};}
function build(key){const scene=new T.Scene();building=scene;scene.fog=new T.FogExp2('#101c20',.019);scene.add(new T.HemisphereLight('#c4d2cd','#514634',1.05));const daylight=new T.DirectionalLight('#a9c4ca',1.2);daylight.position.set(2,5,1);scene.add(daylight);let view,look,fov=42,update=()=>{};
if(key==='tired'){
 base(7,6,'#626f68','#695646',3.9);floorLines(7,6);const wood=M('#5b4939'),fabric=M('#9b9f89');
 sky(2.2,2.55,[1.35,2.2,-2.9]);for(const x of [.18,2.52])box(.11,2.8,.14,wood,[x,2.2,-2.81]);for(const y of [.85,3.55])box(2.45,.1,.14,wood,[1.35,y,-2.81]);box(.07,2.6,.1,wood,[1.35,2.2,-2.72]);box(2.5,.1,.35,wood,[1.35,.85,-2.68]);
 const sway1=curtains(.2,2.2,-2.52,.7,2.95),sway2=curtains(2.52,2.2,-2.52,.7,2.95);
 const chair=group();chair.position.set(.35,0,.2);chair.rotation.y=-.22;for(const x of [-.65,.65])for(const z of [-.46,.5])box(.1,.53,.1,wood,[x,.26,z],chair);rounded(1.4,.25,1.25,.1,fabric,[0,.68,0],chair);const back=rounded(1.4,1.25,.3,.18,fabric,[0,1.25,-.47],chair);back.rotation.x=-.15;for(const x of [-.8,.8]){box(.08,.7,.08,wood,[x,.8,.43],chair);rounded(.16,.15,1.4,.05,wood,[x,1.15,0],chair);}rounded(.65,.6,.25,.12,M('#a68b66'),[.2,1.05,-.2],chair);
 const rug=rounded(3.4,2.65,.08,.4,M('#64715e'),[.3,.035,.3]);rug.rotation.x=-Math.PI/2;
 cyl(.29,.32,.06,wood,[-1.35,.03,-.6]);cyl(.025,.025,2.25,M('#8a754e'),[-1.35,1.15,-.6]);const shade=cyl(.24,.47,.62,M('#d1bc92',{emissive:'#d2a971',emissiveIntensity:.3,side:T.DoubleSide}),[-1.35,2.25,-.6]);shade.castShadow=false;
 const lamp=point('#ffd099',15,[-1.35,1.98,-.6]);const p=pool('#e2bb7c',[-1.1,.02,-.7],1.45,1.2,.012);view=[5.4,2.65,7.9];look=[0,1.35,-.3];fov=40;
 update=(t,c,s)=>{sway1(Math.max(0,Math.sin(t/4))**2*s);sway2(-1*Math.max(0,Math.sin(t/4+1.4))**2*s);lamp.intensity=2+c*20;shade.material.emissiveIntensity=.12+c*.7;p.visible=c>.1;};
}else if(key==='anxious'){
 base(6.7,6,'#5c7478','#69716b',4.3);const stone=M('#80918e'),trim=M('#394e50');
 // A deep architectural recess: heavy reveals and a cushioned window seat.
 box(.55,3.8,1.45,stone,[-1.9,2,-1.8]);box(.55,3.8,1.45,stone,[1.9,2,-1.8]);box(4.3,.4,1.45,stone,[0,3.95,-1.8]);box(4.3,.58,1.45,stone,[0,.36,-1.8]);
 const glass=sky(3.28,2.75,[0,2.32,-2.81],'#234351');for(const x of [-1.68,1.68])box(.085,2.9,.09,trim,[x,2.32,-2.74]);for(const y of [.9,3.75])box(3.45,.09,.09,trim,[0,y,-2.74]);box(.06,2.85,.08,trim,[0,2.32,-2.68]);
 rounded(3.3,.17,.95,.08,M('#a7b0a1'),[0,.73,-1.65]);rounded(.62,.52,.23,.1,M('#7c9691'),[-1.05,1.04,-2.1]);
 const raindrops=[];for(let i=0;i<42;i++){const o=ellipsoid(.013,.065+(i%3)*.014,.008,B('#a3c1c9',{transparent:true,opacity:.26}),[-1.5+Math.abs(Math.sin(i*12.9898)*43758.5453%1)*3,1.05+(i*.371%2.5),-2.62]);o.castShadow=false;raindrops.push({o,seed:Math.abs(Math.sin(i*78.233)*23364.348%1)});}
 box(.045,2.5,.03,B('#e0d1aa'),[-2.23,2,-1.02]);point('#f0dfb6',12,[-2.05,2,-.65]);view=[3.55,2.65,6.9];look=[0,1.9,-1.45];fov=43;
 update=(t,c,s)=>{raindrops.forEach(({o,seed})=>{const q=(t*.025+seed)%1;o.position.y=3.59-q*2.5;o.material.opacity=.22*(1-c*.65)*Math.sin(Math.PI*q);});glass.material.emissiveIntensity=.46-c*.2;};
}else if(key==='empty'){
 base(9,8,'#89918a','#8b8d7d',5.4);const seams=M('#68766e');for(let i=-3;i<=3;i++){box(.009,.004,8,seams,[i*1.25,.001,0]);box(9,.004,.009,seams,[0,.001,i*1.3]);}
 const trim=M('#5c6d66');sky(4.8,.9,[.4,4.25,-3.89],'#b0c1b5');box(5,.1,.32,trim,[.4,3.76,-3.76]);for(const x of [-2.05,2.85])box(.1,1.04,.25,trim,[x,4.25,-3.8]);
 const light=pool('#f0e9c7',[.7,.012,-.2],3,1.35,.024);light.rotation.y=-.4;const beam=box(2.25,.004,2.7,B('#d9ddbf',{transparent:true,opacity:.09,depthWrite:false}),[.8,.018,-.6]);beam.rotation.y=-.4;
 daylight.intensity=1.6;view=[5.7,3.5,9.3];look=[0,2.15,-1.25];fov=44;update=(t,c)=>{light.position.x=-.7+c*2+Math.sin(t/28)*.35;beam.position.x=light.position.x;};
}else if(key==='lonely'){
 base(6,5,'#87745e','#69513c',3.8);const wood=M('#86694c');for(let y=.5;y<2.6;y+=.37)box(6,.012,.02,M('#6c6553'),[0,y,-2.39]);for(let x=-2.5;x<3;x+=.55)box(.009,2,.02,M('#6c6553'),[x,1.5,-2.38]);
 const table=group();table.rotation.y=-.12;rounded(2.65,.14,1.85,.08,wood,[0,.96,0],table);for(const x of [-1.1,1.1])for(const z of [-.7,.7])box(.11,.9,.11,wood,[x,.45,z],table);
 box(.75,.012,1.22,M('#b2aa8d'),[.48,1.068,.1],table);const teacup=cup([.45,1.08,.27],1.2,table);const vapour=steam(teacup,[0,.6,0]);
 const kettle=group(table);kettle.position.set(-.7,1.07,-.42);ellipsoid(.25,.23,.23,M('#6e7c70',{metalness:.45,roughness:.5}),[0,.22,0],kettle);cyl(.14,.16,.06,M('#505e55'),[0,.46,0],kettle);const spout=cyl(.055,.08,.3,M('#6e7c70'),[.25,.28,0],kettle);spout.rotation.z=-.75;pool('#493d2b',[-.7,1.065,-.42],.3,.25,.025,table);const kh=mesh(new T.TorusGeometry(.2,.03,10,24,Math.PI),M('#3e463a'),[0,.43,0],kettle);
 cyl(.012,.012,1,M('#41483c'),[.2,3.25,0]);const pendant=cyl(.17,.55,.42,M('#bca887',{side:T.DoubleSide,emissive:'#c0a16b',emissiveIntensity:.3}),[.2,2.56,0]);pendant.castShadow=false;point('#ffd7a3',17,[.2,2.26,.1]);const warmth=pool('#e9c58c',[.3,1.052,.1],.75,.65,.018,table);
 view=[3.9,3.1,6];look=[0,1.4,-.1];fov=40;update=(t,c,s)=>{vapour(t,s);warmth.scale.setScalar(.75+c*.6);};
}else if(key==='complex'){
 base(6.8,6,'#3d4b4e','#3d413c',3.4);const wood=M('#6e6050');rounded(3.8,.15,2.1,.05,wood,[0,1.05,-.1]);for(const x of [-1.65,1.65])for(const z of [-.85,.65])box(.09,1,.09,M('#34413f'),[x,.5,z]);
 for(let i=0;i<5;i++){const paper=box(.65,.012,.83,M(['#c0bca7','#a8b5aa','#d0c8ad'][i%3]),[-.95+i*.4,1.15+i*.013,-.15+Math.sin(i*2)*.28]);paper.rotation.y=-.3+i*.14;for(let j=0;j<3;j++)box(.36,.002,.008,M('#969d90'),[-.95+i*.4,1.158+i*.013,-.34+j*.1+Math.sin(i*2)*.28]);}
 for(let i=0;i<3;i++)box(.57,.075,.8,M(['#344e4b','#8a795d','#607275'][i]),[1.15,1.2+i*.08,-.5]);const pen=cyl(.016,.016,.55,M('#394644'),[.58,1.225,.6]);pen.rotation.z=Math.PI/2;pen.rotation.y=.4;
 const metal=M('#343c37');cyl(.23,.25,.045,metal,[-1.25,1.17,-.65]);const arm=box(.045,.8,.045,metal,[-1.33,1.6,-.65]);arm.rotation.z=-.25;const shade=cyl(.18,.34,.24,M('#aba78c',{side:T.DoubleSide,emissive:'#bba978',emissiveIntensity:.3}),[-1.05,2.06,-.65]);shade.castShadow=false;point('#f4d9a1',15,[-1.05,1.86,-.65]);
 const shadow=pool('#132a2d',[.2,1.24,.1],.8,.28,.028);const ambient=point('#acc7c2',5,[2,2.5,1]);view=[3.9,5.5,6.4];look=[0,.85,-.4];fov=42;update=(t,c)=>{shadow.position.x=Math.sin(t/27)*.6;ambient.intensity=1+(1-c)*5;daylight.intensity=.35+(1-c)*.65;};
}else{
 // Open wall and balcony: the doorway is actual negative space, not a window painted onto a wall.
 const wall=M('#7d8872'),floor=M('#887f66'),wood=M('#586c54');box(7,.13,7,floor,[0,-.1,0]);floorLines(7,7);box(2.1,4,.16,wall,[-2.45,2,-2.6]);box(1,4,.16,wall,[3,2,-2.6]);box(7,.4,.16,wall,[0,3.8,-2.6]);box(.12,4,7,wall,[-3.5,2,0]);
 sky(6,4,[.5,2,-5.3],'#647d79');box(5,.1,2.6,M('#8a8b76'),[.5,-.05,-3.8]);for(let i=0;i<11;i++)box(.035,1,.035,wood,[-1.6+i*.43,.53,-4.8]);box(4.4,.06,.07,wood,[.55,1.08,-4.8]);
 for(const x of [-1.35,2.5])box(.13,3.5,.2,wood,[x,1.75,-2.55]);box(4,.12,.24,wood,[.58,3.49,-2.55]);box(4,.08,.3,wood,[.58,.03,-2.55]);
 const door=group();door.position.set(-1.3,0,-2.5);door.rotation.y=-.7;for(const x of [0,1.65])box(.09,3.4,.1,wood,[x,1.7,0],door);for(const y of [.1,3.35])box(1.74,.09,.1,wood,[.83,y,0],door);box(.05,3.3,.08,wood,[.82,1.72,0],door);box(.1,.18,.08,M('#a79a6b'),[1.54,1.45,.08],door);
 const plants=[plant([1.9,0,-1.6],1.4),plant([2.6,0,-.65],.95),plant([-1.8,0,-1],.7)];const rug=rounded(2.25,1.4,.055,.06,M('#939b7b'),[.3,.025,-.5]);rug.rotation.x=-Math.PI/2;const sh=pool('#314d3e',[1.15,.065,-.4],.9,.43,.022);daylight.intensity=1.55;point('#e7cf98',8,[-1,2.5,1]);view=[4.4,2.8,7.8];look=[.3,1.55,-1.5];fov=42;
 update=(t,c,s)=>{const sway=.12*Math.max(0,Math.sin(t/6))**2*s;plants.forEach(({leaves},j)=>leaves.forEach((leaf,i)=>leaf.rotation.z=leaf.userData.rest+sway*Math.sin(i*1.6+j)));sh.rotation.y=sway;sh.position.x=1.15+sway*2;daylight.color.set('#bdcec8').lerp(new T.Color('#e2c79c'),c*.55);};
}
return {scene,view,look,fov,update};}
let key=document.body.dataset.emotion||'tired',room,active=document.body.dataset.screen==='stay',closed=document.body.dataset.phase==='closed',reduced=document.body.dataset.reduced==='true',hidden=document.hidden,target=closed&&key==='tired'?.06:Number(document.getElementById('light').value)/100,current=target,settle=1,time=0,frame=null,last=0,paused=false,interval=250,frames=0,lastShadow=0;
function select(k){key=k;if(!cache.has(k))cache.set(k,build(k));room=cache.get(k);time=0;settle=1;current=target;setCamera();renderer.shadowMap.needsUpdate=true;host.dataset.space=k;}
function setCamera(){if(!room)return;camera.position.set(...room.view);camera.lookAt(...room.look);camera.fov=room.fov+(innerWidth<701?5:0);camera.updateProjectionMatrix();host.dataset.camera=room.view.join(',');}
function request(){if(frame===null&&!hidden&&!paused)frame=requestAnimationFrame(render);}
function resize(){const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;setCamera();request();}
function render(now){frame=null;if(hidden||paused)return;const every=renderer.isSoftwareRenderer?interval:40;if(now-last<every){request();return;}const dt=last?Math.min((now-last)/1000,.75):0;last=now;const moving=active&&!closed&&!reduced;if(moving)time+=dt;current=reduced?target:current+(target-current)*(1-Math.exp(-dt*3));if(closed)settle=reduced?0:settle*Math.exp(-dt*2);room.update(time,current,settle);if(now-lastShadow>250){renderer.shadowMap.needsUpdate=true;lastShadow=now;}const start=performance.now();renderer.render(room.scene,camera);if(renderer.isSoftwareRenderer)interval=Math.max(250,Math.min(700,(performance.now()-start)*3));host.dataset.ready='true';host.dataset.sceneTime=time.toFixed(3);host.dataset.control=current.toFixed(3);host.dataset.settle=settle.toFixed(3);host.dataset.motion=moving?'running':'paused';host.dataset.frame=String(++frames);if(moving||Math.abs(target-current)>.001||closed&&settle>.001)request();}
window.addEventListener('harumind:scene',e=>{const d=e.detail,k=window.HARUMIND_ROOMS[d.emotion].key;target=d.light;const entering=d.active&&!active;active=d.active;closed=d.resting;reduced=d.reduced;if(k!==key||entering)select(k);last=0;request();});
document.addEventListener('visibilitychange',()=>{hidden=document.hidden;if(hidden){cancelAnimationFrame(frame);frame=null;host.dataset.motion='paused';}else{last=0;request();}});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();paused=true;cancelAnimationFrame(frame);frame=null;host.dataset.ready='false';});canvas.addEventListener('webglcontextrestored',()=>{paused=false;last=0;request();});
select(key);new ResizeObserver(resize).observe(host);resize();
}
