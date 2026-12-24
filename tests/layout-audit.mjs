import assert from 'node:assert/strict';
import {readdir,writeFile} from 'node:fs/promises';
import {root} from '../scripts/content.mjs';

// Inspect every generated HTML document, not just a hand-picked route sample.
// Check breakpoints on either side, actual geometry, and both OS color schemes.
export async function auditLayouts(page,base){
 const files=(await readdir(new URL('dist/',root),{recursive:true})).filter(p=>p.endsWith('.html')&&!p.startsWith('vendor/')).sort();
 const widths=[320,360,600,601,768,899,900,1023,1024,1280];
 const results=[];
 for(const file of files){
  const url=new URL(file,base).href;
  const response=await page.goto(url);
  assert.ok(response?.ok(),'layout route '+url);
  await page.evaluate(async()=>{await window.MathJax?.startup?.promise;await document.fonts.ready});
  assert.ok(await page.locator('link[rel="stylesheet"][href*="site.css?v="]').count(),'missing CSS version '+file);
  assert.ok(await page.locator('script[src*="site.js?v="]').count(),'missing JS version '+file);
  await page.evaluate(()=>{for(const d of document.querySelectorAll('details.answer'))d.open=true});
  for(const theme of ['light','dark']){
   await page.emulateMedia({colorScheme:theme});
   for(const width of widths){
    await page.setViewportSize({width,height:900});
    const metrics=await page.evaluate(()=>{
     // Open the TOC to inspect its links even on mobile. The separate E2E verifies initial state.
     for(const d of document.querySelectorAll('details.toc'))d.open=true;
     const rect=e=>e.getBoundingClientRect();
     const visible=e=>rect(e).width>0&&rect(e).height>0;
     const failures=[],gaps=[];
     const groups=['.site-header nav','.modes','.controls','.guide-links','.guide-index-row','.guide-index-links','.exam-subject-links'];
     for(const selector of groups)for(const group of document.querySelectorAll(selector)){
      const children=[...group.children].filter(visible);
      for(let i=0;i<children.length;i++)for(let j=i+1;j<children.length;j++){
       const a=rect(children[i]),b=rect(children[j]);
       const overlapY=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);
       const overlapX=Math.min(a.right,b.right)-Math.max(a.left,b.left);
       if(overlapY>2){
        const gap=Math.max(a.left,b.left)-Math.min(a.right,b.right);
        gaps.push({selector,gap:Math.round(gap*10)/10});
        if(gap<3.5)failures.push(selector+' horizontal gap '+gap.toFixed(1));
       }else if(overlapX>2){
        const gap=Math.max(a.top,b.top)-Math.min(a.bottom,b.bottom);
        if(gap<3.5)failures.push(selector+' vertical gap '+gap.toFixed(1));
       }
      }
     }
     for(const selector of ['.guide-index-row','.toc-list > li','.toc-sublist > li','.guide-unit','.exam-index > li']){
      for(const el of document.querySelectorAll(selector)){
       if(!visible(el))continue;
       const next=el.nextElementSibling;
       if(next&&visible(next)&&rect(next).top<rect(el).bottom-1)failures.push(selector+' rows overlap');
      }
     }
     for(const dl of document.querySelectorAll('.guide-unit dl,.guide-assessment')){
      for(const dt of dl.querySelectorAll('dt')){
       const dd=dt.nextElementSibling;
       if(!dd||!visible(dt)||!visible(dd))continue;
       const a=rect(dt),b=rect(dd);
       if(b.top<a.bottom-2&&b.left<a.right+3.5)failures.push('definition columns overlap');
       if(b.top>=a.bottom-2&&b.top-a.bottom<3.5&&b.left<a.right)failures.push('definition vertical gap');
      }
     }
     for(const h of document.querySelectorAll('main h1,main h2,main h3')){
      const next=h.nextElementSibling;
      if(!next||!visible(h)||!visible(next)||!next.matches('p,ul,ol,dl,.guide-units,.cards,.exam-index'))continue;
      const gap=rect(next).top-rect(h).bottom;
      if(gap<3.5)failures.push('heading gap '+h.textContent.trim().slice(0,32)+' '+gap.toFixed(1));
     }
     const main=rect(document.querySelector('main.wrap')),header=rect(document.querySelector('.site-header .wrap'));
     if(Math.abs(main.left-header.left)>1)failures.push('header alignment');
     if(document.documentElement.scrollWidth>innerWidth+1)failures.push('page overflow '+document.documentElement.scrollWidth+' > '+innerWidth);
     if(document.querySelector('.guide-index-row')&&getComputedStyle(document.querySelector('.guide-index-row')).display!=='grid')failures.push('guide layout CSS not applied');
     return {failures,gaps:Math.min(...gaps.map(x=>x.gap),999),width:innerWidth,theme:getComputedStyle(document.documentElement).colorScheme};
    });
    results.push({file,width,theme,...metrics});
    if(width===360||width===1280){
     await page.evaluate(()=>{for(const d of document.querySelectorAll('details.toc'))d.open=innerWidth>=1024;scrollTo(0,0)});
     await page.screenshot({path:'test-results/audit-'+theme+'-'+width+'-'+file.replaceAll('/','_')+'.png'});
    }
   }
  }
 }
 await writeFile('test-results/layout-audit.json',JSON.stringify(results,null,2));
 const failures=results.flatMap(r=>r.failures.map(x=>r.file+' '+r.width+' '+r.theme+': '+x));
 console.log('Layout audit: '+files.length+' HTML pages × '+widths.length+' widths × 2 themes = '+results.length+' checks; '+failures.length+' issues');
 assert.deepEqual(failures,[],'layout spacing audit');
}
