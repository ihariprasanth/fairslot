/** SlotScript 1.0: parse -> validate -> minimum-cost maximum matching. No eval. */
export class CompileError extends Error {
  constructor(message, line=1) { super(message); this.name='CompileError'; this.line=line; }
}
const quoted='"(?:[^"\\\\]|\\\\.)*"';
const eventRe=new RegExp(`^EVENT\\s+(${quoted})$`,'i');
const slotRe=new RegExp(`^SLOT\\s+(${quoted})\\s+CAPACITY\\s+(\\d+)$`,'i');
const requestRe=new RegExp(`^REQUEST\\s+(${quoted})\\s+PREFERS\\s+(.+)$`,'i');
const listRe=new RegExp(`^${quoted}(?:\\s*,\\s*${quoted})*$`);
function name(token,line) {
  let s; try {s=JSON.parse(token);} catch {throw new CompileError('Invalid quoted text. Escape quotes with \\".',line);}
  if (!s.trim() || s.length>64 || /[\x00-\x1f]/.test(s)) throw new CompileError('Names must be 1–64 characters without control characters.',line);
  return s.trim();
}
export function parse(source) {
  if (typeof source!=='string' || source.length>24000) throw new CompileError('Source must be text, at most 24,000 characters.');
  const ast={version:'1.0',event:null,slots:[],requests:[]};
  source.split(/\r?\n/).forEach((raw,index)=>{
    const line=index+1,s=raw.trim(); if(!s||s.startsWith('#'))return;
    let m;
    if((m=eventRe.exec(s))) {if(ast.event)throw new CompileError('Only one EVENT is allowed.',line);ast.event=name(m[1],line);}
    else if((m=slotRe.exec(s)))ast.slots.push({id:name(m[1],line),capacity:Number(m[2]),line});
    else if((m=requestRe.exec(s))) {
      if(!listRe.test(m[2]))throw new CompileError('PREFERS needs quoted slot names separated by commas.',line);
      const preferences=[...m[2].matchAll(new RegExp(quoted,'g'))].map(x=>name(x[0],line));
      ast.requests.push({id:name(m[1],line),preferences,line});
    } else throw new CompileError('Expected EVENT "name", SLOT "time" CAPACITY n, or REQUEST "alias" PREFERS "time".',line);
  });
  if(!ast.event)throw new CompileError('Add EVENT "Your session name".');
  if(!ast.slots.length||ast.slots.length>24)throw new CompileError('Define 1–24 slots.');
  if(!ast.requests.length||ast.requests.length>100)throw new CompileError('Define 1–100 requests.');
  const slots=new Set(),requests=new Set();
  for(const s of ast.slots){
    if(slots.has(s.id))throw new CompileError(`Duplicate slot: ${s.id}`,s.line);
    if(!Number.isInteger(s.capacity)||s.capacity<1||s.capacity>20)throw new CompileError('Slot capacity must be an integer from 1 to 20.',s.line);
    slots.add(s.id);
  }
  for(const r of ast.requests){
    if(requests.has(r.id))throw new CompileError(`Duplicate request alias: ${r.id}`,r.line);
    requests.add(r.id);
    if(new Set(r.preferences).size!==r.preferences.length)throw new CompileError(`Repeated preference for ${r.id}.`,r.line);
    for(const p of r.preferences)if(!slots.has(p))throw new CompileError(`Unknown slot "${p}". Define it with SLOT first.`,r.line);
  }
  return ast;
}
function stats(ast, assignments) {
  const total=ast.slots.reduce((a,s)=>a+s.capacity,0);
  return {scheduled:assignments.length,waiting:ast.requests.length-assignments.length,totalCapacity:total,
    utilization:total?Math.round(assignments.length/total*100):0,
    firstChoices:assignments.filter(a=>a.rank===0).length,
    totalPreferenceRank:assignments.reduce((a,x)=>a+x.rank,0)};
}
export function greedy(ast) {
  const remaining=new Map(ast.slots.map(s=>[s.id,s.capacity]));const assignments=[];
  for(const r of ast.requests){const id=r.preferences.find(p=>remaining.get(p)>0);if(id!==undefined){remaining.set(id,remaining.get(id)-1);assignments.push({request:r.id,slot:id,rank:r.preferences.indexOf(id)});}}
  return {assignments,metrics:stats(ast,assignments)};
}
export function solve(ast) {
  const count=ast.requests.length,base=1+count*count,slotStart=1+count,sink=slotStart+ast.slots.length;
  const graph=Array.from({length:sink+1},()=>[]);
  function edge(a,b,cap,cost){const f={to:b,rev:graph[b].length,cap,cost},r={to:a,rev:graph[a].length,cap:0,cost:-cost};graph[a].push(f);graph[b].push(r);return f;}
  const refs=[];
  ast.requests.forEach((r,i)=>{
    edge(0,i+1,1,i);
    r.preferences.forEach((p,rank)=>refs.push({request:r.id,slot:p,rank,edge:edge(i+1,slotStart+ast.slots.findIndex(s=>s.id===p),1,rank*base)}));
  });
  ast.slots.forEach((s,i)=>edge(slotStart+i,sink,s.capacity,0));
  // Successive shortest augmenting paths. Residual reverse edges allow reassigning
  // flexible requests instead of stranding somebody with only one possible slot.
  while(true){
    const d=Array(graph.length).fill(Infinity),prev=Array(graph.length),queue=[0],inQueue=Array(graph.length).fill(false);d[0]=0;inQueue[0]=true;
    for(let head=0;head<queue.length;head++){
      const v=queue[head];inQueue[v]=false;
      graph[v].forEach((e,k)=>{if(e.cap>0&&d[e.to]>d[v]+e.cost){d[e.to]=d[v]+e.cost;prev[e.to]=[v,k];if(!inQueue[e.to]){queue.push(e.to);inQueue[e.to]=true;}}});
    }
    if(!Number.isFinite(d[sink]))break;
    for(let v=sink;v!==0;){const [p,k]=prev[v],e=graph[p][k];e.cap--;graph[v][e.rev].cap++;v=p;}
  }
  const assignments=refs.filter(x=>x.edge.cap===0).map(({request,slot,rank})=>({request,slot,rank}));
  const assigned=new Set(assignments.map(a=>a.request));
  const slots=ast.slots.map(s=>({...s,assigned:assignments.filter(a=>a.slot===s.id)}));
  const waiting=ast.requests.filter(r=>!assigned.has(r.id)).map(r=>({request:r.id,preferences:r.preferences,
    explanation:'No additional assignment fits these preferences at the current capacities. Change availability or add capacity and run again.'}));
  return {event:ast.event,assignments,slots,waiting,metrics:stats(ast,assignments),baseline:greedy(ast).metrics,
    policy:'Maximize the number scheduled, then minimize total preference rank. Source order is a deterministic tie preference. No demographic or vulnerability scoring.',
    languageVersion:'1.0'};
}
export function compile(source){const ast=parse(source);return {ast,plan:solve(ast)};}
export function toCsv(plan){const cell=v=>'"'+String(v).replaceAll('"','""')+'"';return [['Alias','Slot','Preference','Status'],...plan.assignments.map(a=>[a.request,a.slot,a.rank+1,'Scheduled']),...plan.waiting.map(a=>[a.request,'','','Waitlist'])].map(r=>r.map(cell).join(',')).join('\r\n');}
