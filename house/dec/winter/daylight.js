'use strict';
// Local civil time, in minutes. These are lighting cues for a Korean winter,
// without a location request, a network clock or a saved time override.
//                     dawn, day, blue, night, room shadow, window sequence, sunlight
const winterLight=[
 [ 0,                   0,0,1,1,1,48,0],
 [ 5*60+50,             0,0,1,1,1,48,0],
 [ 6*60+40,           .46,0,1,.53,.78,32,0],
 [ 7*60+10,           .94,0,.68,.12,.46,15,.12],
 [ 7*60+55,             1,0,0,0,0,0,.96],
 [ 8*60+20,             1,.08,0,0,0,0,1],
 [10*60+30,             0,1,0,0,0,0,.46],
 [12*60+20,             0,1,0,0,0,0,.28],
 [14*60+30,             0,.88,0,0,0,0,.41],
 [15*60+50,             0,.54,0,0,0,0,.60],
 [16*60+50,             0,0,0,0,0,0,0],
 [17*60+15,             0,0,.12,0,.08,11,0],
 [17*60+50,             0,0,.92,.12,.61,28,0],
 [18*60+40,             0,0,1,1,1,48,0],
 [24*60,                0,0,1,1,1,48,0]
];
function winterAt(minutes){
 const t=((minutes%1440)+1440)%1440;
 const i=winterLight.findIndex(row=>row[0]>t);
 const start=winterLight[i-1],end=winterLight[i];
 const p=(t-start[0])/(end[0]-start[0]);
 return start.slice(1).map((v,j)=>v+(end[j+1]-v)*p*p*(3-2*p));
}
function localMinutes(now=new Date()){
 return now.getHours()*60+now.getMinutes()+now.getSeconds()/60;
}

// Calculate both daylight exposures in the source coordinates. The line work,
// fruit, thin wires, ridges, roofs and snow follow the original panorama.
function paintDaylight(rgb,dawn,day,ramp){
 const w=day.width,h=day.height;
 const am=dawn.getContext('2d'),pm=day.getContext('2d');
 const sunrise=am.createImageData(w,h),noon=pm.createImageData(w,h);
 const a=sunrise.data,n=noon.data;
 for(let y=80;y<h;y++){
   const altitude=ramp(80,775,y),skyline=1-ramp(706,793,y);
   const haze=ramp(395,760,y);
   for(let x=23;x<w;x++){
     const k=(y*w+x)*4,r=rgb[k],g=rgb[k+1],b=rgb[k+2],l=.28*r+.51*g+.21*b;
     const sky=skyline*ramp(90,145,l)*ramp(78,145,b);
     const ice=ramp(744,820,y)*ramp(139,205,l)*ramp(104,159,b);
     const chroma=r-b;
     const fruit=(1-ramp(535,640,y))*ramp(68,135,chroma)*(1-ramp(92,134,g));
     const clouds=ramp(-32,33,chroma+53-121*altitude)*(1-.72*haze);
     const ridge=ramp(668,768,y)*(1-ramp(813,912,y))*ramp(-14,22,b-r);
     const light=1-ramp(0,1,((x-286)/422)**2+((y-700)/319)**2);
     const grain=(g-145)*.39;
     // Cool reflected light brightens the snow and neutralises amber street lighting.
     const stone=ramp(700,790,y)*ramp(46,106,chroma)*(1-ramp(948,1000,y));
     const baseR=.72*r+.28*l-11+ice*25+ridge*16+fruit*27-stone*38;
     const baseG=.77*g+.25*l+7+ice*31+ridge*20-stone*14;
     const baseB=.61*b+.45*l+6+ice*32+ridge*21+stone*16;
     let sr=110+altitude*77+clouds*67+grain;
     let sg=174+altitude*39+clouds*33+grain;
     let sb=217+altitude*16+clouds*12+grain;
     // The unlit lantern retains its drawn edge against the daytime sky.
     if(y>580&&y<660&&x>690&&x<780){
       const glass=ramp(20,79,chroma)*ramp(162,230,g);
       sr-=glass*45;sg-=glass*50;sb-=glass*46;
     }
     n[k]=baseR+(sr-baseR)*sky+14;
     n[k+1]=baseG+(sg-baseG)*sky+11;
     n[k+2]=baseB+(sb-baseB)*sky+10;
     a[k]=baseR*.99+10+sky*(141+81*altitude+clouds*43+grain-baseR*.99)+light*39;
     a[k+1]=baseG*.96+4+sky*(173+25*altitude+clouds*34+grain-baseG*.96)+light*33;
     a[k+2]=baseB*.95+3+sky*(205-54*haze+clouds*23+grain-baseB*.95)+light*14;
     a[k+3]=n[k+3]=255;
   }
 }
 am.putImageData(sunrise,0,0);pm.putImageData(noon,0,0);
}
