document.addEventListener('DOMContentLoaded',()=>{
 const answers=()=>document.querySelectorAll('details.answer');
 document.querySelector('[data-expand]')?.addEventListener('click',()=>answers().forEach(d=>d.open=true));
 document.querySelector('[data-collapse]')?.addEventListener('click',()=>answers().forEach(d=>d.open=false));
 document.querySelectorAll('[data-print]').forEach(b=>b.addEventListener('click',async()=>{
  b.disabled=true;
  try{await window.MathJax?.startup?.promise;await document.fonts.ready;window.print()}
  finally{b.disabled=false}
 }));
});
