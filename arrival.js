(()=>{
 'use strict';
 const root=document.documentElement, entrance=document.getElementById('house');
 const link=entrance||document.getElementById('home');
 const stage=document.getElementById('room');
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches ||
    document.body.dataset.reduced==='true'||root.classList.contains('reduce-arrival');
 if(stage){
   const origin=new URLSearchParams(location.search).get('from');
   if(origin==='app'){
    link.href='/app/';
    link.setAttribute('aria-label','감정 선택 화면으로 돌아가기');
    link.lastChild.nodeValue='감정 선택';
   }else link.setAttribute('aria-label','하루마음 공식 홈으로 돌아가기');

   // Let the lighting and the first frame settle before revealing the room.
   const status=document.getElementById('status');
   const observe=new MutationObserver(show);
   const safety=setTimeout(()=>show(true),12000);
   function show(force){
     if(force!==true&&!stage.classList.contains('ready')&&status.hidden)return;
     observe.disconnect();clearTimeout(safety);
     requestAnimationFrame(()=>requestAnimationFrame(()=>{
       root.classList.replace('arriving','inside');
     }));
   }
   observe.observe(stage,{attributeFilter:['class']});
   observe.observe(status,{attributeFilter:['hidden']});
   show();
 }else{
   // Warm the two stills only. Never load or play the broadcast on entry.
   function warm(){
     if(navigator.connection?.saveData)return;
     for(const file of ['window.webp','radio.webp']){
       const hint=new Image();hint.fetchPriority='low';hint.src='/winter/'+file;
     }
   }
   if('requestIdleCallback' in window)requestIdleCallback(warm,{timeout:1800});
   else window.addEventListener('load',warm,{once:true});
 }
 let pending=false,timer=0;
 function reset(){
   pending=false;clearTimeout(timer);
   root.classList.remove('leaving');
   link.removeAttribute('aria-busy');
 }
 window.addEventListener('pageshow',reset);
 window.addEventListener('pagehide',()=>{
   clearTimeout(timer);
   document.getElementById('broadcast')?.pause();
 });
 link.addEventListener('click',e=>{
   if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
   e.preventDefault();
   if(pending)return;
   pending=true;
   const dest=new URL(link.href);
   if(entrance&&reduced())dest.searchParams.set('still','1');
   const go=()=>{
     if(!pending)return;
     if(entrance)location.assign(dest.href);
     else if(document.referrer&&new URL(document.referrer).origin===location.origin&&
       new URL(document.referrer).pathname===dest.pathname&&history.length>1) history.back();
     else location.replace(dest.href);
     timer=setTimeout(reset,10000);
   };
   if(reduced()){go();return}
   link.setAttribute('aria-busy','true');
   root.classList.add('leaving');
   timer=setTimeout(go,600);
 });
})();
