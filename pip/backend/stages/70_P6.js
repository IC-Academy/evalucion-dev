const S=$('P5').first().json.state;const r=$input.all().map(i=>i.json);
let qs=[NOOP()];
if(!S.done&&S.newCase){const rows=recs(r[0]).slice().sort((x,y)=>String(x.createdTime).localeCompare(String(y.createdTime))||String(x.id).localeCompare(String(y.id)));
 if(rows.length>1){const keep=rows[0].id;const mine=S.createdId;
  if(mine&&mine!==keep){qs=[DELq(T.cases,mine)];S.done=er(409,'duplicate','Ya existe un expediente PIP para este colaborador y periodo.');}}}
return qs.map(q=>({json:Object.assign({},q,{state:S})}));
