const S=$('S1').first().json.state;const r=$input.all().map(i=>i.json);
const TEST=['jmejia@intercon.com.mx'];const MAXTRY=3;
const revs=S.iR===null?[]:recs(r[S.iR]);const leaders={};if(S.iL!==null)recs(r[S.iL]).forEach(x=>{leaders[String(F(x)['Número de empleado'])]=F(x);});
const have={};S.outbox.forEach(x=>{have[F(x).uniqueKey]=x;});
const cre=[],retry=[];
for(const rec of S.cases){const c=caseView(rec);if(c.status!=='active')continue;const rv=revs.filter(x=>F(x).caseId===c.caseId);
 const td=c.isDemo?addD(S.today,Number(c.clockOffset||0)):S.today;
 for(const n of [15,30]){const due=c['due'+n];if(!due||td<due)continue;if(rv.some(x=>String(F(x).milestone)===String(n)))continue;if(n===30&&!rv.some(x=>String(F(x).milestone)==='15'))continue;
  const L=leaders[String(c.leaderId)]||{};
  const rcp=[{id:String(c.leaderId),role:'leader',email:L['Correo corporativo']||''}].concat(S.admins.map(a=>({id:String(a['Número de empleado']),role:'do',email:a['Correo corporativo']||''})));
  for(const x of rcp){const real=x.email;const demo=c.isDemo;const target=demo?TEST[0]:real;const allowed=!!target&&TEST.includes(target.toLowerCase());
   const key=c.caseId+'|'+n+'|'+x.id+'|email';const ex=have[key];
   const base={uniqueKey:key,caseId:c.caseId,milestone:String(n),recipientId:x.id,recipientRole:x.role,recipientEmail:target||undefined,channel:'email',dueDate:due};
   if(!ex){cre.push(Object.assign({},base,{status:allowed?'pending':'blocked_stg',attempts:0,lastError:allowed?'':'STG: destinatario fuera de la lista de prueba; no se envía.'}));}
   else if(F(ex).status==='failed'&&(F(ex).attempts||0)<MAXTRY&&allowed)retry.push({id:ex.id,key,to:target,caseId:c.caseId,milestone:n,due,role:x.role,name:c.employeeName,attempts:F(ex).attempts||0});}}}
S.retry=retry;S.cre=cre;
const q=cre.length?POSTq(T.out,cre.slice(0,10)):NOOP();
return [{json:Object.assign({},q,{state:S})}];
