import {compile,toCsv} from './slotscript.mjs';import {examples} from './examples.mjs';
const $=id=>document.getElementById(id),source=$('source');let result=null;
function el(tag,text,className){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(className)e.className=className;return e;}
function tab(name){document.querySelectorAll('[data-panel]').forEach(p=>p.hidden=p.dataset.panel!==name);document.querySelectorAll('[data-tab]').forEach(b=>{const active=b.dataset.tab===name;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active));});}
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>tab(b.dataset.tab)));
function download(name,text,type){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([text],{type}));a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
function stale(){result=null;$('run-state').textContent='Source changed — run again';for(const id of ['csv','json','add-seat','print'])$(id).disabled=true;try{localStorage.setItem('fairslot-source',source.value);}catch{$('save-state').textContent='Browser storage unavailable. Use Save SlotScript to keep a copy.';}}
function run(){try{
 const next=compile(source.value);result=next;$('error').hidden=true;const p=result.plan;
 $('event-name').textContent=p.event;$('scheduled').textContent=p.metrics.scheduled;$('waiting').textContent=p.metrics.waiting;$('utilization').textContent=p.metrics.utilization+'%';
 const gain=p.metrics.scheduled-p.baseline.scheduled;$('comparison').textContent=gain>0?`${gain} more appointment${gain===1?'':'s'} than first-fit on this input. Flexible requests move so constrained requests can fit.`:`Maximum matching serves ${p.metrics.scheduled} of ${result.ast.requests.length} requests. First-fit also serves ${p.baseline.scheduled} on this input.`;
 $('board').replaceChildren();for(const s of p.slots){const card=el('article',undefined,'slot'),head=el('div',undefined,'slot-head');head.append(el('h5',s.id),el('span',`${s.assigned.length} / ${s.capacity} seats`));card.append(head);const people=el('div',undefined,'people');for(const a of s.assigned){const person=el('span',a.request,'person');person.append(el('small',`choice ${a.rank+1}`));people.append(person);}if(!s.assigned.length)people.append(el('span','Capacity available','empty'));card.append(people);$('board').append(card);}
 $('waitlist').replaceChildren();if(p.waiting.length){const box=el('section',undefined,'waitlist');box.append(el('h4',`${p.waiting.length} on the waitlist`),el('p','No extra assignment fits the current capacities and preferences. Try more seats or different availability.'));const ul=el('ul');p.waiting.forEach(w=>ul.append(el('li',`${w.request} · ${w.preferences.join(', ')}`)));box.append(ul);$('waitlist').append(box);}
 $('ast-summary').textContent=`Current program: ${result.ast.slots.length} slot declarations, ${result.ast.requests.length} request declarations. ${p.metrics.firstChoices} scheduled requests received their first choice.`;
 $('run-state').textContent='Compiled successfully';for(const id of ['csv','json','add-seat','print'])$(id).disabled=false;
 try{localStorage.setItem('fairslot-source',source.value);}catch{}
 }catch(e){result=null;$('error').textContent=`Line ${e.line||1}: ${e.message}`;$('error').hidden=false;$('run-state').textContent='Compilation failed — previous plan is out of date';for(const id of ['csv','json','add-seat','print'])$(id).disabled=true;}}
source.addEventListener('input',stale);$('run').addEventListener('click',run);source.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();run();}});
$('example').addEventListener('change',()=>{source.value=examples[$('example').value];run();});$('reset').addEventListener('click',()=>{source.value=examples[$('example').value];run();});
$('try-matching').addEventListener('click',()=>{$('example').value='bottleneck';source.value=examples.bottleneck;run();tab('planner');$('planner').scrollIntoView({behavior:'smooth'});});
$('add-seat').addEventListener('click',()=>{if(!result)return;source.value=source.value.replace(/(\bCAPACITY\s+)(\d+)/gi,(_,a,b)=>a+Math.min(20,Number(b)+1));run();});
$('csv').addEventListener('click',()=>result&&download('fairslot-plan.csv',toCsv(result.plan),'text/csv'));
$('json').addEventListener('click',()=>result&&download('fairslot-plan.json',JSON.stringify({source:source.value,...result},null,2),'application/json'));
$('source-download').addEventListener('click',()=>download('session.slots',source.value,'text/plain'));
$('print').addEventListener('click',()=>result&&window.print());$('clear').addEventListener('click',()=>{try{localStorage.removeItem('fairslot-source');$('clear-state').textContent='Saved source cleared. Current editor remains until you reset or close this tab.';}catch{$('clear-state').textContent='Browser storage unavailable.';}});
try{source.value=localStorage.getItem('fairslot-source')||examples.tutoring;}catch{source.value=examples.tutoring;}run();
