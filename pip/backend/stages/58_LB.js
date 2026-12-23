const S=$('LA').first().json.state;const r=$input.all().map(i=>i.json);
if(S.lock&&!S.done){const m=recs(r[0])[0];
 if(r.some(x=>x&&x.__rl))S.done=er(503,'service_unavailable','Servicio temporalmente no disponible. No se realizó ninguna escritura.');
 else if(!m)S.done=er(502,'lock_failed','No se pudo asegurar la operación. No se realizó ninguna escritura.');
 else S.lock.rec=m.id;}
let qs=[NOOP()];
if(S.lock&&!S.done){await new Promise(x=>setTimeout(x,700));
 qs=[G(PIP,T.lock,{filterByFormula:"{lockKey}='"+esc(S.lock.key)+"'",pageSize:100})];S.qi={};
 if(S.cv){S.qi.c=qs.length;qs.push(G(PIP,T.cases,{filterByFormula:"{caseId}='"+esc(S.ctx.params.id)+"'",maxRecords:1}));}
 else if(S.uk){S.qi.u=qs.length;qs.push(G(PIP,T.cases,{filterByFormula:"{uniqueKey}='"+esc(S.uk)+"'",pageSize:10}));}
 if(S.sha){S.qi.s=qs.length;qs.push(G(PIP,T.evd,{filterByFormula:"AND({caseId}='"+esc(S.ctx.params.id)+"',{sha256}='"+esc(S.sha)+"')",pageSize:10}));}}
return qs.map(q=>({json:Object.assign({},q,{state:S})}));
