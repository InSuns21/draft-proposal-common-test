document.addEventListener('DOMContentLoaded',()=>{
 const wide=window.matchMedia('(min-width: 1024px)');
 for(const toc of document.querySelectorAll('details.toc')){
  const sync=()=>{toc.open=wide.matches};
  sync();wide.addEventListener('change',sync);
  const markCurrent=()=>{
   for(const a of toc.querySelectorAll('a[href^="#"]')){
    if(a.hash===location.hash)a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
   }
  };
  markCurrent();
  window.addEventListener('hashchange',markCurrent);
  window.addEventListener('popstate',markCurrent);
  toc.addEventListener('click',event=>{
   const link=event.target.closest('a[href^="#"]');
   if(!link)return;
   const target=document.getElementById(link.hash.slice(1));
   if(!target)return;
   event.preventDefault();
   if(!wide.matches)toc.open=false;
   if(location.hash!==link.hash)history.pushState(null,'',link.hash);
   markCurrent();
   target.focus({preventScroll:true});
   target.scrollIntoView({block:'start'});
  });
 }
 const answers=()=>document.querySelectorAll('details.answer');
 document.querySelector('[data-expand]')?.addEventListener('click',()=>answers().forEach(d=>d.open=true));
 document.querySelector('[data-collapse]')?.addEventListener('click',()=>answers().forEach(d=>d.open=false));
 document.querySelectorAll('[data-print]').forEach(b=>b.addEventListener('click',async()=>{
  b.disabled=true;
  try{await window.MathJax?.startup?.promise;await document.fonts.ready;window.print()}
  finally{b.disabled=false}
 }));
});
