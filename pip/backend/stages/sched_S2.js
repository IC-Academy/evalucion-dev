const S=$('S1').first().json.state;const r=$input.all().map(i=>i.json);
// STG ONLY. No real case can produce a deliverable email, even if the real leader is the test inbox.
const TEST='jmejia@intercon.com.mx',MAXTRY=3;
const h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const portal='https://stg.evaluacion.intercon.com.mx/pip.html';
const revs=S.iR===null?[]:recs(r[S.iR]);
const leaders={};if(S.iL!==null)recs(r[S.iL]).forEach(x=>{leaders[String(F(x)['Número de empleado'])]=F(x);});
const have=new Map(S.outbox.map(x=>[F(x).uniqueKey,x]));const cre=[],retry=[],groups=new Map();
const done=(rv,n)=>rv.some(x=>String(F(x).milestone)===String(n));
const enqueue=(base,payload,deliverable)=>{
 const ex=have.get(base.uniqueKey);
 if(!ex){cre.push({...base,status:deliverable?'pending':'blocked_stg',attempts:0,messagePayload:deliverable?JSON.stringify(payload):'',lastError:deliverable?'':'STG: expediente real; envío bloqueado.'});have.set(base.uniqueKey,true);}
 // Recover explicit failed sends only. Pending records of uncertain delivery require manual reconciliation.
 else if(ex!==true&&deliverable&&F(ex).status==='failed'&&(F(ex).attempts||0)<MAXTRY&&F(ex).messagePayload&&F(ex).recipientEmail===TEST){retry.push({id:ex.id,key:base.uniqueKey,to:TEST,attempts:F(ex).attempts||0,payload:F(ex).messagePayload});}
};
if(S.truncated||r.some(x=>!x||!Array.isArray(x.records)||x.offset||x.error||x.statusCode>=400)){
 S.schedulerError='Lecturas incompletas; se suspenden los envíos para no duplicar ni omitir expedientes.';
 S.retry=[];S.cre=[];return [{json:Object.assign({},NOOP(),{state:S})}];
}
for(const rec of S.cases){
 const c=caseView(rec),td=c.isDemo?addD(S.today,Number(c.clockOffset||0)):S.today;
 const rv=revs.filter(x=>F(x).caseId===c.caseId);
 if(c.status==='active'){
  for(const n of [15,30]){
   const due=c['due'+n];if(!due||td<addD(due,-2)||td>=due||done(rv,n))continue;
   const key=c.caseId+'|reminder_v2|'+n+'|'+c.leaderId+'|email';
   const L=leaders[String(c.leaderId)]||{};
   const meeting='https://outlook.office.com/calendar/deeplink/compose?subject='+encodeURIComponent('Seguimiento PIP - '+c.employeeName+' - día '+n);
   const payload={subject:'[PIP STG - PRUEBA] Recordatorio de seguimiento día '+n,body:'<p>Recordatorio automático (ambiente STG).</p><p>El seguimiento de <strong>'+h(c.employeeName)+'</strong> vence el <strong>'+h(due)+'</strong> (día '+n+'). Solicita y revisa las evidencias del colaborador y registra el avance en el Plan de Mejora del Desempeño.</p><p><a href="'+h(meeting)+'">Agendar reunión</a> · <a href="'+h(portal)+'">Registrar avance</a></p><p>Mensaje exclusivamente de prueba.</p>'};
   enqueue({uniqueKey:key,caseId:c.caseId,milestone:String(n),recipientId:String(c.leaderId),recipientRole:'leader',recipientEmail:c.isDemo?TEST:(L['Correo corporativo']||undefined),channel:'email',dueDate:due},payload,c.isDemo);
  }
 }
 // The report includes missing day 15/30, awaiting validation and cases closed on their due date.
 // Catch up missed reports while the case remains open; one report per due date and recipient.
 if(c.due30&&td>=c.due30&&(['active','awaiting_do'].includes(c.status)||(c.status==='closed'&&td===c.due30))){
  const k=(c.isDemo?'demo':'real')+'|'+c.due30;
  if(!groups.has(k))groups.set(k,[]);
  groups.get(k).push({name:c.employeeName,caseId:c.caseId,status:c.status,d15:done(rv,15),d30:done(rv,30)});
 }
}
for(const [k,rows] of groups){
 const [scope,due]=k.split('|'),demo=scope==='demo';
 const admins=demo?[{id:'255989',email:TEST}]:S.admins.map(a=>({id:String(a['Número de empleado']),email:a['Correo corporativo']||undefined}));
 for(const a of admins){
  const key='PIP-DO-REPORT|'+due+'|'+scope+'|'+a.id+'|email';
  const status=s=>({active:'En seguimiento',awaiting_do:'Pendiente de validación DO',closed:'Cerrado'}[s]||s);
  const payload={subject:'[PIP STG - PRUEBA] Resumen DO de expedientes día 30 – '+due,body:'<p>Expedientes que cumplen 30 días: <strong>'+h(due)+'</strong>. '+rows.length+' caso(s).</p><table border="1" cellpadding="6" cellspacing="0"><thead><tr><th>Colaborador</th><th>Día 15</th><th>Día 30</th><th>Estado</th></tr></thead><tbody>'+rows.map(x=>'<tr><td>'+h(x.name)+'</td><td>'+(x.d15?'Registrado':'Pendiente')+'</td><td>'+(x.d30?'Registrado':'Pendiente')+'</td><td>'+h(status(x.status))+'</td></tr>').join('')+'</tbody></table><p><a href="'+h(portal)+'">Revisar expedientes en PIP</a></p><p>Mensaje exclusivamente de prueba.</p>'};
  enqueue({uniqueKey:key,caseId:'PIP-DO-REPORT-'+due+'-'+scope,milestone:'30',recipientId:a.id,recipientRole:'do',recipientEmail:a.email,channel:'email',dueDate:due},payload,demo);
 }
}
// Retry failed v2 reports after their due date and reminders only before they expire.
// Only synthetic messages were allowed to persist a payload.
for(const x of S.outbox){const f=F(x);if(f.status==='failed'&&f.attempts<MAXTRY&&f.messagePayload&&f.recipientEmail===TEST&&(/\|reminder_v2\|/.test(f.uniqueKey)||/^PIP-DO-REPORT\|[^|]+\|demo\|/.test(f.uniqueKey))&&!retry.some(y=>y.id===x.id)){
 const c=S.cases.find(y=>F(y).caseId===f.caseId);if(f.recipientRole==='leader'&&(!c||!F(c).isDemo||F(c).status!=='active'||addD(S.today,Number(F(c).testClockOffsetDays||0))>=f.dueDate||done(revs.filter(y=>F(y).caseId===f.caseId),Number(f.milestone))))continue;
 retry.push({id:x.id,key:f.uniqueKey,to:TEST,attempts:f.attempts||0,payload:f.messagePayload});
}}
S.retry=retry;S.cre=cre;
const qs=[];for(let i=0;i<cre.length;i+=10)qs.push(POSTq(T.out,cre.slice(i,i+10)));
return (qs.length?qs:[NOOP()]).map(q=>({json:Object.assign({},q,{state:S})}));
