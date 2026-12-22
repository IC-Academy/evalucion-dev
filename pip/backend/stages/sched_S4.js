const S=$('S3').first().json.state;const items=$input.all().map(i=>i.json);
const res=S.sends||[];const qs=[];
res.forEach((s,i)=>{const o=items[i]||{};const fail=!!(o.error||(o.json&&o.json.error)||o.statusCode>=400);
 const att=(s.attempts||0)+1;
 qs.push(PATCHq(T.out,s.id,fail?{status:'failed',attempts:att,lastAttemptAt:S.nowIso,lastError:String((o.error&&o.error.message)||'Error de envío').slice(0,300)}:{status:'sent',attempts:att,lastAttemptAt:S.nowIso,sentAt:S.nowIso,providerMessageId:String(o.id||'outlook')}));});
qs.push(POSTq(T.aud,[{eventId:'AUD-'+Date.now(),caseId:'',action:'scheduler',actorId:'system',actorRole:'system',timestamp:S.nowIso,requestId:'sched-'+S.today,fieldsChanged:'outbox',result:'ok',detail:(S.schedulerError?S.schedulerError+'; ':'')+'creados='+(S.created||0)+' enviados/reintentos='+res.length+' bloqueados_stg='+(S.cre||[]).filter(x=>x.status==='blocked_stg').length}]));
return qs.map(q=>({json:Object.assign({},q,{state:S})}));

