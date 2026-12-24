import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {auditLayouts} from './layout-audit.mjs';
import {server} from '../scripts/serve.mjs';
import {loadContent,subjects} from '../scripts/content.mjs';
const editions=await loadContent();
const prefix='/draft-proposal-common-test/';
const http=server({prefix});
http.listen(0,'127.0.0.1');await once(http,'listening');
const base='http://127.0.0.1:'+http.address().port+prefix;
let browser;
async function mathReady(page,expectMath=false){
 await page.waitForFunction(()=>window.MathJax?.startup?.promise!==undefined);
 await page.evaluate(async()=>{await window.MathJax.startup.promise;await document.fonts.ready});
 assert.equal(await page.locator('mjx-merror').count(),0);
 if(expectMath) assert.ok(await page.locator('mjx-container').count()>0,'missing rendered math');
}
async function printPdf(page,path,expectMath){
 await mathReady(page,expectMath);
 await page.emulateMedia({media:'print'});
 for(const selector of ['.modes','.site-header','.site-footer','.toc']) assert.equal(await page.locator(selector).isVisible(),false,'print leaked '+selector);
 assert.equal(await page.locator('.print-notice').isVisible(),true);
 await page.pdf({path,format:'A4',preferCSSPageSize:true,printBackground:false});
 await page.emulateMedia({media:'screen'});
}

