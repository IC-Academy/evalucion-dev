const S=$('P3').first().json.state;const r=$input.all().map(i=>i.json);
if(!S.done&&r.some(x=>x&&x.__rl))S.done=er(503,'service_unavailable','Servicio temporalmente no disponible. Intenta de nuevo en unos segundos.');
const R=S.ctx.route,b=S.ctx.body,p=S.ctx.params,qy=S.ctx.query,I=S.idx,B=S.idxB||{},A=S.A||[],a=S.actor,td=S.today;
const tdc=c=>c.isDemo?addD(td,Number(c.clockOffset||0)):td;
let W=[];S.resp=null;
S.currentOwn=recs(B.own!==undefined?r[B.own]:A[I.own]).map(x=>F(x));
const nz=v=>String(v==null?'':v).trim();
const forbid=()=>{S.done=er(403,'forbidden','No tienes acceso a este expediente.');};
if(!S.done){
 if(R==='me'||R==='list'){
  const inc=String(qy.includeDemo||'')==='1'||(R==='me'&&a.isTest);
  const isL=a.role==='leader';
  let cs=recs(A[I.cases]).map(x=>caseView(x));
  if(!inc||isL&&!a.isTest)cs=cs.filter(c=>!c.isDemo);
  if(isL)cs=cs.filter(c=>Number(c.quadrant)===1&&c.status!=='cancelled'&&String(c.leaderId)===a.id&&(c.isDemo||S.currentOwn.some(f=>String(f['Número de empleado'])===String(c.employeeId)&&String(f['Periodo'])===String(c.periodId)&&String(f['Número de líder'])===a.id)));
  const revs=recs(r[B.rev]);const out=cs.map(c=>Object.assign(c,{milestones:msOf(c,revs.filter(x=>F(x).caseId===c.caseId),tdc(c))}));
  const emps={};recs(r[B.emp]).forEach(x=>{emps[String(F(x)['Número de empleado'])]=F(x);});
  const ags={};recs(r[B.asg]).forEach(x=>{const f=F(x),k=String(f['Número de empleado'])+'|'+f['Periodo'];(ags[k]||(ags[k]=[])).push(String(f['Número de líder']||''));});
  const self=new Set(recs(r[B.self]).map(x=>String(F(x)['Número de empleado (colaborador)'])+'|'+F(x)['Periodo']));
  let cands=recs(isL?r[B.cand]:A[I.cand]).map(x=>F(x)).map(e=>{const id=String(e['Número de empleado (colaborador)']),per=String(e['Periodo']),key=id+'|'+per,em=emps[id]||{},ls=[...new Set(ags[key]||[])];return {evaluationId:e['ID Evaluación'],employeeId:id,employeeName:em['Nombre completo']||'',area:em['Área']||'',position:em['Puesto']||'',periodId:per,leaderId:ls.length===1?ls[0]:null,quadrant:1,status:'pending_activation',eligible:self.has(key)&&em['Estatus empleado']==='Activo'&&ls.length===1&&!!ls[0]};})
   .filter(c=>c.eligible&&(!isL||c.leaderId===a.id)).map(({eligible,...c})=>c);
  if(I.fixList!==undefined&&(inc||isL&&a.isTest))recs(A[I.fixList]).map(x=>F(x)).filter(f=>['released','closed'].includes(f.processState)&&Number(f.attitudePct)>0&&Number(f.performancePct)>0&&Number(f.attitudePct)<60&&Number(f.performancePct)<60&&(!isL||a.isTest&&String(f.leaderId)===a.id)).forEach(f=>cands.push({evaluationId:f.evaluationId,employeeId:String(f.employeeId),employeeName:f.employeeName||'',area:f.area||'',position:f.position||'',periodId:String(f.periodId),leaderId:f.leaderId?String(f.leaderId):null,quadrant:1,status:'pending_activation',isDemo:true}));
  cands=cands.filter(c=>!recs(A[I.cases]).some(o=>String(F(o).employeeId)===c.employeeId&&String(F(o).periodId)===c.periodId));
  if(isL)cands=cands.filter(c=>!c.isDemo||a.isTest);
  if(R==='me')S.resp=ok(200,{canAccess:!isL||out.length>0||cands.length>0,role:a.role,user:{id:a.id,name:a.name}});
  else {
  const fl=qy.leader?String(qy.leader):null,fa=qy.area?String(qy.area):null,fs=qy.status?String(qy.status):null,fe=qy.employee?String(qy.employee).toLowerCase().slice(0,60):null;
  const keep=c=>(!fl||c.leaderId===fl)&&(!fa||c.area===fa)&&(!fs||c.status===fs)&&(!fe||String(c.employeeId).toLowerCase().includes(fe)||String(c.employeeName||'').toLowerCase().includes(fe));
  const cl=out.filter(keep),cd=cands.filter(keep);
  const dash=(x,y)=>{const cn=st=>x.filter(c=>c.status===st).length,mm=x.filter(c=>c.status!=='cancelled').flatMap(c=>c.milestones);return {totalBlackSpot:x.length+y.length,pendingEnable:y.length,awaitingGoals:cn('awaiting_goals'),active:cn('active'),dueSoon:mm.filter(m=>m.dueSoon).length,overdue:mm.filter(m=>m.state==='overdue').length,awaitingValidation:cn('awaiting_do'),closed:cn('closed'),cancelled:cn('cancelled')};};
  const lm={};out.forEach(c=>{if(c.leaderId)lm[c.leaderId]=c.leaderName||lm[c.leaderId]||c.leaderId;});cands.forEach(c=>{if(c.leaderId&&!lm[c.leaderId])lm[c.leaderId]=c.leaderId;});
  const facets={areas:[...new Set(out.concat(cands).map(c=>c.area).filter(Boolean))].sort(),leaders:Object.keys(lm).sort().map(id=>({id,name:lm[id]})),statuses:['pending_activation','awaiting_goals','active','awaiting_do','closed','cancelled']};
  const dReal=a.role==='do'?dash(cl.filter(c=>!c.isDemo),cd.filter(c=>!c.isDemo)):null;
  const tc=cl.filter(c=>c.isDemo),tk=cd.filter(c=>c.isDemo);
  const dTest=(a.role==='do'&&(tc.length||tk.length))?dash(tc,tk):null;
  S.resp=ok(200,{role:a.role,cases:cl,candidates:cd,dashboard:dReal,dashboardTest:dTest,facets:a.role==='do'?facets:null,today:td,truncated:recs(A[I.cases]).length>=100});
  }
 }
 else if(['detail','goals','reviews','close','evidenceUpload'].includes(R)){
  const cr=recs(A[I.case])[0];
  if(!cr)S.done=er(404,'not_found','Expediente no encontrado.');
  else if(!canSee(S,cr))forbid();
  else{const c=caseView(cr);const td=tdc(c);const goals=recs(A[I.goals]).map(x=>F(x)).sort((x,y)=>String(x.goalId).localeCompare(String(y.goalId)));const revs=recs(A[I.rev]);const evdAll=recs(A[I.evd]);const evd=evdAll.filter(x=>F(x).status==='active');const isL=a.role==='leader',isDO=a.role==='do';
   const mil=msOf(c,revs,td);const d15=mil[0].state==='completed',d30=mil[1].state==='completed';
   if(R==='detail'){
    const rv=n=>revs.filter(x=>String(F(x).milestone)===String(n)).map(x=>({goalId:F(x).goalId,actual:F(x).actual,progressPct:F(x).progressPct,outcome:F(x).outcome,evidenceIds:F(x).evidenceIds,notes:F(x).notes,correctiveActions:F(x).correctiveActions||'',conclusion:F(x).conclusion||'',completedBy:F(x).completedBy,completedAt:F(x).completedAt,overdue:!!F(x).overdue}));
    S.resp=ok(200,{case:c,goals:goals.map(g=>({goalId:g.goalId,competency:g.competencyCode,objective:g.objective,indicator:g.indicator,baseline:g.baseline,target:g.target,actions:g.actions,expectedEvidence:g.expectedEvidence})),reviews:{15:rv(15),30:rv(30)},evidence:evd.map(x=>({evidenceId:F(x).evidenceId,goalId:F(x).goalId,milestone:F(x).milestone,fileName:F(x).fileName,mime:F(x).mime,sizeBytes:F(x).sizeBytes,uploadedBy:F(x).uploadedBy,uploadedAt:F(x).uploadedAt})),milestones:mil,dayCounter:c.startDate?{elapsed:diff(td,c.startDate),total:30}:null,
     actions:{canRegisterGoals:isL&&c.status==='awaiting_goals',canReview15:isL&&c.status==='active'&&!d15&&td>=c.due15,canReview30:isL&&c.status==='active'&&d15&&!d30&&td>=c.due30,canUploadEvidence:isL&&c.status==='active',canClose:isDO&&c.status==='awaiting_do'&&!!c.due30&&td>=c.due30&&d15&&d30},today:td});
   }
   else if(R==='goals'){
    const gs=b.goals,rev=Number(b.revision);
    if(c.status!=='awaiting_goals'||c.startDate)S.done=er(409,'already_registered','Los objetivos ya fueron registrados; el contador no se reinicia.');
    else if(rev!==c.revision)S.done=er(409,'revision_conflict','El expediente cambió; recarga e inténtalo de nuevo.');
    else if(!Array.isArray(gs)||gs.length<1||gs.length>5)S.done=er(422,'validation','Registra de 1 a 5 objetivos SMART.');
    else{const flds=['competency','objective','indicator','baseline','target','action','expectedEvidence'];
     const bad=gs.find(g=>!g||flds.some(k=>!nz(g[k])||nz(g[k]).length>2000));
     const codes=c.competencies.map(x=>x.code);
     if(bad)S.done=er(422,'validation','Completa todos los campos del objetivo SMART (competencia, objetivo, indicador, línea base, meta, acciones y evidencia esperada).');
     else if(codes.length&&gs.some(g=>!codes.includes(nz(g.competency))))S.done=er(422,'validation','La competencia no pertenece a la evaluación.');
     else{goals.forEach(g=>{const gr=recs(A[I.goals]).find(x=>F(x).goalId===g.goalId);if(gr)W.push(DELq(T.goals,gr.id));});
      W.push(POSTq(T.goals,gs.map((g,i)=>({goalKey:c.caseId+'|G'+(i+1),caseId:c.caseId,goalId:'G'+(i+1),competencyCode:nz(g.competency),objective:nz(g.objective),indicator:nz(g.indicator),baseline:nz(g.baseline),target:nz(g.target),actions:nz(g.action),expectedEvidence:nz(g.expectedEvidence),revision:1}))));
      W.push(PATCHq(T.cases,cr.id,{status:'active',startDate:td,due15:addD(td,15),due30:addD(td,30),registeredBy:a.id,registeredAt:S.nowIso,revision:c.revision+1}));
      W.push(audit(S,'goals',c.caseId,'ok','status,startDate,due15,due30','Objetivos registrados: '+gs.length,c.revision+1));
      S.resp=ok(201,{caseId:c.caseId,status:'active',startDate:td,due15:addD(td,15),due30:addD(td,30),revision:c.revision+1});}}
   }
   else if(R==='reviews'){
    const n=Number(b.milestone),en=b.entries,rev=Number(b.revision);const due=n===15?c.due15:c.due30;
    if(![15,30].includes(n))S.done=er(422,'validation','Hito inválido.');
    else if(c.status!=='active')S.done=er(409,'invalid_state','El plan no está en seguimiento.');
    else if(rev!==c.revision)S.done=er(409,'revision_conflict','El expediente cambió; recarga e inténtalo de nuevo.');
    else if((n===15&&d15)||(n===30&&d30))S.done=er(409,'already_registered','El seguimiento de este hito ya fue registrado.');
    else if(n===30&&!d15)S.done=er(422,'prerequisite','Registra primero el seguimiento del día 15.');
    else if(!due||td<due)S.done=er(422,'too_early','El seguimiento estará disponible a partir de '+due+'.');
    else if(!Array.isArray(en)||en.length!==goals.length)S.done=er(422,'validation','Registra un avance por objetivo.');
    else if(n===30&&!nz(b.conclusion))S.done=er(422,'validation','La conclusión del día 30 es obligatoria.');
    else{const evIds=evd.map(x=>F(x).evidenceId);let msg=null;const rows=[];
     for(const g of goals){const e=en.find(x=>x&&x.goalId===g.goalId);
      if(!e){msg='Falta el avance del objetivo '+g.goalId+'.';break;}
      const pc=Number(e.progressPct);const ids=Array.isArray(e.evidenceIds)?e.evidenceIds.map(nz):[];
      if(!nz(e.actual)||!nz(e.notes)){msg='Captura resultado y observaciones de cada objetivo.';break;}
      if(!['on_track','partial','not_met','met'].includes(e.outcome)){msg='Selecciona la valoración de cada objetivo.';break;}
      if(!(pc>=0&&pc<=100)){msg='El avance respecto a la meta debe estar entre 0 y 100.';break;}
      if(!ids.length||ids.some(i=>!evIds.includes(i))){msg='Adjunta evidencia documental válida de este expediente en cada objetivo.';break;}
      if(['partial','not_met'].includes(e.outcome)&&!nz(e.correctiveActions)){msg='Registra las acciones correctivas del objetivo '+g.goalId+'.';break;}
      rows.push({reviewKey:c.caseId+'|'+n+'|'+g.goalId,caseId:c.caseId,milestone:String(n),goalId:g.goalId,actual:nz(e.actual),progressPct:pc,outcome:e.outcome,evidenceIds:ids.join(','),notes:nz(e.notes),correctiveActions:nz(e.correctiveActions),conclusion:n===30?nz(b.conclusion):'',completedBy:a.id,completedAt:S.nowIso,dueDate:due,overdue:td>due,requestId:b.requestId,revision:c.revision+1});}
     if(msg)S.done=er(422,'validation',msg);
     else{W.push(POSTq(T.rev,rows));
      W.push(PATCHq(T.cases,cr.id,Object.assign({revision:c.revision+1},n===30?{status:'awaiting_do'}:{})));
      W.push(audit(S,'reviews',c.caseId,'ok','milestone='+n+(td>due?',late':''),'Seguimiento día '+n+(td>due?' (tardío)':''),c.revision+1));
      S.resp=ok(201,{caseId:c.caseId,milestone:n,late:td>due,status:n===30?'awaiting_do':'active',revision:c.revision+1});}}
   }
   else if(R==='close'){
    const rev=Number(b.revision);
    if(c.status!=='awaiting_do'||!d15||!d30)S.done=er(409,'invalid_state','Se requieren ambos seguimientos registrados.');
    else if(!c.due30||td<c.due30)S.done=er(422,'too_early','El cierre solo está disponible a partir del día 30.');
    else if(rev!==c.revision)S.done=er(409,'revision_conflict','El expediente cambió; recarga e inténtalo de nuevo.');
    else if(!['improved','continue_monitoring','not_met'].includes(b.decision)||nz(b.notes).length<10)S.done=er(422,'validation','Documenta la decisión y una justificación de al menos 10 caracteres.');
    else{W.push(PATCHq(T.cases,cr.id,{status:'closed',closureDecision:b.decision,closureNotes:nz(b.notes),closedBy:a.id,closedAt:S.nowIso,revision:c.revision+1}));
     W.push(audit(S,'close',c.caseId,'ok','status,closureDecision','Cierre: '+b.decision,c.revision+1));
     S.resp=ok(200,{caseId:c.caseId,status:'closed',decision:b.decision,revision:c.revision+1});}
   }
   else if(R==='evidenceUpload'){
    const MIMES=['application/pdf','image/png','image/jpeg','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','text/plain'];
    const b64=nz(b.contentBase64),fn=nz(b.fileName).replace(/[^A-Za-z0-9._ -]/g,'_').slice(0,120);const size=Math.floor(b64.length*3/4)-(b64.endsWith('==')?2:(b64.endsWith('=')?1:0));
    const gid=nz(b.goalId||'general'),ms=nz(b.milestone||'general');
    if(c.status!=='active')S.done=er(409,'invalid_state','Solo se cargan evidencias con el plan en seguimiento.');
    else if(!fn||!MIMES.includes(b.mime))S.done=er(422,'validation','Tipo de archivo no permitido (PDF, PNG, JPG, DOCX, XLSX o TXT).');
    else if(!/^[A-Za-z0-9+/]+={0,2}$/.test(b64)||size<=0)S.done=er(422,'validation','Contenido de archivo inválido.');
    else if(size>4500000)S.done=er(413,'too_large','El archivo excede 4.5 MB.');
    else if(gid!=='general'&&!goals.some(g=>g.goalId===gid))S.done=er(422,'validation','El objetivo no pertenece al expediente.');
    else if(!['15','30','general'].includes(ms))S.done=er(422,'validation','Hito inválido.');
    else{const sha=require('crypto').createHash('sha256').update(Buffer.from(b64,'base64')).digest('hex');const dup=evdAll.find(x=>F(x).sha256===sha&&F(x).status!=='removed');
     if(dup)S.resp=ok(200,{evidenceId:F(dup).evidenceId,duplicate:true,recordId:dup.id,needsUpload:F(dup).status!=='active'&&!(F(dup).file||[]).length&&Date.now()-Date.parse(dup.createdTime)>60000});
     else{const id='EVD-'+require('crypto').randomBytes(6).toString('hex');
      W.push(POSTq(T.evd,[{evidenceId:id,caseId:c.caseId,goalId:gid,milestone:ms,fileName:fn,mime:b.mime,sizeBytes:size,sha256:sha,uploadedBy:a.id,uploadedAt:S.nowIso}]));
      W.push(audit(S,'evidenceUpload',c.caseId,'ok','evidence',id+' '+fn+' '+size+'B',c.revision));
      S.resp=ok(201,{evidenceId:id,fileName:fn,sizeBytes:size,needsUpload:true});S.evidenceCreate=true;}}
   }
  }
 }
 else if(R==='activate'){
  const ex=recs(r[B.cases]);
  if(S.ev.fix&&(!a.isTest||String(S.ev.fix.leaderId)!==a.id))forbid();
  else if(!S.ev.fix&&![...new Set(recs(r[B.asg]).map(x=>String(F(x)['Número de líder'])))].every(x=>x===a.id))forbid();
  else if(ex.length)S.done=er(409,'duplicate','Ya existe un expediente PIP para este colaborador y periodo.');
  else if(S.ev.fix){const ff=S.ev.fix,ev=S.ev,cid='PIP-'+ev.emp+'-'+ev.per.replace(/[^A-Za-z0-9]/g,'');let snap=[];try{snap=JSON.parse(ff.competencies||'[]');}catch(e){}
   W.push(POSTq(T.cases,[{caseId:cid,uniqueKey:TEN+'|'+ev.per+'|'+ev.emp,tenant:TEN,periodId:ev.per,evaluationId:ev.id,employeeId:ev.emp,employeeName:ff.employeeName||'',area:ff.area||'',position:ff.position||'',leaderId:String(ff.leaderId||''),leaderName:ff.leaderName||'',quadrantSnapshot:1,originalAttitudePct:ev.a,originalPerformancePct:ev.d,originalResultSource:ev.id,originalResultSnapshotAt:S.nowIso,evaluationReleaseState:ev.st,competencySnapshot:JSON.stringify(snap),status:'awaiting_goals',activatedBy:a.id,activatedAt:S.nowIso,isDemo:true,testClockOffsetDays:0,revision:1}]));
   W.push(audit(S,'activate',cid,'ok','case','Habilitado (sintético STG) desde '+ev.id,1));
   S.resp=ok(201,{caseId:cid,status:'awaiting_goals',startDate:null,message:'Expediente habilitado. El contador inicia cuando el líder confirme los objetivos.'});S.newCase=cid;S.uk=TEN+'|'+ev.per+'|'+ev.emp;}
  else if(!(recs(r[B.self])[0]&&['released','closed'].includes(F(recs(r[B.self])[0])['Estado general del proceso'])))S.done=er(422,'not_eligible','La evaluación no tiene resultado liberado o cerrado.');
  else{const em=recs(r[B.emp])[0],ag=recs(r[B.asg]),ld=recs(r[B.ldr])[0];
   const leaders=[...new Set(ag.map(x=>String(F(x)['Número de líder'])))];
   if(!em||F(em)['Estatus empleado']!=='Activo')S.done=er(422,'not_eligible','Colaborador no activo.');
   else if(leaders.length!==1)S.done=er(422,'no_leader','El colaborador debe tener exactamente un líder directo con asignación activa.');
   else if(leaders[0]!==a.id)forbid();
   else{const ef=F(em);const lid=leaders[0];const lname=ld&&String(F(ld)['Número de empleado'])===lid?F(ld)['Nombre completo']:'';
    const cat={};recs(r[B.prg]).forEach(x=>{cat[F(x)['ID Competencia']]=F(x)['Nombre'];});
    let sc=recs(r[B.rsp]).map(x=>F(x)).filter(x=>!String(x['Evaluador (rol)']||'').match(/auto/i)).map(x=>({code:x['ID Competencia'],score:Number(x['Valor']),section:x['Sección']&&x['Sección'].name||x['Sección']||''})).filter(x=>x.code&&Number.isFinite(x.score)).sort((x,y)=>x.score-y.score);
    let low=sc.filter(x=>x.score<=2);if(low.length<1)low=sc.slice(0,5);
    const snap=low.slice(0,8).map(x=>({code:x.code,name:cat[x.code]||x.code,score:x.score,section:x.section}));
    const ev=S.ev,cid='PIP-'+ev.emp+'-'+ev.per.replace(/[^A-Za-z0-9]/g,'');
    W.push(POSTq(T.cases,[{caseId:cid,uniqueKey:TEN+'|'+ev.per+'|'+ev.emp,tenant:TEN,periodId:ev.per,evaluationId:ev.id,employeeId:ev.emp,employeeName:ef['Nombre completo']||'',area:ef['Área']||'',position:ef['Puesto']||'',leaderId:lid,leaderName:lname,quadrantSnapshot:1,originalAttitudePct:ev.a,originalPerformancePct:ev.d,originalResultSource:ev.id,originalResultSnapshotAt:S.nowIso,evaluationReleaseState:F(recs(r[B.self])[0])['Estado general del proceso'],competencySnapshot:JSON.stringify(snap),status:'awaiting_goals',activatedBy:a.id,activatedAt:S.nowIso,isDemo:false,revision:1}]));
    W.push(audit(S,'activate',cid,'ok','case','Habilitado desde '+ev.id,1));
    S.resp=ok(201,{caseId:cid,status:'awaiting_goals',startDate:null,message:'Expediente habilitado. El contador inicia cuando el líder confirme los objetivos.'});S.newCase=cid;S.uk=TEN+'|'+ev.per+'|'+ev.emp;}}}
 else if(R==='evidenceDownload'){
  const e=S.evd,cr=recs(r[B.case])[0];
  if(!cr||!canSee(S,cr)||F(e).status!=='active'||!(F(e).file||[]).length)S.done=er(!cr?404:403,!cr?'not_found':'forbidden','No tienes acceso a esta evidencia.');
  else{W.push(audit(S,'evidenceDownload',F(e).caseId,'ok','','Descarga '+F(e).evidenceId,0));S.resp=ok(200,{fileName:F(e).fileName,mime:F(e).mime,url:F(e).file[0].url});}
 }
}
S.w=W;
return (W.length?W:[NOOP()]).map(q=>({json:Object.assign({},q,{state:S})}));


