import path from 'node:path';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {subjects} from '../scripts/content.mjs';
export const esc = v => String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const href = (from,to) => {
  const rel=path.posix.relative(path.posix.dirname(from),to);
  return rel || path.posix.basename(to);
};
export const link=(from,to,label,cls='')=>'<a'+(cls?' class="'+esc(cls)+'"':'')+' href="'+esc(href(from,to))+'">'+esc(label)+'</a>';
export const editionPath=e=>'exams/'+e.id+'/index.html';
export const examPath=(e,s,mode='learn')=>'exams/'+e.id+'/'+s+'/'+({learn:'index',exam:'exam',answers:'answers'}[mode])+'.html';
export const subjectPath=s=>'subjects/'+s+'/index.html';
export const guidePath=(s,a)=>'subjects/'+s+'/'+a+'.html';
export const languagePath=a=>'language/'+a+'.html';
const assetVersions=Object.fromEntries(['site.css','site.js','mathjax-config.js'].map(name=>['assets/'+name,createHash('sha256').update(readFileSync(new URL('assets/'+name,import.meta.url))).digest('hex').slice(0,12)]));
export const assetHref=(route,p)=>href(route,p)+(assetVersions[p]?'?v='+assetVersions[p]:'');
const notice='<p class="notice">非公式の架空試験・教材です。実際の大学入学共通テストとは無関係です。</p>';
export function page(route,title,body,{math=false,toc=false}={}){
  const asset=p=>esc(assetHref(route,p));
  return '<!doctype html>\n<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+esc(title)+' | 共通テスト試案</title><link rel="stylesheet" href="'+asset('assets/site.css')+'"><script defer src="'+asset('assets/site.js')+'"></script>'+(math?'<script defer src="'+asset('assets/mathjax-config.js')+'"></script><script defer src="'+asset('vendor/mathjax/tex-chtml.js')+'"></script>':'')+'</head><body'+(toc?' class="with-toc"':'')+'><a class="skip" href="#main">本文へ</a><header class="site-header"><div class="wrap">'+link(route,'index.html','共通テスト試案','brand')+'<nav aria-label="科目一覧">'+Object.entries(subjects).map(([s,n])=>link(route,subjectPath(s),n)).join(' ')+' '+link(route,languagePath('student'),'語学')+'</nav></div></header><main id="main" class="wrap">'+body+'</main><footer class="wrap site-footer">'+notice+'</footer></body></html>\n';
}
const card=(from,to,title,desc)=>'<article class="card"><h2>'+link(from,to,title)+'</h2><p>'+esc(desc)+'</p></article>';
const compactGuideRow=(route,name,student,teacher,subject)=>'<li class="guide-index-row"><span class="guide-index-name">'+(subject?link(route,subjectPath(subject),name):esc(name))+'</span> <span class="guide-index-links"><a href="'+esc(href(route,student))+'" aria-label="'+esc(name+'の受験生向け')+'">受験生</a> <a href="'+esc(href(route,teacher))+'" aria-label="'+esc(name+'の教員向け')+'">教員</a></span></li>';
export function home(route,editions){
 const examList='<ul class="exam-index">'+editions.map(e=>'<li><h3>'+link(route,editionPath(e),e.title)+'</h3><p class="meta">テーマ：'+esc(e.theme)+(e.status==='sample'?' ／ 動作確認用':'')+'</p><p>'+esc(e.description)+'</p><ul class="exam-subject-links" aria-label="'+esc(e.title+'の科目')+'">'+Object.entries(subjects).map(([s,n])=>'<li>'+link(route,examPath(e,s),n)+'</li>').join('')+'</ul></li>').join('')+'</ul>';
 const guides='<ul class="guide-index">'+Object.entries(subjects).map(([s,n])=>compactGuideRow(route,n,guidePath(s,'student'),guidePath(s,'teacher'),s)).join('')+compactGuideRow(route,'語学',languagePath('student'),languagePath('teacher'))+'</ul>';
 return page(route,'トップ','<section class="hero home-intro"><p class="eyebrow">DRAFT PROPOSAL</p><h1>共通テスト試案</h1><p class="lead">世界を理解し、考え、表現し、社会を問う。</p><p>科学・理性・文化・人間の4科目、全問記述式の試験構想です。資料を読み、根拠を示して解答する力を重視します。</p><p class="meta home-disclaimer">非公式の架空試験・教材です。実際の大学入学共通テストとは無関係です。</p></section><div class="home-layout"><section class="home-primary" aria-labelledby="exam-index-title"><h2 id="exam-index-title">年度・試験一覧</h2>'+examList+'<section class="home-method"><h3>試験方式（構想）</h3><p>各科目300分・全問記述式。科学の配点は他科目の2倍を想定しています。動作確認版は短いサンプルです。</p></section></section><aside class="home-secondary" aria-labelledby="guide-index-title"><h2 id="guide-index-title">科目案内</h2><p class="meta">コンセプト・シラバス・試験範囲、語学方針</p>'+guides+'</aside></div>');
}
export function editionPage(route,e){
 return page(route,e.title,'<p class="eyebrow">年度・試験一覧</p><h1>'+esc(e.title)+'</h1><p class="lead">テーマ：'+esc(e.theme)+'</p><p>'+esc(e.description)+'</p><div class="cards">'+Object.entries(e.exams).map(([s,x])=>card(route,examPath(e,s),subjects[s]+' — '+x.title,x.minutes+'分・'+x.points+'点')).join('')+'</div>');
}
export function subjectPage(route,s,editions,g){
 return page(route,subjects[s],'<p class="eyebrow">科目別一覧</p><h1>'+esc(subjects[s])+'</h1><p class="lead">'+esc(g.concept)+'</p><h2>問題・想定解答</h2><ul class="exam-index">'+editions.map(e=>'<li><h3>'+link(route,examPath(e,s),e.title+' — '+e.exams[s].title)+'</h3><p class="meta">'+esc(e.theme)+' / '+e.exams[s].minutes+'分</p></li>').join('')+'</ul><section class="subject-guide-links"><h2>科目案内</h2><p>'+esc(g.intro)+'</p>'+audienceLinks(route,guidePath(s,'student'),guidePath(s,'teacher'))+'</section>');
}
function sourceHtml(route,g,s){
 const id='source-'+g.id+'-'+s.id;
 return '<section class="source" id="'+esc(id)+'"><h3>資料 '+esc(s.id)+'　'+esc(s.title)+'</h3><p>'+esc(s.text)+'</p>'+(s.figure?'<figure><img src="'+esc(href(route,'assets/'+s.figure.file))+'" alt="'+esc(s.figure.alt)+'"><figcaption>'+esc(s.figure.caption)+'</figcaption></figure>':'')+'<p class="meta">'+esc(s.note)+' ／ '+esc(s.creator)+' ／ '+esc(s.usage)+' ／ 確認日 '+esc(s.checked)+(s.publication?' ／ '+esc(s.publication):'')+(s.location?' ／ '+esc(s.location):'')+(s.url?' ／ <a href="'+esc(s.url)+'">出典</a>':'')+'</p></section>';
}
const rubricHtml=q=>'<div class="table-scroll" tabindex="0" role="region" aria-label="採点基準表"><table><caption>採点基準（'+q.points+'点）</caption><thead><tr><th scope="col">評価要素</th><th scope="col">満点</th><th scope="col">部分点</th><th scope="col">0点</th></tr></thead><tbody>'+q.rubric.map(r=>'<tr><td>'+esc(r.criterion)+'</td><td>'+r.points+'</td><td>'+esc(r.partial)+'</td><td>'+esc(r.zero)+'</td></tr>').join('')+'</tbody></table></div>';
const sections=q=>[['想定解答','<p>'+esc(q.answer)+'</p>'],['詳細解説','<p>'+esc(q.explanation)+'</p>'],['採点基準・部分点',rubricHtml(q)],['別解・注意点','<p>'+esc(q.alternatives)+'</p>']];
function answerHtml(q,mode){
 return '<section class="answer-block" aria-label="問'+esc(q.id)+'の解答">'+sections(q).map(([title,html])=>mode==='learn'?'<details class="answer"><summary>'+title+'</summary><div class="answer-body">'+html+'</div></details>':'<section class="answer-body"><h3>'+title+'</h3>'+html+'</section>').join('')+'</section>';
}
export function examPage(route,e,s,mode){
 const x=e.exams[s], label={learn:'学習モード',exam:'試験モード',answers:'解答冊子'}[mode];
 const modes=Object.entries({learn:'学習',exam:'問題冊子',answers:'解答冊子'}).map(([key,n])=>key===mode?'<span aria-current="page">'+n+'</span>':link(route,examPath(e,s,key),n)).join(' ');
 const head='<p class="print-notice">共通テスト試案 — 非公式の架空試験・教材</p><p class="breadcrumb">'+link(route,editionPath(e),e.title)+' / '+esc(subjects[s])+'</p><p class="eyebrow">'+label+'</p><h1>'+esc(subjects[s])+' — '+esc(x.title)+'</h1><p class="meta">'+x.minutes+'分・'+x.points+'点'+(x.status==='sample'?' ／ 動作確認用（本試験ではありません）':'')+'</p><nav class="modes" aria-label="閲覧モード">'+modes+' <button type="button" data-print>印刷</button></nav>';
 const controls=mode==='learn'?'<div class="controls"><button type="button" data-expand>解答を全開</button> <button type="button" data-collapse>解答を全閉</button></div>':'';
 const toc=tocHtml('大問目次',x.groups.map(g=>['group-'+g.id,'大問'+g.id+'　'+g.title,g.questions.map(q=>['q-'+q.id,'問'+q.id])]));
 const groups=x.groups.map(g=>'<article class="group card" tabindex="-1" id="group-'+esc(g.id)+'"><h2>大問'+esc(g.id)+'　'+esc(g.title)+'</h2>'+(mode!=='answers'?'<p>'+esc(g.intro)+'</p>'+g.sources.map(s=>sourceHtml(route,g,s)).join(''):'')+g.questions.map(q=>'<section class="question" tabindex="-1" id="q-'+esc(q.id)+'"><h3>問'+esc(q.id)+' <span class="meta">'+q.points+'点・'+q.minutes+'分</span></h3>'+(mode!=='answers'?'<p class="prompt">'+esc(q.prompt)+'</p><p class="meta">参照資料：'+q.sourceIds.map(id=>'<a href="#source-'+esc(g.id)+'-'+esc(id)+'">'+esc(id)+'</a>').join('、')+'</p>':'')+(mode!=='exam'?answerHtml(q,mode):'')+'</section>').join('')+'</article>').join('');
 return page(route,subjects[s]+' '+label,head+controls+reading(toc,groups),{math:true,toc:true});
}

