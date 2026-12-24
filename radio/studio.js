(()=>{
 const panel=$('#cinemaPlayer'), host=$('#filmHolder'), shows=$('#shows'), title=$('#videoTitle');
 let current=null, list=[], timer, initialized=false;
 const envelopeId='0CeKNBcr2TQ';
 let api;
 function youtubeAPI(){
   if(window.YT?.Player)return Promise.resolve(window.YT);
   if(!api)api=new Promise((resolve,reject)=>{
     const tag=document.createElement('script');
     const done=window.onYouTubeIframeAPIReady;
     window.onYouTubeIframeAPIReady=()=>{resolve(window.YT);done?.()};
     tag.async=true;tag.src='https://www.youtube.com/iframe_api';
     tag.onerror=()=>{api=null;tag.remove();reject(Error('iframe_api'))};
     document.head.append(tag)
   });
   return api
 }
 function release(){
   const old=videoFeed;videoFeed=null;
   if(old)old.close();
   airOn=false;document.body.classList.remove('playing');
   scene(undefined,true)
 }
 function connect(frame,show){
   let player,ready=false,state=-1,broken=false,closed=false;
   const active=()=>!closed&&videoFeed===feed;
   const feed={
     hasEnvelope:show.id===envelopeId,
     time:()=>ready?(Number(player.getCurrentTime?.())||0):0,
     pause(){if(active()&&ready&&!broken&&(state===1||state===3))player.pauseVideo()},
     toggle(){
       if(!active())return;
       if(!ready||broken){manual();return}
       if(state===1||state===3)player.pauseVideo();else player.playVideo()
     },
     close(){closed=true;clearTimeout(timeout);player?.destroy?.()}
   };
   videoFeed=feed;
   function paint(code){
     if(!active())return;
     state=code;airOn=code===1;
     room.dataset.playback=({1:'playing',2:'paused',3:'waiting',0:'ended'})[code]||'idle';
     document.body.classList.toggle('playing',airOn);
     const op=airOn||code===3?'일시정지':'재생';
     for(const [id,label] of [['#microphone','마이크'],['#receiver','책상 위 라디오']]){
       const el=$(id);
       el.title=label+' · '+show.name+' '+op;
       el.setAttribute('aria-label',el.title)
     }
     $('#status').textContent=({1:'방송 중',2:'일시정지',3:'불러오는 중',0:'방송 끝'})[code]||'영상 보기';
     scene(undefined,true)
   }
   function manual(){
     if(!active())return;
     $('#status').textContent='영상에서 재생해 주세요';
     frame.focus({preventScroll:true})
   }
   function failed(){
     if(!active())return;
     broken=true;paint(-1);$('#status').textContent='영상 연결 확인 필요'
   }
   const timeout=setTimeout(()=>{if(!ready)failed()},13000);
   paint(-1);
   youtubeAPI().then(YT=>{
     if(!active())return;
     player=new YT.Player(frame,{host:'https://www.youtube-nocookie.com',events:{
       onReady(e){
         if(!active())return;
         clearTimeout(timeout);ready=true;broken=false;
         paint(e.target.getPlayerState());
         frame.dataset.linked='true'
       },
       onStateChange(e){if(active()){broken=false;paint(e.data)}},
       onError(){clearTimeout(timeout);failed()},
       onAutoplayBlocked(){if(active()){paint(2);manual()}}
     }})
   }).catch(failed)
 }
 function mark(){
   for(const btn of shows.children){
     const on=btn.dataset.id===current;
     btn.setAttribute('aria-pressed',String(on));
     btn.querySelector('svg').innerHTML=on?'<rect x="5" y="6" width="3" height="12" rx="1"/><rect x="11" y="3" width="3" height="18" rx="1"/><rect x="17" y="8" width="3" height="8" rx="1"/>':'<circle cx="12" cy="12" r="10.3"/><path d="M10 7.7 16.4 12 10 16.3z" fill="currentColor" stroke="none"/>';
   }
 }
 function watch(show,initial=false){
   if(show.start>Date.now())return;
   if(current===show.id){host.scrollIntoView({block:'nearest'});return}
   release();current=show.id;
   $('#showTag').textContent=show.label;
   $('#externalVideo').hidden=false;
   title.textContent=show.name;document.title=show.name+' · 서하의 방송국';
   document.body.classList.add('videoMode');panel.hidden=false;
   const frame=document.createElement('iframe');
   frame.id='boothVideo';frame.title='하루마음 라디오 · '+show.name;
   frame.referrerPolicy='strict-origin-when-cross-origin';frame.allowFullscreen=true;
   frame.allow='autoplay; fullscreen; encrypted-media; picture-in-picture';
   const link=new URL('https://www.youtube-nocookie.com/embed/'+show.id);
   link.search='playsinline=1&rel=0&hl=ko&enablejsapi=1&autoplay=0';
   link.searchParams.set('origin',location.origin);
   $('#externalVideo').href='https://www.youtube.com/watch?v='+show.id;
   frame.src=link.href;host.replaceChildren(frame);
   mark();connect(frame,show);
   if(initial)return;
   frame.focus({preventScroll:true});
   requestAnimationFrame(()=>{const r=host.getBoundingClientRect();if(r.top<0||r.bottom>innerHeight) panel.scrollIntoView({block:'center',behavior:low.matches?'instant':'smooth'})});
 }
  function videoId(link) {
    try {
      const url = new URL(link);
      if (url.protocol !== 'https:') return;
      let id;
      if (url.hostname === 'youtu.be') id = url.pathname.slice(1);
      else if (['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com'].includes(url.hostname)) {
        id = url.pathname === '/watch' ? url.searchParams.get('v') : url.pathname.match(/^\/(?:live|embed)\/([\w-]{11})$/)?.[1];
      }
      if (id && /^[\w-]{11}$/.test(id)) return id;
    } catch {}
  }

  function parse(text) {
    const items = new Map();
    for (const row of text.split(/\r?\n/)) {
      if (!row.trim() || row.trim().startsWith('#')) continue;
      const [name, label, url, date, extra] = row.split('|').map(s => s.trim());
      const id = videoId(url);
      if (!name || !label || !id || items.has(id) || extra !== undefined) continue;
      if (date && !/^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(date)) continue;
      const start = date ? Date.parse(date.replace(' ','T') + ':00+09:00') : 0;
      if (Number.isFinite(start)) items.set(id, {name, label, id, start});
    }
    return [...items.values()];
  }

 function render(){
   if(!inside)return;
   clearTimeout(timer);
   const now=Date.now(),pick=list.filter(s=>s.start<=now);
   if(shows.children.length!==pick.length||pick.some((s,i)=>shows.children[i].dataset.id!==s.id)){
     const active=document.activeElement?.dataset.id;
     shows.replaceChildren();
     for(const entry of pick){
       const b=document.createElement('button'), tag=document.createElement('small'), txt=document.createElement('span');
       b.type='button';b.dataset.id=entry.id;tag.textContent=entry.label;txt.textContent=entry.name;
       b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"></svg>';
       b.prepend(tag,txt);b.onclick=()=>watch(entry);
       b.setAttribute('aria-label',entry.label+' '+entry.name+' · YouTube 영상');
       shows.append(b);
       
       if(active===entry.id)b.focus({preventScroll:true})
     }mark()
   }
   $('#empty').hidden=pick.length>0;
   $('#showCount').textContent=pick.length?pick.length+'편':'';
   if(!initialized&&pick.length){initialized=true;watch(pick[0],true)}
   const start=Math.min(...list.filter(s=>s.start>now).map(s=>s.start));
   if(isFinite(start))timer=setTimeout(render,Math.min(start-now+60,2147483647))
 }
 async function load(){
   try{
     const r=await fetch('radio/playlist.txt',{cache:'no-cache'});if(!r.ok)throw Error();
     list=parse(await r.text());render()
   }catch{$('#empty').hidden=false}finally{$('.player').classList.remove('loadingShow')}
 }
 $('#retry').onclick=load;
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&list.length)render()});
 window.addEventListener('pageshow',ev=>{if(ev.persisted)render()});
 function syncRadio(){
   if(inside){
     if(list.length)render();else load();
   }else{
     clearTimeout(timer);
     release();host.replaceChildren();panel.hidden=true;
     initialized=false;current=null;document.body.classList.remove('videoMode');
   }
 }
 window.addEventListener('hashchange',syncRadio);
 if(inside)syncRadio();
})();