try{
 browser=await chromium.launch({headless:true});
 await mkdir('test-results',{recursive:true});
 const page=await browser.newPage({viewport:{width:1280,height:900}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
 await page.goto(base);
 assert.match(await page.locator('body').evaluate(el=>getComputedStyle(el).fontFamily),/^"?Helvetica Neue"?,\s*Arial,\s*"?BIZ UDPGothic"?/i,'Latin/Japanese font order');
 assert.equal(await page.locator('h1').textContent(),'共通テスト試案');
 assert.ok(await page.locator('.home-primary .exam-index > li').count()>0);
 assert.equal(await page.locator('.home-secondary .guide-index > li').count(),5);
 assert.equal(await page.locator('.home-secondary a').count(),14);
 assert.ok(await page.locator('.home-primary .exam-subject-links a').count()>=4);
 assert.ok(await page.evaluate(()=>Boolean(document.querySelector('.home-primary').compareDocumentPosition(document.querySelector('.home-secondary'))&Node.DOCUMENT_POSITION_FOLLOWING)));
 await page.setViewportSize({width:360,height:900});
 assert.ok(await page.evaluate(()=>document.querySelector('.home-primary').getBoundingClientRect().bottom<=document.querySelector('.home-secondary').getBoundingClientRect().top));
 await page.setViewportSize({width:1280,height:900});
 assert.ok(await page.evaluate(()=>document.querySelector('.home-primary').getBoundingClientRect().right<=document.querySelector('.home-secondary').getBoundingClientRect().left));
 await page.screenshot({path:'test-results/home.png',fullPage:true});
 for(const s of Object.keys(subjects)){
  await page.getByRole('navigation',{name:'科目一覧'}).getByRole('link',{name:subjects[s],exact:true}).click();
  assert.equal(await page.locator('h1').textContent(),subjects[s]);
  for(const edition of editions){
   const route=base+'exams/'+edition.id+'/'+s+'/';
   await page.goto(route);
   const details=page.locator('details.answer');
   assert.ok(await details.count()>0);
   assert.equal(await page.locator('details.answer[open]').count(),0);
   const expectMath=s==='science'&&edition.id==='demo-01';
   await mathReady(page,expectMath);
   if(expectMath){
    assert.equal(await page.locator('figure img').evaluateAll(imgs=>imgs.every(img=>img.complete&&img.naturalWidth>0)),true);
   }
   await page.getByRole('button',{name:'解答を全開'}).click();
   assert.equal(await page.locator('details.answer[open]').count(),await details.count());
   await page.screenshot({path:'test-results/'+edition.id+'-'+s+'-desktop.png',fullPage:true});
   await page.setViewportSize({width:375,height:812});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'mobile overflow '+s);
   await page.screenshot({path:'test-results/'+edition.id+'-'+s+'-mobile.png',fullPage:true});
   await page.getByRole('button',{name:'解答を全閉'}).click();
   assert.equal(await page.locator('details.answer[open]').count(),0);
   await page.setViewportSize({width:1280,height:900});
   await page.getByRole('link',{name:'問題冊子',exact:true}).click();
   assert.ok(page.url().endsWith('/exam.html'));
   assert.equal(await page.locator('.answer-block').count(),0);
   assert.ok(await page.locator('.prompt').count()>0);
   await page.evaluate(()=>{window.print=()=>{window.__printed=true}});
   await page.getByRole('button',{name:'印刷',exact:true}).click();
   await page.waitForFunction(()=>window.__printed===true);
   await printPdf(page,'test-results/'+edition.id+'-'+s+'-exam.pdf',expectMath);
   await page.getByRole('link',{name:'解答冊子',exact:true}).click();
   assert.ok(page.url().endsWith('/answers.html'));
   assert.equal(await page.locator('.prompt').count(),0);
   assert.ok(await page.locator('.answer-body').count()>0);
   await printPdf(page,'test-results/'+edition.id+'-'+s+'-answers.pdf',expectMath);
   await page.getByRole('link',{name:'学習',exact:true}).click();
   assert.equal(await page.locator('details.answer[open]').count(),0);
  }
 }
 // Check audience switches, content and narrow-screen layout on every guide.
 for(const s of [...Object.keys(subjects),'language']){
  const route=s==='language'?base+'language/':base+'subjects/'+s+'/';
  await page.goto(route+'student.html');
  assert.ok((await page.locator('h1').textContent()).includes('受験生向け'));
  for(const audience of ['student','teacher']){
   if(audience==='teacher')await page.getByRole('navigation',{name:'対象読者'}).getByRole('link',{name:'教員向け',exact:true}).click();
   assert.ok((await page.locator('h1').textContent()).includes(audience==='student'?'受験生向け':'教員向け'));
   assert.ok(await page.locator('#scope .guide-unit').count()>=4);
   await page.setViewportSize({width:375,height:812});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'guide mobile overflow '+s+' '+audience);
   await page.setViewportSize({width:1280,height:900});
   await page.screenshot({path:'test-results/guide-'+s+'-'+audience+'.png',fullPage:true});
  }
  await page.getByRole('navigation',{name:'対象読者'}).getByRole('link',{name:'受験生向け',exact:true}).click();
  assert.ok(page.url().endsWith('/student.html'));
 }
 // DESIGN.md: test the actual page types in both themes and target widths.
 const designRoutes=[
  ['home',base],['subject',base+'subjects/science/'],
  ...[...Object.keys(subjects),'language'].flatMap(s=>['student','teacher'].map(a=>[s+'-'+a,base+(s==='language'?'language/':'subjects/'+s+'/')+a+'.html'])),
  ...Object.keys(subjects).flatMap(s=>['index','exam','answers'].map(m=>[s+'-'+m,base+'exams/'+editions[0].id+'/'+s+'/'+m+'.html']))
 ];
 for(const theme of ['light','dark'])for(const width of [360,1280]){
  await page.emulateMedia({colorScheme:theme});
  await page.setViewportSize({width,height:900});
  for(const [name,url] of designRoutes){
   await page.goto(url);
   await page.evaluate(()=>document.fonts.ready);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'design overflow '+name+' '+theme+' '+width);
   const colors=await page.evaluate(()=>{
    const s=getComputedStyle(document.documentElement);
    return {accent:s.getPropertyValue('--accent').trim(),paper:s.getPropertyValue('--paper').trim(),ink:s.getPropertyValue('--ink').trim(),scheme:s.colorScheme,header:document.querySelector('.site-header .wrap').getBoundingClientRect().left,main:document.querySelector('main.wrap').getBoundingClientRect().left};
   });
   assert.equal(colors.scheme,theme);
   assert.equal(colors.accent,theme==='light'?'#155d78':'#9bd3e5');
   assert.ok(Math.abs(colors.header-colors.main)<1,'misaligned header/main '+name);
   const contrast=await page.evaluate(()=>{
    const style=getComputedStyle(document.documentElement);
    const lum=hex=>{const h=hex.trim().replace('#','');return [0,2,4].map((i)=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0)};
    const ratio=(a,b)=>{const x=lum(style.getPropertyValue(a)),y=lum(style.getPropertyValue(b));return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
    return Math.min(ratio('--ink','--paper'),ratio('--muted','--paper'),ratio('--muted','--surface'),ratio('--accent','--paper'),ratio('--primary-ink','--primary'),ratio('--ink','--selected'));
   });
   assert.ok(contrast>=4.5,'low token contrast '+theme);
   const toc=page.locator('details.toc');
   if(await toc.count()){
    assert.equal(await toc.evaluate(el=>el.open),width>=1024);
    if(width<1024){await toc.locator('summary').focus();await page.keyboard.press('Enter');assert.equal(await toc.evaluate(el=>el.open),true)}
    const first=toc.locator('a').first();const fragment=await first.getAttribute('href');
    await first.focus();await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(()=>document.activeElement.id),fragment.slice(1));
    assert.equal(await toc.locator('a[aria-current="location"]').getAttribute('href'),fragment);
    assert.ok(await toc.locator('.toc-list > li > a').count()>0);
    const sub=toc.locator('.toc-sublist a').first();
    assert.ok(await sub.count()>0,'missing nested TOC '+name);
    if(width<1024)assert.equal(await toc.evaluate(el=>el.open),false);
    if(width<1024){await toc.locator('summary').focus();await page.keyboard.press('Enter')}
    const subFragment=await sub.getAttribute('href');
    await sub.focus();await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(()=>document.activeElement.id),subFragment.slice(1));
    assert.equal(await toc.locator('a[aria-current="location"]').getAttribute('href'),subFragment);
    if(width<1024)assert.equal(await toc.evaluate(el=>el.open),false);
    else assert.ok(await page.evaluate(()=>document.querySelector('.toc').getBoundingClientRect().right<=document.querySelector('.reading-content').getBoundingClientRect().left),'toc not left');
   }
   if(name==='science-index'||name==='science-answers'){
    await mathReady(page,true);
    if(name==='science-index')await page.getByRole('button',{name:'解答を全開'}).click();
    assert.equal(await page.locator('figure img').evaluateAll(imgs=>imgs.every(i=>i.complete&&i.naturalWidth>0&&getComputedStyle(i).backgroundColor==='rgb(255, 255, 255)')),true);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'open answer overflow');
   }
   if(['home','science-student','science-teacher','reason-student','culture-student','human-teacher','language-student','science-index','science-answers'].includes(name)){
    await page.evaluate(()=>scrollTo(0,0));
    await page.screenshot({path:'test-results/design-'+theme+'-'+width+'-'+name+'.png'});
   }
   if(name==='science-exam'||name==='science-answers'){
    await page.emulateMedia({media:'print'});
    assert.equal(await page.locator('html').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 255, 255)');
    assert.equal(await page.locator('.toc').isVisible(),false);
    await page.emulateMedia({media:'screen'});
   }
  }
 }
 await page.emulateMedia({colorScheme:'light'});
 await page.setViewportSize({width:1280,height:900});
 // Crawl local HTML links and fragments, including the project URL prefix.
 const seen=new Set(), queue=[base];
 while(queue.length){
  const url=queue.shift();if(seen.has(url))continue;seen.add(url);
  const response=await page.goto(url);
  assert.ok(response?.ok(),'broken page '+url);
  for(const target of await page.locator('a[href]').evaluateAll(as=>as.map(a=>a.href))){
   if(!target.startsWith(base))continue;
   const u=new URL(target);
   if(u.hash&&u.pathname===new URL(page.url()).pathname){
    assert.ok(await page.evaluate(id=>Boolean(document.getElementById(id)),decodeURIComponent(u.hash.slice(1))),'broken fragment '+target);
   }
   u.hash='';if(!seen.has(u.href))queue.push(u.href);
  }
 }
 assert.ok(seen.size>=28,'incomplete crawl');
 // Screen disclaimer occurs once; print-only identification is separate.
 for(const url of seen){
  await page.goto(url);
  assert.equal(await page.locator('.site-disclaimer').count(),1);
  assert.equal(await page.locator('.eyebrow,.home-disclaimer').count(),0);
  assert.ok(!(await page.locator('main').innerText()).includes('試案 v0.1'),'internal version label '+url);
 }
 await auditLayouts(page,base);
 assert.deepEqual(errors,[]);
 console.log('E2E OK: '+seen.size+' routes; 4 subjects, MathJax, SVG, mobile, print, answers');
}finally{await browser?.close();await new Promise(resolve=>http.close(resolve))}
