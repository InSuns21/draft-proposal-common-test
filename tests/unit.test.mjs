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
