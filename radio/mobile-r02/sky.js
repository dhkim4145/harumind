function center(points){return [0,1].map(i=>points.reduce((t,p)=>t+p[i],0)/points.length)}
function dot(p,x,y,r,col){p.fillStyle=col;p.beginPath();p.arc(x,y,r,0,2*Math.PI);p.fill()}
function glow(p,x,y,r,c){let g=p.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(1,'rgba(255,165,70,0)');p.fillStyle=g;p.fillRect(x-r,y-r,2*r,2*r)}
function sky(c,k,hour){
 const g=c.getContext('2d'),night=hour==='night',dusk=hour==='dusk';
 const colors={
  morning:['#83add2','#f8c994','#ffe8c4','#a5827c','#766971','#fff6d7'],
  day:['#5c9ecb','#a6d6ea','#ffefd4','#7c97a5','#46617a','#fff7df'],
  dusk:['#655494','#da7865','#ffc687','#775373','#463c60','#fff1b4'],
  night:['#091633','#153665','#5d6b8d','#28344e','#111e36','#e7eeff']
 }[hour];
 const [x,y,b,h]={A:[.797,.249,.49,.323],B:[.766,.105,.435,.199],C:[.47,.102,.434,.184]}[k];
 const W=c.width,H=c.height;g.save();g.scale(W/576,H/1248);
 const top=y*1248,base=b*1248,hei=base-top,grad=g.createLinearGradient(0,top,0,base);
 grad.addColorStop(0,colors[0]);grad.addColorStop(.61,colors[1]);grad.addColorStop(1,colors[2]);g.fillStyle=grad;g.fillRect(0,0,576,1248);
 const sx=(x+(night?(k==='A'?.008:.032):hour==='morning'?(k==='A'?-.018:-.035):0))*576,sy=h*1248;
 glow(g,sx,sy,112,night?'#c5dbfd41':'#ffedab80');if(hour!=='day')dot(g,sx,sy,hei*(night?.058:.076),colors[5]);
 let seed=29;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 if(night)for(let i=0;i<95;i++)dot(g,rand()*576,top+rand()*hei*.68,.45+rand()*.85,'#eaf6ffac');
 else for(let i=0;i<17;i++){g.beginPath();g.ellipse(rand()*576,top+rand()*hei*.55,18+rand()*48,1+rand()*2,-.046,0,7);g.fillStyle='#ffefcf39';g.fill()}
 g.globalAlpha=.55;g.fillStyle=colors[3];g.beginPath();g.moveTo(0,base+120);
 for(let i=0;i<580;i+=2)g.lineTo(i,top+hei*.62+Math.cos(.026*i)*13+Math.sin(i*.044)*5);
 g.lineTo(580,base+120);g.fill();g.globalAlpha=1;
 for(let j=0;j<2;j++){
   for(let i=-1;i<13;i++){
    const x=i*51+j*21,yp=top+hei*(.635+j*.096)+rand()*39;
    g.fillStyle=colors[3+j];g.fillRect(x,yp,50,256);g.fillRect(x-2,yp-3,54,4);if(rand()>.37)g.fillRect(x+22,yp-11,17,9);
    if(rand()>.75){g.strokeStyle=colors[3+j];g.lineWidth=1.3;g.beginPath();g.moveTo(x+13,yp);g.lineTo(x+13,yp-34);g.moveTo(x+4,yp-26);g.lineTo(x+21,yp-30);g.stroke()}
    for(let a=0;a<3;a++)for(let r=0;r<3;r++){
     const u=x+6+a*15,v=yp+9+r*19,isLit=(night||dusk)&&rand()>.69;
     g.fillStyle=isLit?'#ffdb91':night?'#253450':'#eee6d541';g.fillRect(u,v,7,9);
     if(isLit)glow(g,u+3,v+4,16,'#ffb36542')
    }
   }
 }
 g.restore()
}
