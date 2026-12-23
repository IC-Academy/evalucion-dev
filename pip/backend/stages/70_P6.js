const S=$('P5').first().json.state;const r=$input.all().map(i=>i.json);
if(!S.done&&r.some(x=>x&&x.__rl))S.done=er(503,'service_unavailable','Servicio temporalmente no disponible. Intenta de nuevo en unos segundos.');
let qs=[NOOP()];
if(!S.done&&S.newCase){const rows=recs(r[0]).slice().sort((x,y)=>String(x.createdTime).localeCompare(String(y.createdTime))||String(x.id).localeCompare(String(y.id)));
 if(rows.length>1){const keep=rows[0].id;const mine=S.createdId;
  if(mine&&mine!==keep){qs=[DELq(T.cases,mine)];S.done=er(409,'duplicate','Ya existe un expediente PIP para este colaborador y periodo.');}}}
if(!S.done&&S.race){const rows=recs(r[0]).slice().sort((x,y)=>String(x.createdTime).localeCompare(String(y.createdTime))||String(x.id).localeCompare(String(y.id)));
 const win=rows.length?F(rows[0]).requestId:S.race.rq;
 if(win&&win!==S.race.rq){qs=rows.filter(x=>F(x).requestId===S.race.rq).map(x=>DELq(S.race.t==='goals'?T.goals:T.rev,x.id));if(!qs.length)qs=[NOOP()];S.done=S.race.t==='goals'?er(409,'already_registered','Los objetivos ya fueron registrados por otra solicitud; el contador no se reinicia.'):er(409,'already_registered','El seguimiento de este hito ya fue registrado por otra solicitud.');}}
return qs.map(q=>({json:Object.assign({},q,{state:S})}));
