import path from 'node:path';
import {subjects} from '../scripts/content.mjs';
export const esc = v => String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const href = (from,to) => {
  const rel=path.posix.relative(path.posix.dirname(from),to);
  return rel || path.posix.basename(to);
};
const link=(from,to,label,cls='')=>'<a'+(cls?' class="'+esc(cls)+'"':'')+' href="'+esc(href(from,to))+'">'+esc(label)+'</a>';
export const editionPath=e=>'exams/'+e.id+'/index.html';
export const examPath=(e,s,mode='learn')=>'exams/'+e.id+'/'+s+'/'+({learn:'index',exam:'exam',answers:'answers'}[mode])+'.html';
export const subjectPath=s=>'subjects/'+s+'/index.html';
const notice='<p class="notice">非公式の架空試験・教材です。実際の大学入学共通テストとは無関係です。</p>';
export function page(route,title,body,{math=false}={}){
  const asset=p=>esc(href(route,p));
  return '<!doctype html>\n<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+esc(title)+' | 共通テスト試案</title><link rel="stylesheet" href="'+asset('assets/site.css')+'"><script defer src="'+asset('assets/site.js')+'"></script>'+(math?'<script defer src="'+asset('assets/mathjax-config.js')+'"></script><script defer src="'+asset('vendor/mathjax/tex-chtml.js')+'"></script>':'')+'</head><body><a class="skip" href="#main">本文へ</a><header class="site-header"><div class="wrap">'+link(route,'index.html','共通テスト試案','brand')+'<nav aria-label="科目一覧">'+Object.entries(subjects).map(([s,n])=>link(route,subjectPath(s),n)).join('')+'</nav></div></header><main id="main" class="wrap">'+body+'</main><footer class="wrap site-footer">'+notice+'</footer></body></html>\n';
}
const card=(from,to,title,desc)=>'<article class="card"><h2>'+link(from,to,title)+'</h2><p>'+esc(desc)+'</p></article>';
export function home(route,editions){
 return page(route,'トップ','<section class="hero"><p class="eyebrow">DRAFT PROPOSAL</p><h1>共通テスト試案</h1><p class="lead">世界を理解し、考え、表現し、社会を問う。</p>'+notice+'<p>科学・理性・文化・人間の4科目、全問記述式の試験構想。資料を読み、根拠を示して解答する力を重視します。</p></section><h2>年度・試験一覧</h2><div class="cards">'+editions.map(e=>card(route,editionPath(e),e.title,e.theme+' — '+e.description)).join('')+'</div><h2>科目別に探す</h2><div class="cards">'+Object.entries(subjects).map(([s,n])=>card(route,subjectPath(s),n,{science:'観測・数理・科学的推論',reason:'概念・論証・反論',culture:'作品・表現・解釈',human:'歴史・制度・社会'}[s])).join('')+'</div><section class="card"><h2>試験方式（構想）</h2><p>各科目300分・全問記述式。科学の配点は他科目の2倍を想定しています。動作確認版は短いサンプルです。</p></section>');
}
export function editionPage(route,e){
 return page(route,e.title,'<p class="eyebrow">年度・試験一覧</p><h1>'+esc(e.title)+'</h1><p class="lead">テーマ：'+esc(e.theme)+'</p><p>'+esc(e.description)+'</p><div class="cards">'+Object.entries(e.exams).map(([s,x])=>card(route,examPath(e,s),subjects[s]+' — '+x.title,x.minutes+'分・'+x.points+'点')).join('')+'</div>');
}
export function subjectPage(route,s,editions){
 return page(route,subjects[s],'<p class="eyebrow">科目別一覧</p><h1>'+esc(subjects[s])+'</h1><div class="cards">'+editions.map(e=>card(route,examPath(e,s),e.title+' — '+e.exams[s].title,e.theme+' / '+e.exams[s].minutes+'分')).join('')+'</div>');
}
function sourceHtml(route,g,s){
 const id='source-'+g.id+'-'+s.id;
 return '<section class="source" id="'+esc(id)+'"><h3>資料 '+esc(s.id)+'　'+esc(s.title)+'</h3><p>'+esc(s.text)+'</p>'+(s.figure?'<figure><img src="'+esc(href(route,'assets/'+s.figure.file))+'" alt="'+esc(s.figure.alt)+'"><figcaption>'+esc(s.figure.caption)+'</figcaption></figure>':'')+'<p class="meta">'+esc(s.note)+' ／ '+esc(s.creator)+' ／ '+esc(s.usage)+' ／ 確認日 '+esc(s.checked)+(s.publication?' ／ '+esc(s.publication):'')+(s.location?' ／ '+esc(s.location):'')+(s.url?' ／ <a href="'+esc(s.url)+'">出典</a>':'')+'</p></section>';
}
const rubricHtml=q=>'<table><caption>採点基準（'+q.points+'点）</caption><thead><tr><th scope="col">評価要素</th><th scope="col">満点</th><th scope="col">部分点</th><th scope="col">0点</th></tr></thead><tbody>'+q.rubric.map(r=>'<tr><td>'+esc(r.criterion)+'</td><td>'+r.points+'</td><td>'+esc(r.partial)+'</td><td>'+esc(r.zero)+'</td></tr>').join('')+'</tbody></table>';
const sections=q=>[['想定解答','<p>'+esc(q.answer)+'</p>'],['詳細解説','<p>'+esc(q.explanation)+'</p>'],['採点基準・部分点',rubricHtml(q)],['別解・注意点','<p>'+esc(q.alternatives)+'</p>']];
function answerHtml(q,mode){
 return '<section class="answer-block" aria-label="問'+esc(q.id)+'の解答">'+sections(q).map(([title,html])=>mode==='learn'?'<details class="answer"><summary>'+title+'</summary><div class="answer-body">'+html+'</div></details>':'<section class="answer-body"><h3>'+title+'</h3>'+html+'</section>').join('')+'</section>';
}
export function examPage(route,e,s,mode){
 const x=e.exams[s], label={learn:'学習モード',exam:'試験モード',answers:'解答冊子'}[mode];
 const modes=Object.entries({learn:'学習',exam:'問題冊子',answers:'解答冊子'}).map(([key,n])=>key===mode?'<span aria-current="page">'+n+'</span>':link(route,examPath(e,s,key),n)).join('');
 const head='<p class="print-notice">共通テスト試案 — 非公式の架空試験・教材</p><p class="breadcrumb">'+link(route,editionPath(e),e.title)+' / '+esc(subjects[s])+'</p><p class="eyebrow">'+label+'</p><h1>'+esc(subjects[s])+' — '+esc(x.title)+'</h1><p class="meta">'+x.minutes+'分・'+x.points+'点'+(x.status==='sample'?' ／ 動作確認用（本試験ではありません）':'')+'</p><nav class="modes" aria-label="閲覧モード">'+modes+'<button type="button" data-print>印刷</button></nav>';
 const controls=mode==='learn'?'<div class="controls"><button type="button" data-expand>解答を全開</button><button type="button" data-collapse>解答を全閉</button></div>':'';
 const toc='<nav class="toc" aria-label="大問目次"><h2>目次</h2>'+x.groups.map(g=>'<a href="#group-'+esc(g.id)+'">大問'+esc(g.id)+'　'+esc(g.title)+'</a>').join('')+'</nav>';
 const groups=x.groups.map(g=>'<article class="group card" id="group-'+esc(g.id)+'"><h2>大問'+esc(g.id)+'　'+esc(g.title)+'</h2>'+(mode!=='answers'?'<p>'+esc(g.intro)+'</p>'+g.sources.map(s=>sourceHtml(route,g,s)).join(''):'')+g.questions.map(q=>'<section class="question" id="q-'+esc(q.id)+'"><h3>問'+esc(q.id)+' <span class="meta">'+q.points+'点・'+q.minutes+'分</span></h3>'+(mode!=='answers'?'<p class="prompt">'+esc(q.prompt)+'</p><p class="meta">参照資料：'+q.sourceIds.map(id=>'<a href="#source-'+esc(g.id)+'-'+esc(id)+'">'+esc(id)+'</a>').join('、')+'</p>':'')+(mode!=='exam'?answerHtml(q,mode):'')+'</section>').join('')+'</article>').join('');
 return page(route,subjects[s]+' '+label,head+controls+toc+groups,{math:true});
}
