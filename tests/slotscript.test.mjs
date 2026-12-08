import {test} from 'node:test';import assert from 'node:assert/strict';
import {compile,parse,solve,toCsv} from '../src/slotscript.mjs';import {examples} from '../src/examples.mjs';
test('residual reassignment beats first-fit without violating preferences',()=>{
 const {plan}=compile(examples.bottleneck);assert.equal(plan.metrics.scheduled,2);assert.equal(plan.baseline.scheduled,1);
 assert.equal(plan.assignments.find(a=>a.request==='Flexible student').slot,'09:30');
});
test('unknown references and duplicate identifiers fail at their source line',()=>{
 assert.throws(()=>parse('EVENT "X"\nSLOT "9" CAPACITY 1\nREQUEST "A" PREFERS "10"'),e=>e.line===3&&e.message.includes('Unknown slot'));
 assert.throws(()=>parse('EVENT "X"\nSLOT "9" CAPACITY 1\nSLOT "9" CAPACITY 1\nREQUEST "A" PREFERS "9"'),/Duplicate slot/);
 assert.throws(()=>parse(examples.bottleneck+'\nREQUEST "Flexible student" PREFERS "09:00"'),/Duplicate request/);
});
test('capacity limits, invalid syntax, controls and repeated preferences rejected',()=>{
 for(const bad of [examples.bottleneck.replace('CAPACITY 1','CAPACITY 0'), examples.bottleneck.replace('CAPACITY 1','CAPACITY 21'),examples.bottleneck+'\nRUN javascript',examples.bottleneck.replace('"Flexible student"','"\\u0000"'),examples.bottleneck.replace('"09:00", "09:30"','"09:00", "09:00"')])assert.throws(()=>parse(bad));
});
test('all examples satisfy capacity, unique assignments and allowed preferences',()=>{
 for(const source of Object.values(examples)){const {ast,plan}=compile(source);assert.equal(new Set(plan.assignments.map(a=>a.request)).size,plan.metrics.scheduled);
 for(const a of plan.assignments)assert.ok(ast.requests.find(r=>r.id===a.request).preferences.includes(a.slot));
 for(const slot of plan.slots)assert.ok(slot.assigned.length<=slot.capacity);
 assert.equal(plan.waiting.length+plan.assignments.length,ast.requests.length);}
});
test('solver cardinality and preference cost agree with exhaustive oracle on small graphs',()=>{
 function oracle(ast,i=0,used={},n=0,cost=0){if(i===ast.requests.length)return {n,cost};let best=oracle(ast,i+1,used,n,cost);ast.requests[i].preferences.forEach((id,k)=>{if((used[id]||0)<ast.slots.find(s=>s.id===id).capacity){const r=oracle(ast,i+1,{...used,[id]:(used[id]||0)+1},n+1,cost+k);if(r.n>best.n||r.n===best.n&&r.cost<best.cost)best=r;}});return best;}
 for(let seed=1;seed<=40;seed++){const ast={event:'Oracle',slots:[{id:'A',capacity:1},{id:'B',capacity:1+(seed%2)},{id:'C',capacity:1}],requests:Array.from({length:5},(_,i)=>({id:`R${i}`,preferences:['A','B','C'].filter((_,j)=>(seed*7+i*3+j*5)%4!==0)}))};const p=solve(ast),o=oracle(ast);assert.equal(p.metrics.scheduled,o.n);assert.equal(p.metrics.totalPreferenceRank,o.cost);}
});
test('adding seats cannot reduce access; exports quote content and are deterministic',()=>{
 const a=compile(examples.tutoring);const b=solve({...a.ast,slots:a.ast.slots.map(s=>({...s,capacity:s.capacity+1}))});assert.ok(b.metrics.scheduled>=a.plan.metrics.scheduled);
 assert.deepEqual(compile(examples.tutoring).plan,a.plan);assert.ok(toCsv(a.plan).startsWith('"Alias","Slot","Preference","Status"'));
 const special=compile('EVENT "CSV"\nSLOT "9" CAPACITY 1\nREQUEST "A, B" PREFERS "9"');assert.ok(toCsv(special.plan).includes('"A, B"'));
});
