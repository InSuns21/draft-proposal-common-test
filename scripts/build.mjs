import {mkdir,writeFile,cp,rm,readdir} from 'node:fs/promises';
import {loadContent,root,subjects} from './content.mjs';
import {home,editionPage,subjectPage,examPage,editionPath,subjectPath,examPath} from '../src/templates.mjs';
import {loadGuides} from './guides.mjs';
import {guidePath,languagePath,subjectGuide,languageGuide} from '../src/templates.mjs';
const {guides,language}=await loadGuides();
const editions=await loadContent();
const out=new URL('dist/',root);
await rm(out,{recursive:true,force:true});
await mkdir(out,{recursive:true});
async function write(route,html){
 const file=new URL(route,out);
 await mkdir(new URL('./',file),{recursive:true});
 await writeFile(file,html);
}
await cp(new URL('src/assets/',root),new URL('assets/',out),{recursive:true});
await cp(new URL('content/assets/',root),new URL('assets/',out),{recursive:true});
await mkdir(new URL('vendor/',out),{recursive:true});
await cp(new URL('node_modules/mathjax/es5/',root),new URL('vendor/mathjax/',out),{recursive:true});
const mathjax=new URL('node_modules/mathjax/',root);
const notices=(await readdir(mathjax)).filter(n=>/^(license|notice|copying)(\.|$)/i.test(n));
if(!notices.some(n=>/^license(\.|$)/i.test(n))) throw new Error('MathJax license missing');
for(const n of notices) await cp(new URL(n,mathjax),new URL('vendor/mathjax/'+n,out));
await write('.nojekyll','');
await write('index.html',home('index.html',editions,guides));
for(const s of Object.keys(subjects)){const r=subjectPath(s);await write(r,subjectPage(r,s,editions,guides[s]));for(const a of ['student','teacher']){const p=guidePath(s,a);await write(p,subjectGuide(p,s,guides[s],a))}}
for(const a of ['student','teacher']){const p=languagePath(a);await write(p,languageGuide(p,language,a))}
for(const e of editions){
 const r=editionPath(e);await write(r,editionPage(r,e));
 for(const s of Object.keys(subjects))for(const mode of ['learn','exam','answers']){
  const r=examPath(e,s,mode);await write(r,examPage(r,e,s,mode));
 }
}
console.log('Generated '+(15+13*editions.length)+' HTML pages');
