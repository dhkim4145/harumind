'use strict';
// All times in seconds. Each route has the same door cue and the same 41 s room tail.
function houseSound(video, refresh) {
  let context, base, layer, master, voice, node, nodeLevel, anchor, active=false, inRoom=false;
  let phase, mode, muted=false, buffer, playing=false, request=0, timer;
  let ui, failed=false, tailDb=0;
  const roomLevel={morning:-1.5,day:-1,dusk:-2,night:-4};
  const gain=db=>10**(db/20);
  function fade(bus,value,seconds=.04){
    if(!bus)return;
    const a=bus.gain, now=context.currentTime;
    if(a.cancelAndHoldAtTime)a.cancelAndHoldAtTime(now);
    else {const level=a.value;a.cancelScheduledValues(now);a.setValueAtTime(level,now)}
    a.linearRampToValueAtTime(value,now+seconds);
  }
  function update(duration=.09){
    const useLayer=!!node&&(inRoom||phase!=='dusk');
    fade(base,!useLayer&&!inRoom?1:0,duration);
    fade(layer,useLayer?(inRoom?gain(roomLevel[phase]-tailDb):1):0,duration);
    fade(master,muted||!active||document.hidden?0:1,.025);
    if(!base)video.muted=muted;
    if(ui){
      ui.textContent=muted?'환경음 켜기':'환경음 끄기';
      ui.setAttribute('aria-pressed',String(!muted));
      ui.disabled=failed;
      if(failed)ui.textContent='환경음을 불러오지 못했어요';
    }
    refresh(muted);
  }
  function unlock(){
    if(context?.state==='suspended'||context?.state==='interrupted')context.resume().catch(()=>{});
  }
  function init(){
    if(base)return;
    const C=window.AudioContext||window.webkitAudioContext;
    context=new C();
    master=context.createGain();master.gain.value=muted?0:1; master.connect(context.destination);
    voice=context.createGain();voice.connect(master);
    layer=context.createGain();layer.gain.value=0;layer.connect(voice);
    base=context.createGain();
    try{context.createMediaElementSource(video).connect(base);base.connect(master);video.muted=false}
    catch(e){base=null;throw e}
    unlock();
  }
  function stop(seconds=.025){
    if(!node)return;
    const old=node, trim=nodeLevel;
    fade(trim,0,seconds);
    old.onended=()=>{old.disconnect();trim.disconnect()};
    old.stop(context.currentTime+seconds+.005);
    node=null;
  }
  function start(at,fadeTime){
    if(!buffer||!active||(!inRoom&&(!playing||phase==='dusk')))return;
    stop();
    node=context.createBufferSource();
    node.buffer=buffer;
    node.loop=true;
    node.loopStart=buffer.duration>50?19:0;
    node.loopEnd=Math.min(buffer.duration,node.loopStart+41);
    nodeLevel=context.createGain();
    nodeLevel.gain.value=0;
    node.connect(nodeLevel);nodeLevel.connect(layer);
    fade(nodeLevel,1,inRoom?fadeTime:.025);
    anchor=context.currentTime-at;
    node.start(0,at);
    update(fadeTime);
  }
  async function load(){
    const id=++request, which=phase;
    failed=false;
    try{
      init();unlock();update();
      const file=which==='dusk'?'layers/living':which;
      const response=await fetch('house/dec/sounds/'+file+'.mp3');
      if(!response.ok)throw Error('HTTP '+response.status);
      const data=await context.decodeAudioData(await response.arrayBuffer());
      if(id!==request||!active)return;
      if(data.duration<(which==='dusk'?40.9:59.9))throw Error('Incomplete audio');
      buffer=data;tailDb=which==='dusk'?0:roomLevel[which];
      if(inRoom)start(which==='dusk'?0:19,.85);
      else if(playing)start(video.currentTime,.12);
    }catch(e){
      if(id===request){failed=true;update();console.warn('환경음 대신 영상 원음을 사용합니다.',e.message)}
    }
  }
  function toggle(){unlock();muted=!muted;update()}
  video.addEventListener('playing',()=>{
    if(!active||inRoom||video.paused)return;
    playing=true;start(video.currentTime,.045);
  });
  const halt=()=>{
    if(!active||inRoom||video.ended)return;
    playing=false;stop();
  };
  for(const event of ['pause','waiting','seeking'])video.addEventListener(event,halt);
  video.addEventListener('timeupdate',()=>{
    if(node&&playing&&!inRoom&&!video.paused&&!video.seeking&&Math.abs(context.currentTime-anchor-video.currentTime)>.14)start(video.currentTime,.03);
  });
  function setTime(value){
    mode=value;
    const next=houseClock.resolve(mode);
    if(phase!==next){phase=next;update(1.6)}
  }
  document.addEventListener('visibilitychange',()=>{
    if(!active)return;
    if(!document.hidden)unlock();
    if(inRoom&&mode==='auto')setTime(mode);
    update();
  });
  return {
    begin(value,period){
      active=true;mode=value;phase=period;playing=inRoom=false;buffer=null;
      if(voice)fade(voice,1,0);
      load();
    },
    arrive(full){
      if(inRoom)return;
      inRoom=true;playing=false;
      if(!node||!full){stop(.24);if(buffer)start(buffer.duration>50?19:0,full?1.25:.65);else update()}
      else update(.3);
    },
    attach(doc){
      ui=doc.createElement('button');ui.className='roomAudio';ui.type='button';
      ui.onclick=toggle;
      doc.getElementById('timePanel').append(ui);
      const radio=doc.getElementById('broadcast');
      const duck=()=>fade(voice,gain(-16),.38);
      const restore=()=>fade(voice,1,1.8);
      for(const event of ['play','playing'])radio.addEventListener(event,duck);
      for(const event of ['pause','ended','error','emptied'])radio.addEventListener(event,restore);
      doc.getElementById('replay').addEventListener('click',()=>setTime('dusk'));
      setTime(mode);update();
      timer=setInterval(()=>{if(mode==='auto')setTime(mode)},5000);
    },
    close(){
      active=playing=inRoom=false;++request;clearInterval(timer);stop();buffer=null;ui=null;update();
    },
    toggle,unlock,setTime
  };
}
