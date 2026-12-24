document.addEventListener('DOMContentLoaded',()=>{
 const wide=window.matchMedia('(min-width: 1024px)');
 for(const toc of document.querySelectorAll('details.toc')){
  const sync=()=>{toc.open=wide.matches};
  sync();wide.addEventListener('change',sync);
  toc.addEventListener('click',event=>{
   const link=event.target.closest('a[href^="#"]');
   if(!link)return;
   const target=document.getElementById(link.hash.slice(1));
   if(!target)return;
   event.preventDefault();
   if(!wide.matches)toc.open=false;
   history.pushState(null,'',link.hash);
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
