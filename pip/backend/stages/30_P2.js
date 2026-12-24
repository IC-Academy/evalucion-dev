const S=$('P1').first().json.state;const r=$input.all().map(i=>i.json);
if(!S.done&&r.some(x=>x&&x.__rl))S.done=er(503,'service_unavailable','Servicio temporalmente no disponible. Intenta de nuevo en unos segundos.');
const R=S.ctx.route,b=S.ctx.body,p=S.ctx.params;
if(!S.done){const e=recs(r[0])[0];const ef=e?F(e):null;
 if(!ef||ef['Estatus empleado']!=='Activo')S.done=er(401,'unauthorized','Sesión no válida.');
 else{const baseRole=ef['Rol plataforma']==='Administrador'?'do':((ef['Puede evaluar']||ef['Rol plataforma']==='Líder')?'leader':'employee');
  const ta=recs(r[1])[0];const role=(ENV==='STG'&&ef['Registro de prueba']&&ta&&['do','leader'].includes(F(ta).role))?F(ta).role:baseRole;
  S.actor={id:String(ef['Número de empleado']),name:ef['Nombre completo']||'',email:ef['Correo corporativo']||'',role,isTest:!!ef['Registro de prueba']};
  if(role==='employee')S.done=er(403,'forbidden','Sin acceso al módulo PIP.');}}
const DOONLY=['close'],LEADONLY=['activate','goals','reviews','evidenceUpload'];
if(!S.done&&DOONLY.includes(R)&&S.actor.role!=='do')S.done=er(403,'forbidden','Solo DO puede realizar esta acción.');
if(!S.done&&LEADONLY.includes(R)&&S.actor.role!=='leader')S.done=er(403,'forbidden','Solo el líder directo puede realizar esta acción.');
const POSTR=['activate','goals','reviews','evidenceUpload','close'];
if(!S.done&&POSTR.includes(R)&&!RQ_RE.test(String(b.requestId||'')))S.done=er(422,'validation','requestId obligatorio (8-64 caracteres).');
if(!S.done&&['detail','goals','reviews','close','evidenceUpload'].includes(R)&&!ID_RE.test(String(p.id||'')))S.done=er(404,'not_found','Expediente no encontrado.');
if(!S.done&&R==='evidenceDownload'&&!/^EVD-[A-Za-z0-9_-]{4,60}$/.test(String(p.id||'')))S.done=er(404,'not_found','Evidencia no encontrada.');
if(!S.done&&R==='activate'&&!/^[A-Za-z0-9_.-]{3,80}$/.test(String(b.evaluationId||'')))S.done=er(422,'validation','evaluationId inválido.');
let qs=[];S.idx={};
if(!S.done){const a=S.actor;
 const reqAud=()=>{S.idx.aud=qs.length;qs.push(G(PIP,T.aud,{filterByFormula:"AND({requestId}='"+esc(b.requestId)+"',{action}='"+R+"',{result}='ok')",maxRecords:1}));};
 const byCase=w=>{const c="{caseId}='"+esc(p.id)+"'";S.idx.case=qs.length;qs.push(G(PIP,T.cases,{filterByFormula:c,maxRecords:1}));if(w.g){S.idx.goals=qs.length;qs.push(G(PIP,T.goals,{filterByFormula:c,pageSize:20}));}if(w.r){S.idx.rev=qs.length;qs.push(G(PIP,T.rev,{filterByFormula:c,pageSize:50}));}if(w.e){S.idx.evd=qs.length;qs.push(G(PIP,T.evd,{filterByFormula:c,pageSize:100}));}};
 if(R==='me'||R==='list'){S.idx.cases=qs.length;
  if(a.role==='do'){qs.push(G(PIP,T.cases,{pageSize:100}));S.idx.cand=qs.length;qs.push(G(MX,T.ev,{filterByFormula:"AND({Tipo}='Líder',{Actitud (backend)}>0,{Desempeño (backend)}>0,{Actitud (backend)}<60,{Desempeño (backend)}<60,NOT({Registro de prueba}))",pageSize:100}));
   if(String(S.ctx.query.includeDemo||'')==='1'){S.idx.fixList=qs.length;qs.push(G(PIP,T.fix,{filterByFormula:"{active}",pageSize:100}));}}
  else {qs.push(G(PIP,T.cases,{filterByFormula:"AND({leaderId}='"+esc(a.id)+"',{quadrantSnapshot}=1)",pageSize:100}));
   S.idx.own=qs.length;qs.push(G(MX,T.asg,{filterByFormula:"AND({Asignación activa},{Número de líder}='"+esc(a.id)+"')",pageSize:100}));
   if(ENV==='STG'&&a.isTest){S.idx.fixList=qs.length;qs.push(G(PIP,T.fix,{filterByFormula:"AND({active},{leaderId}='"+esc(a.id)+"')",pageSize:100}));}}}
 else if(R==='detail'||R==='close'||R==='goals'||R==='reviews'||R==='evidenceUpload'){byCase({detail:{g:1,r:1,e:1},reviews:{g:1,r:1,e:1},close:{r:1},goals:{g:1},evidenceUpload:{g:1,e:1}}[R]);if(POSTR.includes(R))reqAud();}
 else if(R==='activate'){reqAud();
  if(b.allowDemo&&ENV==='STG'){S.idx.fix=qs.length;qs.push(G(PIP,T.fix,{filterByFormula:"AND({evaluationId}='"+esc(b.evaluationId)+"',{active})",maxRecords:1}));}
  else{S.idx.ev=qs.length;qs.push(G(MX,T.ev,{filterByFormula:"AND({ID Evaluación}='"+esc(b.evaluationId)+"',{Tipo}='Líder')",maxRecords:1}));}}
 else if(R==='evidenceDownload'){S.idx.evd=0;qs.push(G(PIP,T.evd,{filterByFormula:"{evidenceId}='"+esc(p.id)+"'",maxRecords:1}));}
 else S.done=er(404,'not_found','Ruta no encontrada.');}
if(!qs.length)qs=[NOOP()];
S.A=null;return qs.map(q=>({json:Object.assign({},q,{state:S})}));

