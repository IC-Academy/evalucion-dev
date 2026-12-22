const assert=require('node:assert/strict'),fs=require('node:fs'),{shake}=require('./build-sdk.cjs');
const run=(node,state,inputs)=>new Function('$input','$','require',shake(fs.readFileSync('stages/sched_'+node+'.js','utf8')))({all:()=>inputs.map(json=>({json}))},()=>({first:()=>({json:{state}})}),require).map(x=>x.json);
const row=(f,id='rec'+Math.random())=>({id,fields:f});
const base={status:'active',startDate:'2026-12-21',due15:'2027-01-05',due30:'2027-01-20',quadrantSnapshot:1,leaderId:'10005',isDemo:true,employeeName:'Prueba <K>'};
const mk=(id,x={})=>row({...base,caseId:id,...x});
const leaders={records:[row({'Número de empleado':'10005','Correo corporativo':'jmejia@intercon.com.mx'})]};
const at=(today,cases,reviews=[],outbox=[],truncated=false)=>({today,nowIso:today+'T12:00:00Z',cases,outbox,admins:[{'Número de empleado':'255989','Correo corporativo':'jmejia@intercon.com.mx'},{'Número de empleado':'9001','Correo corporativo':'do@example.test'}],iR:0,iL:1,truncated});
const step=(s,rv=[])=>{const q=run('S2',s,[{records:rv},leaders]);return {s:q[0].state,records:q.flatMap(x=>x.body?.records??[]).map(x=>x.fields),q}};
let n=0;const T=(name,f)=>{f();n++;console.log('PASS '+name)};
T('día 12 no manda; día 13 recuerda, link reunión y registro, nombre escapado',()=>{
 let x=step(at('2027-01-02',[mk('PIP-K')]));assert.equal(x.records.length,0);
 x=step(at('2027-01-03',[mk('PIP-K')]));assert.equal(x.records.length,1);const f=x.records[0];assert.equal(f.status,'pending');assert.equal(f.milestone,'15');const p=JSON.parse(f.messagePayload);assert(p.body.includes('Prueba &lt;K&gt;'));assert(p.body.includes('deeplink/compose'));assert(p.body.includes('pip.html'));assert(p.body.includes('5 de enero de 2027'));assert(p.body.includes('INTER-CON')&&p.body.includes('Desarrollo Organizacional'));assert(p.body.includes('Agendar reunión')&&p.body.includes('Registrar seguimiento'));assert(/background:#0B2A55/.test(p.body));assert(!/\d{4}-\d{2}-\d{2}/.test(p.body.replace(/https?:[^"]*/g,'')));
});
T('día 28 recuerda día 30 aunque día 15 no esté registrado; no manda si hito ya completado',()=>{
 const d=at('2027-01-18',[mk('PIP-K')]);assert.equal(step(d).records[0].milestone,'30');assert.equal(step(d,[row({caseId:'PIP-K',milestone:'30'})]).records.length,0);
});
T('dos expedientes reales no producen correos incluso si dirección real es jmejia',()=>{
 const x=step(at('2027-01-03',[mk('PIP-R',{isDemo:false,employeeName:'REAL'}),mk('PIP-K')]));assert.equal(x.records.filter(f=>f.status==='pending').length,1);const r=x.records.find(f=>f.caseId==='PIP-R');assert.equal(r.status,'blocked_stg');assert.equal(r.messagePayload,'');
});
T('día 30 resume todos los casos, completos e incompletos; una sola copia demo y reales bloqueados',()=>{
 const cases=[mk('PIP-K'),mk('PIP-L',{employeeName:'Demo L',status:'awaiting_do'}),mk('PIP-R',{employeeName:'NO ENVIAR',isDemo:false}),mk('PIP-C',{employeeName:'Demo C',status:'closed'})];
 const rv=[row({caseId:'PIP-L',milestone:'15'}),row({caseId:'PIP-L',milestone:'30'}),row({caseId:'PIP-C',milestone:'15'}),row({caseId:'PIP-C',milestone:'30'})];
 const x=step(at('2027-01-20',cases),rv);const send=x.records.filter(f=>f.status==='pending');assert.equal(send.length,1);const p=JSON.parse(send[0].messagePayload);assert(p.body.includes('Demo L'));assert(p.body.includes('Demo C'));assert(p.body.includes('No. empleado'));assert(p.body.includes('#FEE2E2')&&p.body.includes('#FEF3C7')||p.body.includes('#DBEAFE'));assert(p.body.includes('20 de enero de 2027'));assert(p.body.includes('Pendiente'));assert(!p.body.includes('NO ENVIAR'));assert.equal(x.records.filter(f=>f.status==='blocked_stg').length,2);
 const ss=at('2027-01-20',cases,rv,x.records.map(f=>row({...f,status:'sent'})));assert.equal(step(ss,rv).records.length,0);
});
T('sin duplicados en reejecución, recuperación de fallo explícito, no reenvía pendientes ambiguos',()=>{
 const d=at('2027-01-03',[mk('PIP-K')]);const x=step(d),f=x.records[0];
 assert.equal(step({...d,outbox:[row({...f,status:'sent'})]}).records.length,0);
 const fail=step({...d,outbox:[row({...f,status:'failed',attempts:1})]});assert.equal(fail.s.retry.length,1);assert.equal(fail.records.length,0);
 const pending=step({...d,outbox:[row({...f,status:'pending'})]});assert.equal(pending.s.retry.length,0);
});
T('procesa más de diez registros en lotes, S3 entrega solo la lista permitida',()=>{
 const x=step(at('2027-01-03',Array.from({length:12},(_,i)=>mk('PIP-'+i))));assert.equal(x.q.length,2);assert.equal(x.records.length,12);
 const responses=x.q.map(q=>({records:q.body.records.map(x=>row(x.fields))}));const out=run('S3',x.s,responses);assert.equal(out.length,12);assert(out.every(x=>x.to==='jmejia@intercon.com.mx'));
});
T('lectura incompleta falla de forma segura, no genera envíos',()=>{
 const x=step(at('2027-01-03',[mk('PIP-K')],[],[],true));assert.equal(x.records.length,0);assert(x.s.schedulerError);
});
console.log('TOTAL SCHEDULER',n);
