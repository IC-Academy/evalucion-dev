const S=$('S1').first().json.state;const r=$input.all().map(i=>i.json);
// STG ONLY. No real case can produce a deliverable email, even if the real leader is the test inbox.
const TEST='jmejia@intercon.com.mx',MAXTRY=3;
const h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const portal='https://stg.evaluacion.intercon.com.mx/pip.html';
const MES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const fechaES=iso=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso||''));return m?(+m[3])+' de '+MES[+m[2]-1]+' de '+m[1]:String(iso||'');};
const NAVY='#0B2A55',GOLD='#C99A2E';
const btn=(href,label,primary)=>'<td style="border-radius:6px;background:'+(primary?NAVY:'#FFFFFF')+';border:2px solid '+NAVY+';"><a href="'+h(href)+'" style="display:inline-block;padding:11px 22px;font-family:Segoe UI,Arial,sans-serif;font-size:14px;font-weight:700;color:'+(primary?'#FFFFFF':NAVY)+';text-decoration:none;">'+label+'</a></td>';
const wrap=(title,inner)=>'<div style="max-width:640px;margin:0 auto;font-family:Segoe UI,Arial,sans-serif;color:#1F2937;border:1px solid #E5E7EB;border-radius:8px;overflow:hidden"><div style="background:'+NAVY+';padding:18px 24px;border-bottom:4px solid '+GOLD+'"><div style="color:#FFFFFF;font-size:20px;font-weight:700;letter-spacing:.5px">INTER-CON</div><div style="color:#D6E0F0;font-size:13px">Evaluación de Desempeño · '+h(title)+'</div></div><div style="padding:24px;font-size:14px;line-height:1.55">'+inner+'</div><div style="background:#F3F4F6;padding:14px 24px;font-size:12px;color:#6B7280;border-top:1px solid #E5E7EB"><strong>Desarrollo Organizacional</strong><br>Inter-Con México · Plan de Mejora del Desempeño<br>Mensaje exclusivamente de prueba (ambiente STG).</div></div>';
const pill=(txt,bg,fg)=>'<span style="display:inline-block;padding:3px 10px;border-radius:12px;background:'+bg+';color:'+fg+';font-size:12px;font-weight:700">'+txt+'</span>';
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
   const payload={subject:'[PIP STG - PRUEBA] Recordatorio de seguimiento día '+n,body:wrap('Recordatorio de seguimiento','<p>Recordatorio automático.</p><p>El seguimiento de <strong>'+h(c.employeeName)+'</strong> vence el <strong>'+h(fechaES(due))+'</strong> (día '+n+'). Solicita y revisa las evidencias del colaborador y registra el avance en el Plan de Mejora del Desempeño.</p><table role="presentation" cellspacing="0" cellpadding="0" style="margin:20px 0"><tr>'+btn(meeting,'Agendar reunión',false)+'<td style="width:12px"></td>'+btn(portal,'Registrar seguimiento',true)+'</tr></table>')};
   enqueue({uniqueKey:key,caseId:c.caseId,milestone:String(n),recipientId:String(c.leaderId),recipientRole:'leader',recipientEmail:c.isDemo?TEST:(L['Correo corporativo']||undefined),channel:'email',dueDate:due},payload,c.isDemo);
  }
 }
 // The report includes missing day 15/30, awaiting validation and cases closed on their due date.
 // Catch up missed reports while the case remains open; one report per due date and recipient.
 if(c.due30&&td>=c.due30&&(['active','awaiting_do'].includes(c.status)||(c.status==='closed'&&td===c.due30))){
  const k=(c.isDemo?'demo':'real')+'|'+c.due30;
  if(!groups.has(k))groups.set(k,[]);
  groups.get(k).push({empId:c.employeeId,name:c.employeeName,caseId:c.caseId,status:c.status,d15:done(rv,15),d30:done(rv,30)});
 }
}
for(const [k,rows] of groups){
 const [scope,due]=k.split('|'),demo=scope==='demo';
 const admins=demo?[{id:'255989',email:TEST}]:S.admins.map(a=>({id:String(a['Número de empleado']),email:a['Correo corporativo']||undefined}));
 for(const a of admins){
  const key='PIP-DO-REPORT|'+due+'|'+scope+'|'+a.id+'|email';
  const status=s=>({active:'En seguimiento',awaiting_do:'Pendiente de validación DO',closed:'Cerrado'}[s]||s);
  const ST={active:['En seguimiento','#DBEAFE','#1E40AF'],awaiting_do:['Pendiente de validación DO','#FEF3C7','#92400E'],closed:['Cerrado','#D1FAE5','#065F46']};
  const rowsH=rows.map(x=>{const t=ST[x.status]||[status(x.status),'#E5E7EB','#374151'];const f=ok=>ok?pill('Registrado','#D1FAE5','#065F46'):pill('Pendiente','#FEE2E2','#991B1B');return '<tr><td style="padding:8px;border:1px solid #E5E7EB">'+h(x.empId)+'</td><td style="padding:8px;border:1px solid #E5E7EB">'+h(x.name)+'</td><td style="padding:8px;border:1px solid #E5E7EB">'+f(x.d15)+'</td><td style="padding:8px;border:1px solid #E5E7EB">'+f(x.d30)+'</td><td style="padding:8px;border:1px solid #E5E7EB">'+pill(h(t[0]),t[1],t[2])+'</td></tr>';}).join('');
  const payload={subject:'[PIP STG - PRUEBA] Resumen DO de expedientes día 30 – '+due,body:wrap('Resumen para DO','<p>Expedientes que cumplen 30 días el <strong>'+h(fechaES(due))+'</strong>: '+rows.length+' caso(s).</p><table style="border-collapse:collapse;width:100%;font-size:13px"><thead><tr style="background:'+NAVY+';color:#FFFFFF"><th style="padding:8px;text-align:left">No. empleado</th><th style="padding:8px;text-align:left">Colaborador</th><th style="padding:8px;text-align:left">Día 15</th><th style="padding:8px;text-align:left">Día 30</th><th style="padding:8px;text-align:left">Estado</th></tr></thead><tbody>'+rowsH+'</tbody></table><table role=\"presentation\" cellspacing=\"0\" cellpadding=\"0\" style=\"margin:20px 0\"><tr>'+btn(portal,'Revisar expedientes en PIP',true)+'</tr></table>')};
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