const audienceLinks=(route,student,teacher)=>'<div class="guide-links">'+link(route,student,'受験生向け','guide-link')+' '+link(route,teacher,'教員向け','guide-link')+'</div>';
const bullets=items=>'<ul class="guide-list">'+items.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>';
const section=(id,title,body)=>'<section class="card guide-section" tabindex="-1" id="'+id+'"><h2>'+title+'</h2>'+body+'</section>';
const tocItems=(items,nested=false)=>'<ul class="'+(nested?'toc-sublist':'toc-list')+'">'+items.map(([id,title,children])=>'<li><a href="#'+esc(id)+'">'+esc(title)+'</a>'+(children?.length?tocItems(children,true):'')+'</li>').join('')+'</ul>';
const tocHtml=(label,items)=>'<details class="toc" open><summary>目次</summary><nav aria-label="'+esc(label)+'">'+tocItems(items)+'</nav></details>';
const guideToc=items=>tocHtml('案内の目次',items);
const reading=(toc,body)=>'<div class="reading-layout">'+toc+'<div class="reading-content">'+body+'</div></div>';
const switcher=(route,student,teacher,a)=>'<nav class="modes guide-switch" aria-label="対象読者">'+(a==='student'?'<span aria-current="page">受験生向け</span>':link(route,student,'受験生向け'))+' '+(a==='teacher'?'<span aria-current="page">教員向け</span>':link(route,teacher,'教員向け'))+' <button type="button" data-print>印刷</button></nav>';
const scopeNote='<p class="notice">出題範囲は試案です。すべての分野が毎年度出題されるわけではありません。基礎事項は事前の学習を想定し、専門的・未習の発展事項は必要な資料や定義を提示します。現行の大学入学共通テストの公式範囲ではありません。</p>';
export function subjectGuide(route,s,g,a){
 const teacher=a==='teacher', who=teacher?'教員向け':'受験生向け';
 const units='<div class="guide-units">'+g.units.map((u,i)=>'<article class="guide-unit" tabindex="-1" id="unit-'+(i+1)+'"><h3>'+String(i+1).padStart(2,'0')+'　'+esc(u.title)+'</h3><dl><dt>事前に学習する基礎</dt><dd>'+esc(u.base)+'</dd><dt>資料・誘導を与える発展領域</dt><dd>'+esc(u.extension)+'</dd><dt>'+ (teacher?'授業・評価活動':'できるようになりたいこと')+'</dt><dd>'+esc(u.activity)+'</dd></dl></article>').join('')+'</div>';
 const assess='<dl class="guide-assessment">'+g.assessment.map(x=>'<dt>'+esc(x.criterion)+'</dt><dd>'+esc(x.evidence)+'</dd>').join('')+'</dl>';
 const nav=[['concept','科目のコンセプト'],['goals','到達目標'],['scope','シラバス・試験範囲',g.units.map((u,i)=>['unit-'+(i+1),String(i+1).padStart(2,'0')+'　'+u.title])],[teacher?'teaching':'study',teacher?'授業・出題設計':'学習方法'],['assessment',teacher?'採点・評価基準':'試験で評価する力'],['examples','テーマ・出題例'],['language','語学の取り扱い']];
 const body='<p class="print-notice">共通テスト試案 — 非公式の架空試験・教材</p><p class="breadcrumb">'+link(route,subjectPath(s),subjects[s])+' / '+who+'</p><p class="eyebrow">SUBJECT GUIDE / '+who+'</p><h1>'+subjects[s]+' — '+who+'</h1><p class="lead">'+esc(g.concept)+'</p><p class="meta">試案 v0.1 ｜ 300分・全問記述式 ｜ 配点比 '+(s==='science'?'2':'1')+'</p>'+switcher(route,guidePath(s,'student'),guidePath(s,'teacher'),a)+reading(guideToc(nav),section('concept','科目のコンセプト','<p>'+esc(g.intro)+'</p>')+section('goals','到達目標',bullets(g.goals))+section('scope','シラバス・試験範囲',scopeNote+units)+section(teacher?'teaching':'study',teacher?'授業・出題設計':'学習方法',bullets(teacher?g.teaching:g.study))+section('assessment',teacher?'採点・評価基準':'試験で評価する力',assess+'<p>配点は設問ごとに定めます。妥当な別解と部分点を認めます。</p>'+(teacher?'<h3>避けるべき出題・評価</h3>'+bullets(g.avoid)+'<h3>実施前の検証</h3><p>資料の正確さ、専門的前提の提示、300分の時間配分、答案量、複数の試解・採点結果を確認する。例示した領域を毎年度すべて網羅する必要はない。</p>':''))+section('examples','テーマ・出題例','<p class="meta">以下は候補であり、出題年度を予告するものではありません。</p>'+bullets(g.examples))+section('language','語学の取り扱い','<p>日本語を基本とし、英文資料や英語解答を用いる場合があります。'+link(route,languagePath(a),'語学方針（'+who+'）')+'</p>')+'<p>'+link(route,subjectPath(s),'科目一覧・問題へ戻る')+'</p>');
 return page(route,subjects[s]+' '+who,body,{toc:true});
}
export function languageGuide(route,l,a){
 const teacher=a==='teacher',who=teacher?'教員向け':'受験生向け';
 const rows=l[a].map(([title,desc],i)=>'<article class="guide-unit" tabindex="-1" id="unit-'+(i+1)+'"><h3>'+esc(title)+'</h3><p>'+esc(desc)+'</p></article>').join('');
 return page(route,'語学 '+who,'<p class="print-notice">共通テスト試案 — 非公式の架空試験・教材</p><p class="eyebrow">LANGUAGE POLICY / '+who+'</p><h1>語学の取り扱い — '+who+'</h1><p class="lead">'+esc(l.concept)+'</p><p class="meta">試案 v0.1 ｜ 全科目共通方針</p>'+switcher(route,languagePath('student'),languagePath('teacher'),a) +reading(guideToc([['concept','基本方針'],['scope',teacher?'設計・指導・採点':'学習範囲・解答方法',l[a].map(([title],i)=>['unit-'+(i+1),title])],['examples','各科目での扱い']]),section('concept','基本方針','<p>'+esc(l.intro)+'</p>')+section('scope',teacher?'設計・指導・採点':'学習範囲・解答方法',rows)+section('examples','各科目での扱い','<dl class="guide-assessment">'+Object.entries(subjects).map(([s,n])=>'<dt>'+link(route,guidePath(s,a),n)+'</dt><dd>'+esc(l.examples[s])+'</dd>').join('')+'</dl>')),{toc:true});
}
