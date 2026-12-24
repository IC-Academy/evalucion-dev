const S=$('P2').first().json.state;const r=$input.all().map(i=>i.json);
if(!S.done&&r.some(x=>x&&x.__rl))S.done=er(503,'service_unavailable','Servicio temporalmente no disponible. Intenta de nuevo en unos segundos.');
const R=S.ctx.route,b=S.ctx.body,I=S.idx;S.A=r;let qs=[];S.idxB={};
if(!S.done){
 if(I.aud!==undefined&&recs(r[I.aud]).length&&String(F(recs(r[I.aud])[0]).actorId)===S.actor.id){S.done=ok(200,{idempotent:true,caseId:F(recs(r[I.aud])[0]).caseId||null,message:'Solicitud ya aplicada.'});}
}
if(!S.done){
 if(R==='list'||R==='me'){const cs=recs(r[I.cases]).map(x=>F(x));const act=cs.filter(x=>['active','awaiting_do','closed'].includes(x.status)).map(x=>x.caseId).slice(0,60);
  if(act.length){S.idxB.rev=qs.length;qs.push(G(PIP,T.rev,{filterByFormula:"OR("+act.map(i=>"{caseId}='"+esc(i)+"'").join(',')+")",pageSize:100}));}
  if(S.actor.role==='do'){const ev=recs(r[I.cand]).map(x=>F(x));const ids=[...new Set(ev.map(x=>String(x['Número de empleado (colaborador)'])))].slice(0,60);
   if(ids.length){const or="OR("+ids.map(i=>"{Número de empleado}='"+esc(i)+"'").join(',')+")";
    S.idxB.emp=qs.length;qs.push(G(MX,T.emp,{filterByFormula:or,pageSize:100}));
    S.idxB.asg=qs.length;qs.push(G(MX,T.asg,{filterByFormula:"AND({Asignación activa},"+or+")",pageSize:100}));
    const orE="OR("+ids.map(i=>"{Número de empleado (colaborador)}='"+esc(i)+"'").join(',')+")";
    S.idxB.self=qs.length;qs.push(G(MX,T.ev,{filterByFormula:"AND({Tipo}='Autoevaluación',OR({Estado general del proceso}='released',{Estado general del proceso}='closed'),NOT({Registro de prueba}),"+orE+")",pageSize:100}));}}
  else{const own=recs(r[I.own]).map(x=>F(x));const ids=[...new Set(own.map(x=>String(x['Número de empleado'])))];
   if(ids.length){const orE="OR("+ids.map(i=>"{Número de empleado (colaborador)}='"+esc(i)+"'").join(',')+")";
    const or="OR("+ids.map(i=>"{Número de empleado}='"+esc(i)+"'").join(',')+")";
    S.idxB.cand=qs.length;qs.push(G(MX,T.ev,{filterByFormula:"AND({Tipo}='Líder',{Actitud (backend)}>0,{Desempeño (backend)}>0,{Actitud (backend)}<60,{Desempeño (backend)}<60,NOT({Registro de prueba}),"+orE+")",pageSize:100}));
    S.idxB.emp=qs.length;qs.push(G(MX,T.emp,{filterByFormula:or,pageSize:100}));
    S.idxB.asg=qs.length;qs.push(G(MX,T.asg,{filterByFormula:"AND({Asignación activa},"+or+")",pageSize:100}));
    S.idxB.self=qs.length;qs.push(G(MX,T.ev,{filterByFormula:"AND({Tipo}='Autoevaluación',OR({Estado general del proceso}='released',{Estado general del proceso}='closed'),NOT({Registro de prueba}),"+orE+")",pageSize:100}));
   }}}
 else if(['detail','goals','reviews','close','evidenceUpload'].includes(R)&&S.actor.role==='leader'){const cr=recs(r[I.case])[0];if(cr&&!F(cr).isDemo){const c=F(cr);S.idxB.own=qs.length;qs.push(G(MX,T.asg,{filterByFormula:"AND({Asignación activa},{Número de empleado}='"+esc(c.employeeId)+"',{Periodo}='"+esc(c.periodId)+"')",pageSize:100}));}}
 else if(R==='activate'){
  const casesQ=(per,emp)=>G(PIP,T.cases,{filterByFormula:"{uniqueKey}='"+esc(TEN+'|'+per+'|'+emp)+"'",pageSize:10});
  if(I.fix!==undefined){const f=recs(r[I.fix])[0];
   if(!f)S.done=er(404,'not_found','Evaluación sintética no encontrada.');
   else{const ff=F(f);const st=ff.processState,a=Number(ff.attitudePct),d=Number(ff.performancePct);
    if(!['released','closed'].includes(st))S.done=er(422,'not_eligible','La evaluación no tiene resultado liberado o cerrado.');
    else if(!(a>0&&d>0)||a>=60||d>=60)S.done=er(422,'not_eligible','Solo cuadrante 1 (Black Spot) es elegible.');
    else{S.ev={id:ff.evaluationId,emp:String(ff.employeeId),per:String(ff.periodId),st,demo:true,a,d,fix:ff};S.idxB.cases=qs.length;qs.push(casesQ(S.ev.per,S.ev.emp));}}}
  else{const e=recs(r[I.ev])[0];
  if(!e)S.done=er(404,'not_found','Evaluación no encontrada.');
  else{const ef=F(e);const emp=String(ef['Número de empleado (colaborador)']);const per=String(ef['Periodo']);
   const a=Number(ef['Actitud (backend)']),d=Number(ef['Desempeño (backend)']);
   if(ef['Registro de prueba'])S.done=er(422,'not_eligible','Evaluación de prueba excluida de resultados reales.');
   else if(!(a>0&&d>0)||a>=60||d>=60)S.done=er(422,'not_eligible','Solo cuadrante 1 (Black Spot) es elegible.');
   else{S.ev={id:ef['ID Evaluación'],emp,per,st:null,demo:false,a,d};
    S.idxB.cases=qs.length;qs.push(casesQ(per,emp));
    S.idxB.emp=qs.length;qs.push(G(MX,T.emp,{filterByFormula:"{Número de empleado}='"+esc(emp)+"'",maxRecords:1}));
    S.idxB.asg=qs.length;qs.push(G(MX,T.asg,{filterByFormula:"AND({Asignación activa},{Periodo}='"+esc(per)+"',{Número de empleado}='"+esc(emp)+"')",pageSize:10}));
    S.idxB.ldr=qs.length;qs.push(G(MX,T.emp,{filterByFormula:"{Número de empleado}='"+esc(String(ef['Número de líder']||''))+"'",maxRecords:1}));
    S.idxB.rsp=qs.length;qs.push(G(MX,T.rsp,{filterByFormula:"{ID Evaluación}='"+esc(S.ev.id)+"'",pageSize:100}));
    S.idxB.prg=qs.length;qs.push(G(MX,T.prg,{pageSize:100}));
    S.idxB.self=qs.length;qs.push(G(MX,T.ev,{filterByFormula:"AND({Tipo}='Autoevaluación',NOT({Registro de prueba}),{Número de empleado (colaborador)}='"+esc(emp)+"',{Periodo}='"+esc(per)+"')",maxRecords:1}));}}}}
 else if(R==='evidenceDownload'){const e=recs(r[I.evd])[0];
  if(!e)S.done=er(404,'not_found','Evidencia no encontrada.');
  else{S.evd=e;S.idxB.case=qs.length;qs.push(G(PIP,T.cases,{filterByFormula:"{caseId}='"+esc(F(e).caseId)+"'",maxRecords:1}));if(S.actor.role==='leader'){S.idxB.own=qs.length;qs.push(G(MX,T.asg,{filterByFormula:"AND({Asignación activa},{Número de líder}='"+esc(S.actor.id)+"')",pageSize:100}));}}}
}
if(!qs.length){qs=[NOOP()];S.p3none=true;}
return qs.map(q=>({json:Object.assign({},q,{state:S})}));

