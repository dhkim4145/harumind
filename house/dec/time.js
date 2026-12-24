'use strict';
const houseClock = (() => {
  const periods=['morning','day','dusk','night'];
  const valid=value=>value==='auto'||periods.includes(value);
  function resolve(mode,date=new Date()){
    if(periods.includes(mode))return mode;
    const h=date.getHours();
    return h<6||h>=20?'night':h<11?'morning':h<17?'day':'dusk';
  }
  const cover=phase=>'house/dec/'+(phase==='dusk'?'poster.jpg':'road-'+phase+'.jpg');
  const roomMode=m=>m==='dusk'?'evening':m==='auto'?'live':m;
  const homeMode=m=>m==='evening'?'dusk':m==='live'?'auto':m;
  function read(){
    const time=new URLSearchParams(location.search).get('time');
    if(valid(time))return time;
    try{const cached=sessionStorage.getItem('hm-clock');if(valid(cached))return cached}catch{}
    return 'auto';
  }
  return {resolve,cover,valid,periods,roomMode,homeMode,read};
})();
