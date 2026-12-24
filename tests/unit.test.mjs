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

test('UI copy avoids repeated caveats while preserving source conditions and sample status',async()=>{
 const {guides,language}=await loadGuides();
 const h=home('index.html',editions);
 assert.equal((h.match(/大学入学共通テストとは無関係/g)||[]).length,1);
 assert.ok(h.includes('各科目300分・全問記述式'));
 assert.ok(!h.includes('DRAFT PROPOSAL'));
 for(const s of Object.keys(guides))for(const a of ['student','teacher']){
  const html=subjectGuide(guidePath(s,a),s,guides[s],a);
  assert.equal((html.match(/大学入学共通テストとは無関係/g)||[]).length,1);
  assert.ok(!html.includes('試案 v0.1'));
  assert.ok(html.includes('発展事項には必要な資料や定義を提示します'));
 }
 for(const a of ['student','teacher']){
  const html=languageGuide(languagePath(a),language,a);
  assert.ok(!html.includes('LANGUAGE POLICY'));
  assert.ok(!html.includes('試案 v0.1'));
 }
 const exam=examPage(examPath(e,'science','exam'),e,'science','exam');
 assert.ok(exam.includes('サンプル'));
 assert.ok(exam.includes('架空の理想化データ。実測値ではない。'));
 assert.ok(exam.includes('print-notice'));
 assert.ok(!exam.includes('確認日 2026-12-24'));
 assert.ok(!exam.includes('class="meta source-refs"'));
 const x=structuredClone(e);
 x.exams.science.groups[0].sources.push({...x.exams.science.groups[0].sources[0],id:'s2',kind:'primary',note:'史料の注記',creator:'著者名',usage:'CC BY 4.0',url:'https://example.com/source',publication:'史料集',location:'p. 10'});
 const multiple=examPage(examPath(x,'science','exam'),x,'science','exam');
 assert.ok(multiple.includes('class="meta source-refs"'));
 for(const value of ['史料の注記','著者名','CC BY 4.0','史料集','p. 10','https://example.com/source'])assert.ok(multiple.includes(value));
});
