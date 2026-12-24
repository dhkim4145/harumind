'use strict';
function connectRadio(){
 const dial=$('receiver'), modal=$('tuner'), screen=$('screen'), options=$('episodes'), outside=$('external'), note=$('feedback');

 let dismissed=false,shows=[],picked='',active='',rev=0,player,api,timer,feedTimer,fetching=false;
 let playing=false;
 const liveURL='/radio/playlist.txt';
 function volume(){
   if(parent!==window)parent.postMessage({kind:'roomBroadcast',playing},location.origin)
 }
 function info(message, retry){
   note.textContent=message;note.hidden=!message;
   if(retry){const b=document.createElement('button');b.textContent='다시 시도';b.onclick=retry;note.append(b)}
 }
 function light(on){
   playing=on;volume();
   dial.dataset.state=on?'playing':modal.open?'loading':'off';
   modal.classList.toggle('air',on);
 }
 function stopVideo(){
   rev++;clearTimeout(timer);const old=player;player=null;active='';
   try{old?.destroy()}catch{}
   screen.replaceChildren();outside.hidden=true;light(false)
 }
 function youtube(){
   if(window.YT?.Player)return Promise.resolve(window.YT);
   if(!api)api=new Promise((yes,no)=>{
     const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';
     window.onYouTubeIframeAPIReady=()=>yes(window.YT);
     s.onerror=()=>{s.remove();api=null;no(new Error('API'))};document.head.append(s);
   });
   return api;
 }
 function select(show,force=false){
   if(!modal.open||!show||show.start>Date.now()||(!force&&show.id===active))return;
   stopVideo();info('');
   const key=rev;
   picked=active=show.id;
   for(const b of options.children)b.setAttribute('aria-pressed',String(b.value===picked));
   const frame=document.createElement('iframe');
   frame.title=show.label+' · '+show.name;
   frame.allowFullscreen=true;frame.allow='autoplay; fullscreen; encrypted-media; picture-in-picture';
   frame.referrerPolicy='strict-origin-when-cross-origin';
   const url=new URL('https://www.youtube-nocookie.com/embed/'+picked);
   url.search=new URLSearchParams({enablejsapi:1,origin:location.origin,hl:'ko',playsinline:1,autoplay:0,rel:0});
   frame.src=url;screen.replaceChildren(frame);
   outside.href='https://www.youtube.com/watch?v='+picked;outside.hidden=false;
   outside.setAttribute('aria-label',show.name+' · YouTube에서 열기');
   const current=()=>modal.open&&key===rev;
   function fail(){
     if(!current())return;
     clearTimeout(timer);light(false);
     info('영상이 열리지 않으면 YouTube에서 볼 수 있어요.',()=>select(show,true))
   }
   timer=setTimeout(()=>{if(current()&&!playing)info('연결이 느리면 위의 YouTube 아이콘을 눌러 주세요.',()=>select(show,true))},13000);
   frame.onerror=fail;
   youtube().then(YT=>{
    if(!current())return;
    player=new YT.Player(frame,{host:'https://www.youtube-nocookie.com',events:{
      onReady(){if(current()){clearTimeout(timer);info('')}},
      onStateChange(e){
        if(!current())return;
        if(e.data===1){clearTimeout(timer);info('');light(true)}
        else if([0,2,5,-1].includes(e.data))light(false)
      },onError:fail
    }})
   }).catch(()=>{if(current())clearTimeout(timer)});
 }
 function render(){
   if(!modal.open)return;
   clearTimeout(feedTimer);
   const now=Date.now(),available=shows.filter(x=>x.start<=now);
   const next=Math.min(...shows.filter(x=>x.start>now).map(x=>x.start));
   if(Number.isFinite(next))feedTimer=setTimeout(render,Math.min(2147483600,next-now+100));
   const selected=available.find(x=>x.id===picked)||available[0];
   options.replaceChildren();
   if(!selected){stopVideo();info('아직 공개된 방송이 없어요.',refresh);return}
   for(const show of available){
     const b=document.createElement('button');b.type='button';b.value=show.id;
     const label=document.createElement('span'),name=document.createElement('strong');
     label.textContent=show.label;name.textContent=show.name;
     b.innerHTML='<i aria-hidden="true"><b></b><b></b><b></b><b></b><svg viewBox="0 0 24 24"><path d="M7 5l11 7-11 7z"/></svg></i>';
     b.prepend(label,name);b.setAttribute('aria-pressed',String(show===selected));
     b.onclick=()=>select(show);options.append(b)
   }
   select(selected)
 }
 async function fetchList(url){
   const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),12000);
   try{
     const f=await fetch(url,{cache:'no-cache',credentials:'omit',signal:ctrl.signal});
     if(!f.ok)throw Error();
     const s=await f.text();
     if(/^\s*</.test(s))throw Error();
     return parse(s)
   }finally{clearTimeout(timeout)}
 }
 async function refresh(){
   if(fetching)return;
   fetching=true;
   try{
     const items=await fetchList(liveURL);
     shows=items;
     if(modal.open)render()
   }catch{if(!modal.open||active)return;
     if(shows.length)render();else info('편성표를 불러오지 못했어요.',refresh)}
   finally{fetching=false}
 }
 function open(){
   if(!ready||modal.open)return;
   stop();lamp.close();$('guide').hidden=true;room.classList.add('quiet');
   modal.showModal();light(false);info('');
   if(shows.length)render();else info('편성표를 불러오는 중입니다.');
   refresh()
 }
 function close(){
   if(modal.open)modal.close();
   stopVideo();clearTimeout(feedTimer);options.replaceChildren();info('');
   if(!dial.disabled)dial.focus({preventScroll:true});reveal(5400)
 }
 window.addEventListener('message',e=>{
   if(e.source===parent&&e.origin===location.origin&&e.data==='stopRoomBroadcast'&&modal.open)close()
 });
 modal.addEventListener('cancel',e=>{e.preventDefault();close()});
 modal.addEventListener('click',e=>{
   if(e.target!==modal)return;
   const r=modal.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
 });
 $('exitRadio').onclick=close;
 outside.onclick=()=>player?.pauseVideo?.();
 dial.dataset.state='new';dial.addEventListener('click',e=>{if(!dismissed||!e.detail)open()});
 window.addEventListener('pagehide',()=>{if(modal.open)close()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){player?.pauseVideo?.()}});
 refresh();
 return {open,close,pan(edge){dial.disabled=edge<1460;},begin(e){dismissed=false;return dial.contains(e.target)},cancelTap(){dismissed=true}}
}
