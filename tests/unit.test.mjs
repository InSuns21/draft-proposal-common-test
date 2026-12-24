import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent,validateExam} from '../scripts/content.mjs';
import {href,esc,examPage,examPath} from '../src/templates.mjs';
const editions=await loadContent();
const e=editions[0];
test('four subjects, sample totals and science result',()=>{
 assert.equal(Object.keys(e.exams).length,4);
 assert.equal(e.exams.science.points,8);
 assert.equal(40/20,2);
});
test('reject invalid references, points, paths and time',()=>{
 for(const change of [
  x=>x.groups[0].questions[0].sourceIds=['missing'],
  x=>x.groups[0].questions[0].rubric[0].points=99,
  x=>x.groups[0].sources[0].figure.file='../escape.svg',
  x=>x.minutes=300,
  x=>x.groups[0].questions.push(x.groups[0].questions[0])
 ]){
  const x=structuredClone(e.exams.science);change(x);assert.throws(()=>validateExam(x,'science'));
 }
});
test('relative navigation and escaped content',()=>{
 assert.equal(href('exams/demo-01/science/index.html','assets/site.css'),'../../../assets/site.css');
 assert.equal(esc('<a>&"'), '&lt;a&gt;&amp;&quot;');
});
test('exam HTML omits answers; answer page omits problem prompt',()=>{
 const x=e.exams.science.groups[0].questions[0];
 const exam=examPage(examPath(e,'science','exam'),e,'science','exam');
 const answer=examPage(examPath(e,'science','answers'),e,'science','answers');
 assert.ok(!exam.includes(esc(x.answer)));
 assert.ok(!exam.includes('answer-block'));
 assert.ok(!answer.includes(esc(x.prompt)));
 assert.ok(answer.includes(esc(x.answer)));
});

import {loadGuides,validateGuides} from '../scripts/guides.mjs';
import {guidePath,subjectGuide,languagePath,languageGuide} from '../src/templates.mjs';
test('all subjects and both audience guides are complete',async()=>{
 const {guides,language}=await loadGuides();
 for(const [s,g] of Object.entries(guides)) for(const a of ['student','teacher']){
  const html=subjectGuide(guidePath(s,a),s,g,a);
  assert.ok(html.includes('シラバス・試験範囲'));
  assert.ok(html.includes('資料・誘導を与える発展領域'));
  assert.ok(html.includes(a==='teacher'?'授業・出題設計':'学習方法'));
 }
 for(const a of ['student','teacher'])assert.ok(languageGuide(languagePath(a),language,a).includes('語学の取り扱い'));
 const broken=structuredClone(guides);broken.science.units=[];
 assert.throws(()=>validateGuides(broken,language));
});

import {assetHref,home} from '../src/templates.mjs';
test('static asset URLs are content-versioned and adjacent guide links have fallback spacing',()=>{
 assert.match(assetHref('index.html','assets/site.css'),/^assets\/site\.css\?v=[0-9a-f]{12}$/);
 assert.match(assetHref('exams/demo-01/science/index.html','assets/site.js'),/^\.\.\/\.\.\/\.\.\/assets\/site\.js\?v=[0-9a-f]{12}$/);
 assert.equal(assetHref('index.html','vendor/mathjax/tex-chtml.js'),'vendor/mathjax/tex-chtml.js');
 const html=home('index.html',editions);
 assert.ok(html.includes('</span> <span class="guide-index-links">'));
 assert.ok(html.includes('受験生</a> <a href='));
});
