import {readFile, readdir, stat} from 'node:fs/promises';
import path from 'node:path';
export const subjects = Object.freeze({science:'科学',reason:'理性',culture:'文化',human:'人間'});
export const root = new URL('../',import.meta.url);
export const readJson = async file => JSON.parse(await readFile(file,'utf8'));
const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const groupPattern = /^[A-Z]+$/;
const text = x => typeof x === 'string' && x.trim().length > 0;
const positive = x => Number.isSafeInteger(x) && x > 0;
const check = (ok,msg) => {if(!ok) throw new Error(msg)};
const array = (x,label) => {check(Array.isArray(x)&&x.length>0,label+' must be a nonempty array');return x};
const unique = (xs,label) => check(new Set(xs).size===xs.length,label+' duplicate ID');
const fields = (x,keys,label) => {for(const k of keys) check(text(x?.[k]),label+' missing '+k)};
export function validateExam(exam,subject) {
  const label = subject+': ';
  check(Object.hasOwn(subjects,subject) && exam.subject===subject,label+'subject mismatch');
  fields(exam,['title','status'],label);
  check(['sample','exam'].includes(exam.status),label+'invalid status');
  check(positive(exam.minutes)&&positive(exam.points),label+'invalid totals');
  if(exam.status==='exam') check(exam.minutes===300,label+'official-length edition must allocate 300 min');
  const groups=array(exam.groups,label+'groups');
  unique(groups.map(g=>g.id),label+'group');
  let points=0,minutes=0;
  for(const g of groups){
    fields(g,['id','title','intro'],label);
    check(groupPattern.test(g.id),label+'invalid group id');
    const sources=array(g.sources,g.id+' sources');
    unique(sources.map(s=>s.id),g.id+' sources');
    const sourceIds=new Set(sources.map(s=>s.id));
    for(const s of sources){
      fields(s,['id','title','kind','note','text','creator','usage','checked'],g.id+' source');
      check(idPattern.test(s.id),g.id+' invalid source id');
      check(['synthetic','fiction','primary','translation','summary','observed'].includes(s.kind),g.id+' invalid source kind');
      if(!['synthetic','fiction'].includes(s.kind)){
        fields(s,['url','publication','location'],s.id+' external source');
        check(/^https?:\/\//.test(s.url),s.id+' external URL');
      }
      check(/^\d{4}-\d{2}-\d{2}$/.test(s.checked)&&!Number.isNaN(Date.parse(s.checked)),s.id+' invalid check date');
      if(s.figure){
        fields(s.figure,['file','alt','caption'],s.id+' figure');
        check(/^[a-z0-9][a-z0-9.-]*\.svg$/.test(s.figure.file)&&!s.figure.file.includes('..'),s.id+' unsafe SVG path');
      }
    }
    const qs=array(g.questions,g.id+' questions');
    unique(qs.map(q=>q.id),g.id+' question');
    for(const q of qs){
      fields(q,['id','prompt','answer','explanation','alternatives'],g.id+' question');
      check(q.id.startsWith(g.id+'-')&&/^[A-Z]+-[1-9]\d*$/.test(q.id),'invalid question ID '+q.id);
      check(positive(q.points)&&positive(q.minutes),q.id+' invalid points/time');
      const refs=array(q.sourceIds,q.id+' references');
      unique(refs,q.id+' references');
      check(refs.every(r=>sourceIds.has(r)),q.id+' missing source');
      const rubric=array(q.rubric,q.id+' rubric');
      for(const r of rubric){fields(r,['criterion','partial','zero'],q.id+' rubric');check(positive(r.points),q.id+' rubric points')}
      check(rubric.reduce((a,r)=>a+r.points,0)===q.points,q.id+' rubric total mismatch');
      points+=q.points;minutes+=q.minutes;
    }
  }
  check(points===exam.points,label+'points mismatch');
  const review=exam.reviewMinutes??0;
  check(Number.isSafeInteger(review)&&review>=0,label+'invalid review minutes');
  check(minutes+review===exam.minutes,label+'time mismatch');
  return exam;
}
export async function loadContent(base=root){
  const editionsDir=new URL('content/exams/',base);
  const entries=(await readdir(editionsDir,{withFileTypes:true})).filter(e=>e.isDirectory()).sort((a,b)=>a.name.localeCompare(b.name));
  check(entries.length>0,'no editions');
  const editions=[];
  for(const entry of entries){
    check(idPattern.test(entry.name),'invalid edition directory');
    const dir=new URL(entry.name+'/',editionsDir);
    const edition=await readJson(new URL('edition.json',dir));
    fields(edition,['id','title','theme','description','status'],'edition');
    check(edition.id===entry.name,'edition ID mismatch');
    check(['sample','exam'].includes(edition.status),'invalid edition status');
    const exams={};
    for(const subject of Object.keys(subjects)){
      const exam=validateExam(await readJson(new URL(subject+'/exam.json',dir)),subject);
      check(exam.status===edition.status,'edition/exam status mismatch');
      for(const g of exam.groups) for(const s of g.sources) if(s.figure){
        const f=new URL('content/assets/'+s.figure.file,base);
        check((await stat(f)).isFile(),'missing SVG '+s.figure.file);
      }
      exams[subject]=exam;
    }
    if(edition.status==='exam'){
      check(exams.science.points===2*exams.reason.points&&exams.reason.points===exams.culture.points&&exams.reason.points===exams.human.points,'edition points ratio mismatch');
    }
    editions.push({...edition,exams});
  }
  return editions;
}
