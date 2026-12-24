import {readJson,root,subjects} from './content.mjs';
const nonempty=s=>typeof s==='string'&&s.trim().length>0;
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const list=(x,label)=>check(Array.isArray(x)&&x.length>0&&x.every(nonempty),label+' requires text entries');
const keys=(x,fields,label)=>{for(const k of fields)check(nonempty(x?.[k]),label+' missing '+k)};
export function validateGuides(guides,language){
 check(Object.keys(guides).length===4,'guide subject count');
 for(const s of Object.keys(subjects)){
  const g=guides[s];keys(g,['concept','intro'],s);
  for(const k of ['goals','study','examples','teaching','avoid'])list(g[k],s+' '+k);
  check(Array.isArray(g.units)&&g.units.length>=5,s+' units');
  for(const u of g.units)keys(u,['title','base','extension','activity'],s+' unit');
  check(new Set(g.units.map(u=>u.title)).size===g.units.length,s+' duplicate unit');
  check(Array.isArray(g.assessment)&&g.assessment.length>=3,s+' assessment');
  for(const a of g.assessment)keys(a,['criterion','evidence'],s+' assessment');
  check(nonempty(language.examples?.[s]),s+' missing language example');
 }
 keys(language,['concept','intro'],'language');
 for(const k of ['student','teacher']){
  check(Array.isArray(language[k])&&language[k].length>=4,'language '+k);
  for(const row of language[k])check(Array.isArray(row)&&row.length===2&&row.every(nonempty),'language row '+k);
 }
 return {guides,language};
}
export async function loadGuides(base=root){
 return validateGuides(await readJson(new URL('content/guides/subjects.json',base)),await readJson(new URL('content/guides/language.json',base)));
}
