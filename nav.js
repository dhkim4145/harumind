'use strict';
(()=>{
 const selector=(s)=>document.querySelector(s);
 const menus=[
   ['#channelMenu','[data-channels]'],
   ['#spaceMenu','#openSpaces,[data-open-spaces]'],
   ['#privacy','[data-privacy]']
 ];
 for(const [id,buttons] of menus){
   const menu=selector(id);
   document.querySelectorAll(buttons).forEach(btn=>btn.addEventListener('click',()=>menu.showModal()));
   menu.querySelector('.dialog-head button').onclick=()=>menu.close();
   menu.addEventListener('click',e=>{
     if(e.target!==menu)return;
     const r=menu.getBoundingClientRect();
     if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)menu.close();
   });
 }
})();
