const S=$('P2').first().json.state;const r=$input.all().map(i=>i.json);
const R=S.ctx.route,b=S.ctx.body,I=S.idx;S.A=r;let qs=[];S.idxB={};
if(!S.done){
 if(I.aud!==undefined&&recs(r[I.aud]).length){S.done=ok(200,{idempotent:true,caseId:F(recs(r[I.aud])[0]).caseId||null,message:'Solicitud ya aplicada.'});}
}
if(!S.done){
 if(R==='list'){const cs=recs(r[I.cases]).map(x=>F(x));const act=cs.filter(x=>['active','awaiting_do'].includes(x.status)).map(x=>x.caseId).slice(0,60);
  if(act.length){S.idxB.rev=qs.length;qs.push(G(PIP,T.rev,{filterByFormula:"OR("+act.map(i=>"{caseId}='"+esc(i)+"'").join(',')+")",pageSize:100}));}
  if(S.actor.role==='do'){const ev=recs(r[I.cand]).map(x=>F(x));const ids=[...new Set(ev.map(x=>String(x['Número de empleado (colaborador)'])))].slice(0,60);
   if(ids.length){const or="OR("+ids.map(i=>"{Número de empleado}='"+esc(i)+"'").join(',')+")";
    S.idxB.emp=qs.length;qs.push(G(MX,T.emp,{filterByFormula:or,pageSize:100}));
    S.idxB.asg=qs.length;qs.push(G(MX,T.asg,{filterByFormula:"AND({Asignación activa},"+or+")",pageSize:100}));}}}
 else if(R==='activate'){const e=recs(r[I.ev])[0];
  if(!e)S.done=er(404,'not_found','Evaluación no encontrada.');
  else{const ef=F(e);const st=ef['Estado general del proceso'];const emp=String(ef['Número de empleado (colaborador)']);const per=String(ef['Periodo']);
   const a=Number(ef['Actitud (backend)']),d=Number(ef['Desempeño (backend)']);
   if(ef['Registro de prueba']&&!S.ctx.body.allowDemo)S.done=er(422,'not_eligible','Evaluación de prueba excluida de resultados reales.');
   else if(!['released','closed'].includes(st))S.done=er(422,'not_eligible','La evaluación no tiene resultado liberado o cerrado.');
   else if(!(a>0&&d>0)||a>=60||d>=60)S.done=er(422,'not_eligible','Solo cuadrante 1 (Black Spot) es elegible.');
   else{S.ev={id:ef['ID Evaluación'],emp,per,st,demo:!!ef['Registro de prueba'],a,d};
    S.idxB.cases=qs.length;qs.push(G(PIP,T.cases,{filterByFormula:"{uniqueKey}='"+esc(TEN+'|'+per+'|'+emp)+"'",pageSize:10}));
    S.idxB.emp=qs.length;qs.push(G(MX,T.emp,{filterByFormula:"{Número de empleado}='"+esc(emp)+"'",maxRecords:1}));
    S.idxB.asg=qs.length;qs.push(G(MX,T.asg,{filterByFormula:"AND({Asignación activa},{Periodo}='"+esc(per)+"',{Número de empleado}='"+esc(emp)+"')",pageSize:10}));
    S.idxB.ldr=qs.length;qs.push(G(MX,T.emp,{filterByFormula:"{Número de empleado}='"+esc(String(ef['Número de líder']||''))+"'",maxRecords:1}));
    S.idxB.rsp=qs.length;qs.push(G(MX,T.rsp,{filterByFormula:"{ID Evaluación}='"+esc(S.ev.id)+"'",pageSize:100}));
    S.idxB.prg=qs.length;qs.push(G(MX,T.prg,{pageSize:100}));}}}
 else if(R==='evidenceDownload'){const e=recs(r[I.evd])[0];
  if(!e)S.done=er(404,'not_found','Evidencia no encontrada.');
  else{S.evd=e;S.idxB.case=qs.length;qs.push(G(PIP,T.cases,{filterByFormula:"{caseId}='"+esc(F(e).caseId)+"'",maxRecords:1}));}}
}
if(!qs.length)qs=[NOOP()];
return qs.map(q=>({json:Object.assign({},q,{state:S})}));
