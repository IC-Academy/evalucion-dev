const S=$('LB').first().json.state;const r=$input.all().map(i=>i.json);
if(S.lock&&!S.done){
 if(r.some(x=>x&&x.__rl))S.done=er(503,'service_unavailable','Servicio temporalmente no disponible. No se realizó ninguna escritura.');
 else{const now=Date.now();const all=recs(r[0]);const live=all.filter(x=>now-Date.parse(x.createdTime)<LOCK_TTL).sort((a,b)=>a.createdTime<b.createdTime?-1:a.createdTime>b.createdTime?1:a.id<b.id?-1:1);
  const mine=live.find(x=>F(x).owner===S.lock.owner);S.lock.stale=all.filter(x=>now-Date.parse(x.createdTime)>=LOCK_TTL).map(x=>x.id);
  if(!mine||live[0].id!==mine.id)S.done=er(409,'busy','Hay otra operación en curso sobre este expediente. Reintenta en unos segundos.');
  else if(S.cv){const f=recs(r[S.qi.c])[0];const fc=f?F(f):null;if(!fc||(fc.revision||1)!==S.cv.rev||fc.status!==S.cv.st)S.done=er(409,'revision_conflict','El expediente cambió; recarga e inténtalo de nuevo.');}
  if(!S.done&&S.qi.u!==undefined&&recs(r[S.qi.u]).length)S.done=er(409,'duplicate','Ya existe un expediente PIP para este colaborador y periodo.');
  if(!S.done&&S.qi.s!==undefined){const d=recs(r[S.qi.s]).find(x=>F(x).status!=='removed');if(d)S.done=ok(200,{evidenceId:F(d).evidenceId,duplicate:true,recordId:d.id,needsUpload:F(d).status!=='active'&&!(F(d).file||[]).length&&Date.now()-Date.parse(d.createdTime)>60000});}
  if(!S.done&&Date.now()-S.t0>30000)S.done=er(503,'timeout_budget','El servicio tardó demasiado; no se realizó ninguna escritura. Reintenta con el mismo requestId.');}}
return (S.done?[NOOP()]:S.w).map(q=>({json:Object.assign({},q,{state:S})}));
