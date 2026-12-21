import { workflow, node, trigger, expr } from '@n8n/workflow-sdk';
const L0 = `const MX='appig2ktTos57y3Fz',PIP='app0xK1xwZ0VjGvsJ',TEN='EDD_MX';`;
const L1 = `const T={ses:'tbl8Yc86WuV9au89Q',emp:'tblxFKAfHHLUO1m70',asg:'tblHBntaSc07LywtO',ev:'tblPREsH9rDblIHpO',rsp:'tblluzBf0rgPo6fdw',prg:'tblnTJsQFisSWR6jk',cases:'tblRUMgk0V8409dks',goals:'tblP947H3jBahNLPp',rev:'tblP7LHTMotZEaJIl',evd:'tblhj3ZAN6OV69nCb',out:'tbl7toxMTZ7gUGkRw',aud:'tblxcap2YptGTjdva'};`;
const L2 = `const esc=s=>String(s==null?'':s).replace(/\\\\/g,'\\\\\\\\').replace(/'/g,"\\\\'");`;
const L3 = `const G=(b,t,p)=>{const a=[];for(const k of Object.keys(p||{})){const v=p[k];if(Array.isArray(v))v.forEach(x=>a.push(encodeURIComponent(k)+'='+encodeURIComponent(x)));else a.push(encodeURIComponent(k)+'='+encodeURIComponent(v));}return {method:'GET',url:'https://api.airtable.com/v0/'+b+'/'+t+(a.length?'?'+a.join('&'):'')};};`;
const L4 = `const NOOP=()=>G(PIP,T.cases,{maxRecords:1,'fields[]':['caseId']});`;
const L5 = `const POSTq=(t,rs)=>({method:'POST',url:'https://api.airtable.com/v0/'+PIP+'/'+t,body:{typecast:true,records:rs.map(x=>({fields:x}))}});`;
const L6 = `const PATCHq=(t,id,x)=>({method:'PATCH',url:'https://api.airtable.com/v0/'+PIP+'/'+t,body:{typecast:true,records:[{id,fields:x}]}});`;
const L7 = `const DELq=(t,id)=>({method:'DELETE',url:'https://api.airtable.com/v0/'+PIP+'/'+t+'?records%5B%5D='+id});`;
const L8 = `const recs=r=>(r&&Array.isArray(r.records))?r.records:[];`;
const L9 = `const F=r=>(r&&r.fields)||{};`;
const L10 = `const ok=(code,data)=>({code,body:{ok:true,data}});`;
const L11 = `const er=(code,c,m)=>({code,body:{ok:false,error:{code:c,message:m}}});`;
const L12 = `const mx=d=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Mexico_City',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);`;
const L13 = `const addD=(s,n)=>{const x=new Date(s+'T00:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);};`;
const L14 = `const diff=(a,b)=>Math.round((Date.parse(a+'T00:00:00Z')-Date.parse(b+'T00:00:00Z'))/864e5);`;
const L16 = `const ID_RE=/^PIP-[A-Za-z0-9_-]{4,60}$/,RQ_RE=/^[A-Za-z0-9_-]{8,64}$/;`;
const L19 = `const caseView=rec=>{const c=F(rec);return {recordId:rec.id,caseId:c.caseId,employeeId:c.employeeId,employeeName:c.employeeName,area:c.area,position:c.position,leaderId:c.leaderId,leaderName:c.leaderName,periodId:c.periodId,evaluationId:c.evaluationId,quadrant:c.quadrantSnapshot,status:c.status,activatedAt:c.activatedAt||null,startDate:c.startDate||null,due15:c.due15||null,due30:c.due30||null,closureDecision:c.closureDecision||null,closureNotes:c.closureNotes||null,closedAt:c.closedAt||null,isDemo:!!c.isDemo,revision:c.revision||1,competencies:(()=>{try{return JSON.parse(c.competencySnapshot||'[]');}catch(e){return[];}})()};};`;
const L20 = `const msOf=(cv,revs,today)=>[15,30].map(n=>{const due=cv['due'+n];const rv=revs.filter(x=>String(F(x).milestone)===String(n));const done=rv.length>0;const late=done&&rv.some(x=>F(x).overdue);const days=due?diff(due,today):null;return {milestone:n,dueDate:due,state:done?'completed':(!due?'not_started':(today<due?'pending':(today===due?'due':'overdue'))),completedLate:late,daysRemaining:days,dueSoon:!done&&!!due&&days>=0&&days<=3,completedAt:done?(F(rv[0]).completedAt||null):null};});`;
const L21 = `const audit=(S,action,caseId,res,fields,detail,rev)=>POSTq(T.aud,[{eventId:'AUD-'+Date.now()+'-'+Math.random().toString(36).slice(2,8),caseId:caseId||'',action,actorId:(S.actor&&S.actor.id)||'',actorRole:(S.actor&&S.actor.role)||'',timestamp:S.nowIso,requestId:S.ctx.body&&S.ctx.body.requestId||'',revision:rev||0,fieldsChanged:fields||'',result:res,detail:String(detail||'').slice(0,500)}]);`;
const L22 = `const canSee=(S,c)=>S.actor.role==='do'||(S.actor.role==='leader'&&F(c).leaderId===S.actor.id);`;
const cr = { airtableTokenApi: { id: 'BoYM4dyfG4DmBVuV', name: 'Airtable Personal Access Token account' } };
const gp = { method: expr('{{ $json.method }}'), url: expr('{{ $json.url }}'), authentication: 'predefinedCredentialType', nodeCredentialType: 'airtableTokenApi', sendBody: expr('{{ $json.method === "POST" || $json.method === "PATCH" }}'), specifyBody: 'json', jsonBody: expr('{{ JSON.stringify($json.body || {}) }}'), options: { response: { response: { neverError: true } }, timeout: 30000 } };
const entrada = trigger({ type: 'n8n-nodes-base.executeWorkflowTrigger', version: 1.1, config: { name: 'Entrada', position: [0,200], parameters: { inputSource: 'passthrough' } } });
const P0 = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'P0', position: [300,200], parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode: `${L0}
${L1}
${L3}
${L4}
${L10}
${L11}
${L12}
const E=$('Entrada').first().json;
const now=new Date();
const S={ctx:{route:E.route,method:E.method,tokenHash:E.tokenHash||'',params:E.params||{},query:E.query||{},body:E.body||{}},today:mx(now),nowIso:now.toISOString(),done:null,w:[]};
let qs;
if(!/^[a-f0-9]{64}$/.test(S.ctx.tokenHash)){S.done=er(401,'unauthorized','Sesión no válida.');qs=[NOOP()];}
else qs=[G(MX,T.ses,{filterByFormula:"{Hash del token}='"+S.ctx.tokenHash+"'",maxRecords:1})];
return qs.map(q=>({json:Object.assign({},q,{state:S})}));
` } } });
const G0 = node({ type: 'n8n-nodes-base.httpRequest', version: 4.2, config: { name: 'G0', position: [600,200], credentials: cr, parameters: gp } });
const P1 = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'P1', position: [900,200], parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode: `${L0}
${L1}
${L2}
${L3}
${L4}
${L8}
${L9}
${L10}
${L11}
const S=$('P0').first().json.state;const r=$input.all().map(i=>i.json);
if(!S.done){const s=recs(r[0])[0];const sf=s?F(s):null;
 if(!sf||!sf['Activa']||new Date(sf['Vence']).getTime()<Date.now())S.done=er(401,'session_expired','Sesión no válida o expirada.');
 else S.empId=String(sf['Número de empleado']);}
const q=S.done?NOOP():G(MX,T.emp,{filterByFormula:"{Número de empleado}='"+esc(S.empId)+"'",maxRecords:1});
return [{json:Object.assign({},q,{state:S})}];
` } } });
const G1 = node({ type: 'n8n-nodes-base.httpRequest', version: 4.2, config: { name: 'G1', position: [1200,200], credentials: cr, parameters: gp } });
const P2 = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'P2', position: [1500,200], parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode: `${L0}
${L1}
${L2}
${L3}
${L4}
${L8}
${L9}
${L10}
${L11}
${L16}
const S=$('P1').first().json.state;const r=$input.all().map(i=>i.json);
const R=S.ctx.route,b=S.ctx.body,p=S.ctx.params;
if(!S.done){const e=recs(r[0])[0];const ef=e?F(e):null;
 if(!ef||ef['Estatus empleado']!=='Activo')S.done=er(401,'unauthorized','Sesión no válida.');
 else{const role=ef['Rol plataforma']==='Administrador'?'do':((ef['Puede evaluar']||ef['Rol plataforma']==='Líder')?'leader':'employee');
  S.actor={id:String(ef['Número de empleado']),name:ef['Nombre completo']||'',email:ef['Correo corporativo']||'',role,isTest:!!ef['Registro de prueba']};
  if(role==='employee')S.done=er(403,'forbidden','Sin acceso al módulo PIP.');}}
const DOONLY=['activate','close'],LEADONLY=['goals','reviews','evidenceUpload'];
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
 const byCase=()=>{const c="{caseId}='"+esc(p.id)+"'";S.idx.case=qs.length;qs.push(G(PIP,T.cases,{filterByFormula:c,maxRecords:1}));S.idx.goals=qs.length;qs.push(G(PIP,T.goals,{filterByFormula:c,pageSize:20}));S.idx.rev=qs.length;qs.push(G(PIP,T.rev,{filterByFormula:c,pageSize:50}));S.idx.evd=qs.length;qs.push(G(PIP,T.evd,{filterByFormula:c,pageSize:100}));};
 if(R==='me'){if(a.role==='leader'){S.idx.cases=0;qs.push(G(PIP,T.cases,{filterByFormula:"AND({leaderId}='"+esc(a.id)+"',{status}!='',NOT({isDemo}))",maxRecords:1,'fields[]':['caseId']}));}}
 else if(R==='list'){S.idx.cases=qs.length;
  if(a.role==='do'){qs.push(G(PIP,T.cases,{pageSize:100}));S.idx.cand=qs.length;qs.push(G(MX,T.ev,{filterByFormula:"AND({Tipo}='Líder',OR({Estado general del proceso}='released',{Estado general del proceso}='closed'),{Actitud (backend)}>0,{Desempeño (backend)}>0,{Actitud (backend)}<60,{Desempeño (backend)}<60,NOT({Registro de prueba}))",pageSize:100}));}
  else qs.push(G(PIP,T.cases,{filterByFormula:"{leaderId}='"+esc(a.id)+"'",pageSize:100}));}
 else if(R==='detail'||R==='close'||R==='goals'||R==='reviews'||R==='evidenceUpload'){byCase();if(POSTR.includes(R))reqAud();}
 else if(R==='activate'){reqAud();S.idx.ev=qs.length;qs.push(G(MX,T.ev,{filterByFormula:"AND({ID Evaluación}='"+esc(b.evaluationId)+"',{Tipo}='Líder')",maxRecords:1}));}
 else if(R==='evidenceDownload'){S.idx.evd=0;qs.push(G(PIP,T.evd,{filterByFormula:"{evidenceId}='"+esc(p.id)+"'",maxRecords:1}));}
 else S.done=er(404,'not_found','Ruta no encontrada.');}
if(!qs.length)qs=[NOOP()];
S.A=null;return qs.map(q=>({json:Object.assign({},q,{state:S})}));
` } } });
const G2 = node({ type: 'n8n-nodes-base.httpRequest', version: 4.2, config: { name: 'G2', position: [1800,200], credentials: cr, parameters: gp } });
const P3 = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'P3', position: [2100,200], parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode: `${L0}
${L1}
${L2}
${L3}
${L4}
${L8}
${L9}
${L10}
${L11}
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
` } } });
const G3 = node({ type: 'n8n-nodes-base.httpRequest', version: 4.2, config: { name: 'G3', position: [2400,200], credentials: cr, parameters: gp } });
const P4 = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'P4', position: [2700,200], parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode: `${L0}
${L1}
${L3}
${L4}
${L5}
${L6}
${L7}
${L8}
${L9}
${L10}
${L11}
${L13}
${L14}
${L19}
${L20}
${L21}
${L22}
const S=$('P3').first().json.state;const r=$input.all().map(i=>i.json);
const R=S.ctx.route,b=S.ctx.body,p=S.ctx.params,qy=S.ctx.query,I=S.idx,B=S.idxB||{},A=S.A||[],a=S.actor,td=S.today;
let W=[];S.resp=null;
const nz=v=>String(v==null?'':v).trim();
const forbid=()=>{S.done=er(403,'forbidden','No tienes acceso a este expediente.');};
if(!S.done){
 if(R==='me'){
  if(a.role==='do')S.resp=ok(200,{canAccess:true,role:'do',user:{id:a.id,name:a.name}});
  else{const has=recs(A[I.cases]).length>0;S.resp=ok(200,{canAccess:has,role:'leader',user:{id:a.id,name:a.name}});}
 }
 else if(R==='list'){
  const inc=String(qy.includeDemo||'')==='1';
  let cs=recs(A[I.cases]).map(x=>caseView(x));if(!inc)cs=cs.filter(c=>!c.isDemo);
  const revs=recs(r[B.rev]);const out=cs.map(c=>Object.assign(c,{milestones:msOf(c,revs.filter(x=>F(x).caseId===c.caseId),td)}));
  let cands=[];
  if(a.role==='do'){const emps={};recs(r[B.emp]).forEach(x=>{emps[String(F(x)['Número de empleado'])]=F(x);});const asg={};recs(r[B.asg]).forEach(x=>{asg[String(F(x)['Número de empleado'])+'|'+F(x)['Periodo']]=F(x);});
   cands=recs(A[I.cand]).map(x=>F(x)).map(e=>{const id=String(e['Número de empleado (colaborador)']),per=String(e['Periodo']);const em=emps[id]||{};const ag=asg[id+'|'+per]||{};return {evaluationId:e['ID Evaluación'],employeeId:id,employeeName:em['Nombre completo']||'',area:em['Área']||'',position:em['Puesto']||'',periodId:per,leaderId:ag['Número de líder']?String(ag['Número de líder']):null,quadrant:1,status:'pending_activation'};})
    .filter(c=>!out.some(o=>o.employeeId===c.employeeId&&o.periodId===c.periodId));}
  const fl=qy.leader?String(qy.leader):null,fa=qy.area?String(qy.area):null,fs=qy.status?String(qy.status):null;
  const keep=c=>(!fl||c.leaderId===fl)&&(!fa||c.area===fa)&&(!fs||c.status===fs);
  const cl=out.filter(keep),cd=cands.filter(keep);
  const cnt=s=>cl.filter(c=>c.status===s).length;
  const ms=cl.flatMap(c=>c.milestones);
  S.resp=ok(200,{role:a.role,cases:cl,candidates:cd,dashboard:a.role==='do'?{totalBlackSpot:cl.length+cd.length,pendingEnable:cd.length,awaitingGoals:cnt('awaiting_goals'),active:cnt('active'),dueSoon:ms.filter(m=>m.dueSoon).length,overdue:ms.filter(m=>m.state==='overdue').length,awaitingValidation:cnt('awaiting_do'),closed:cnt('closed')}:null,today:td,truncated:recs(A[I.cases]).length>=100});
 }
 else if(['detail','goals','reviews','close','evidenceUpload'].includes(R)){
  const cr=recs(A[I.case])[0];
  if(!cr)S.done=er(404,'not_found','Expediente no encontrado.');
  else if(!canSee(S,cr))forbid();
  else{const c=caseView(cr);const goals=recs(A[I.goals]).map(x=>F(x)).sort((x,y)=>String(x.goalId).localeCompare(String(y.goalId)));const revs=recs(A[I.rev]);const evdAll=recs(A[I.evd]);const evd=evdAll.filter(x=>F(x).status==='active');const isL=a.role==='leader',isDO=a.role==='do';
   const mil=msOf(c,revs,td);const d15=mil[0].state==='completed',d30=mil[1].state==='completed';
   if(R==='detail'){
    const rv=n=>revs.filter(x=>String(F(x).milestone)===String(n)).map(x=>({goalId:F(x).goalId,actual:F(x).actual,progressPct:F(x).progressPct,outcome:F(x).outcome,evidenceIds:F(x).evidenceIds,notes:F(x).notes,correctiveActions:F(x).correctiveActions||'',conclusion:F(x).conclusion||'',completedBy:F(x).completedBy,completedAt:F(x).completedAt,overdue:!!F(x).overdue}));
    S.resp=ok(200,{case:c,goals:goals.map(g=>({goalId:g.goalId,competency:g.competencyCode,objective:g.objective,indicator:g.indicator,baseline:g.baseline,target:g.target,actions:g.actions,expectedEvidence:g.expectedEvidence})),reviews:{15:rv(15),30:rv(30)},evidence:evd.map(x=>({evidenceId:F(x).evidenceId,goalId:F(x).goalId,milestone:F(x).milestone,fileName:F(x).fileName,mime:F(x).mime,sizeBytes:F(x).sizeBytes,uploadedBy:F(x).uploadedBy,uploadedAt:F(x).uploadedAt})),milestones:mil,dayCounter:c.startDate?{elapsed:diff(td,c.startDate),total:30}:null,
     actions:{canRegisterGoals:isL&&c.status==='awaiting_goals',canReview15:isL&&c.status==='active'&&!d15&&td>=c.due15,canReview30:isL&&c.status==='active'&&d15&&!d30&&td>=c.due30,canUploadEvidence:isL&&c.status==='active',canClose:isDO&&c.status==='awaiting_do'},today:td});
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
    if(c.status!=='awaiting_do'||!d30)S.done=er(409,'invalid_state','Se requiere el seguimiento de 30 días registrado.');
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
     if(dup)S.resp=ok(200,{evidenceId:F(dup).evidenceId,duplicate:true,recordId:dup.id,needsUpload:F(dup).status!=='active'});
     else{const id='EVD-'+require('crypto').randomBytes(6).toString('hex');
      W.push(POSTq(T.evd,[{evidenceId:id,caseId:c.caseId,goalId:gid,milestone:ms,fileName:fn,mime:b.mime,sizeBytes:size,sha256:sha,uploadedBy:a.id,uploadedAt:S.nowIso}]));
      W.push(audit(S,'evidenceUpload',c.caseId,'ok','evidence',id+' '+fn+' '+size+'B',c.revision));
      S.resp=ok(201,{evidenceId:id,fileName:fn,sizeBytes:size,needsUpload:true});S.evidenceCreate=true;}}
   }
  }
 }
 else if(R==='activate'){
  const ex=recs(r[B.cases]);
  if(ex.length)S.done=er(409,'duplicate','Ya existe un expediente PIP para este colaborador y periodo.');
  else{const em=recs(r[B.emp])[0],ag=recs(r[B.asg]),ld=recs(r[B.ldr])[0];
   const leaders=[...new Set(ag.map(x=>String(F(x)['Número de líder'])))];
   if(!em||F(em)['Estatus empleado']!=='Activo')S.done=er(422,'not_eligible','Colaborador no activo.');
   else if(leaders.length!==1)S.done=er(422,'no_leader','El colaborador debe tener exactamente un líder directo con asignación activa.');
   else{const ef=F(em);const lid=leaders[0];const lname=ld&&String(F(ld)['Número de empleado'])===lid?F(ld)['Nombre completo']:'';
    const cat={};recs(r[B.prg]).forEach(x=>{cat[F(x)['ID Competencia']]=F(x)['Nombre'];});
    let sc=recs(r[B.rsp]).map(x=>F(x)).filter(x=>!String(x['Evaluador (rol)']||'').match(/auto/i)).map(x=>({code:x['ID Competencia'],score:Number(x['Valor']),section:x['Sección']&&x['Sección'].name||x['Sección']||''})).filter(x=>x.code&&Number.isFinite(x.score)).sort((x,y)=>x.score-y.score);
    let low=sc.filter(x=>x.score<=2);if(low.length<1)low=sc.slice(0,5);
    const snap=low.slice(0,8).map(x=>({code:x.code,name:cat[x.code]||x.code,score:x.score,section:x.section}));
    const ev=S.ev,cid='PIP-'+ev.emp+'-'+ev.per.replace(/[^A-Za-z0-9]/g,'');
    W.push(POSTq(T.cases,[{caseId:cid,uniqueKey:TEN+'|'+ev.per+'|'+ev.emp,tenant:TEN,periodId:ev.per,evaluationId:ev.id,employeeId:ev.emp,employeeName:ef['Nombre completo']||'',area:ef['Área']||'',position:ef['Puesto']||'',leaderId:lid,leaderName:lname,quadrantSnapshot:1,evaluationReleaseState:ev.st,competencySnapshot:JSON.stringify(snap),status:'awaiting_goals',activatedBy:a.id,activatedAt:S.nowIso,isDemo:!!(ev.demo||ef['Registro de prueba']),revision:1}]));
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
` } } });
const G4 = node({ type: 'n8n-nodes-base.httpRequest', version: 4.2, config: { name: 'G4', position: [3000,200], credentials: cr, parameters: gp } });
const P5 = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'P5', position: [3300,200], parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode: `${L0}
${L1}
${L2}
${L3}
${L4}
${L8}
${L10}
${L11}
const S=$('P4').first().json.state;const r=$input.all().map(i=>i.json);
if(!S.done&&S.w.length){const bad=r.findIndex(x=>x&&x.error);if(bad>=0){S.done=er(502,'write_failed','No se pudo guardar. Reintenta con el mismo requestId.');S.errDetail=(r[bad].error.type||r[bad].error.message||'').toString().slice(0,100);}
 else if(S.evidenceCreate){const rec=recs(r[0])[0];if(rec)S.resp.body.data.recordId=rec.id;}
 else if(S.newCase){S.createdId=(recs(r[0])[0]||{}).id;}}
const q=(!S.done&&S.newCase)?G(PIP,T.cases,{filterByFormula:"{uniqueKey}='"+esc(S.uk)+"'",pageSize:10}):NOOP();
return [{json:Object.assign({},q,{state:S})}];
` } } });
const G5 = node({ type: 'n8n-nodes-base.httpRequest', version: 4.2, config: { name: 'G5', position: [3600,200], credentials: cr, parameters: gp } });
const P6 = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'P6', position: [3900,200], parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode: `${L0}
${L1}
${L3}
${L4}
${L7}
${L8}
${L10}
${L11}
const S=$('P5').first().json.state;const r=$input.all().map(i=>i.json);
let qs=[NOOP()];
if(!S.done&&S.newCase){const rows=recs(r[0]).slice().sort((x,y)=>String(x.createdTime).localeCompare(String(y.createdTime))||String(x.id).localeCompare(String(y.id)));
 if(rows.length>1){const keep=rows[0].id;const mine=S.createdId;
  if(mine&&mine!==keep){qs=[DELq(T.cases,mine)];S.done=er(409,'duplicate','Ya existe un expediente PIP para este colaborador y periodo.');}}}
return qs.map(q=>({json:Object.assign({},q,{state:S})}));
` } } });
const G6 = node({ type: 'n8n-nodes-base.httpRequest', version: 4.2, config: { name: 'G6', position: [4200,200], credentials: cr, parameters: gp } });
const P7 = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'P7', position: [4500,200], parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode: `${L10}
${L11}
const S=$('P6').first().json.state;
const res=S.done||S.resp||er(500,'internal','Respuesta no determinada.');
return [{json:{code:res.code,body:res.body}}];
` } } });
export default workflow('pip-stg-engine', 'PIP STG — Engine (sub-workflow)')
  .add(entrada).to(P0).to(G0).to(P1).to(G1).to(P2).to(G2).to(P3).to(G3).to(P4).to(G4).to(P5).to(G5).to(P6).to(G6).to(P7);
