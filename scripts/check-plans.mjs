import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const root = fileURLToPath(new URL('../', import.meta.url));
const tasks = JSON.parse(readFileSync(join(root,'plan/tasks.json'),'utf8'));
const dirs = ['plan','plan_progress','plan_done'];
const states = ['未着手','作業中','完了'];
assert.ok(Array.isArray(tasks) && tasks.length > 0,'empty task ledger');
const byId = new Map();
for (const t of tasks) {
  assert.match(t.id,/^[A-Z][A-Z0-9-]+$/);
  assert.ok(!byId.has(t.id),'duplicate ID: '+t.id);
  for (const key of ['kind','title','asset','detail']) assert.ok(typeof t[key]==='string' && t[key].trim(),t.id+': '+key);
  assert.ok(Array.isArray(t.dependencies) && new Set(t.dependencies).size===t.dependencies.length,t.id+': dependencies');
  byId.set(t.id,t);
}
const visiting = new Set(), visited = new Set();
function visit(id) {
  assert.ok(byId.has(id),'unknown dependency: '+id);
  assert.ok(!visiting.has(id),'dependency cycle: '+id);
  if (visited.has(id)) return;
  visiting.add(id);
  for (const dep of byId.get(id).dependencies) visit(dep);
  visiting.delete(id); visited.add(id);
}
for (const id of byId.keys()) visit(id);
const location = new Map(), owners = new Set();
for (const [i,dir] of dirs.entries()) {
  for (const name of readdirSync(join(root,dir))) {
    if (!name.endsWith('.md') || name==='README.md' || (dir==='plan' && name==='candidates.md')) continue;
    const id = name.slice(0,-3);
    assert.ok(byId.has(id),'unregistered plan: '+dir+'/'+name);
    assert.ok(!location.has(id),'duplicate plan file: '+id);
    const md = readFileSync(join(root,dir,name),'utf8');
    assert.ok(md.startsWith('# '+id+' '),'title ID: '+id);
    assert.ok(md.split(/\r?\n/).includes('状態: '+states[i]) || (i===2 && md.split(/\r?\n/).includes('状態: 完了（マージで確定）')),'state mismatch: '+id);
    if (i===1) {
      const owner = md.match(/^担当:\s*(\S[^\r\n]*)$/m)?.[1]?.trim();
      assert.ok(owner && !owners.has(owner),'missing/duplicate active owner: '+id);
      owners.add(owner);
      assert.match(md,/^着手: +\S.+$/m,id+': missing start');
    }
    if (i===2) assert.match(md,/^PR: .*#\d+/m,id+': missing PR');
    location.set(id,i);
  }
}
for (const t of tasks) {
  assert.ok(location.has(t.id),'missing plan file: '+t.id);
  if (location.get(t.id)>0) for (const d of t.dependencies) assert.equal(location.get(d),2,t.id+': dependency not done: '+d);
}
const done=tasks.filter(t=>location.get(t.id)===2).length;
const active=tasks.filter(t=>location.get(t.id)===1).map(t=>t.id);
const ready=tasks.filter(t=>location.get(t.id)===0 && t.dependencies.every(d=>location.get(d)===2)).map(t=>t.id);
console.log('PASS: plan ledger; '+done+'/'+tasks.length+' ('+(100*done/tasks.length).toFixed(1)+'%); active: '+(active.join(', ')||'none')+'; ready: '+(ready.join(', ')||'none'));
