const S=$('P0').first().json.state;const r=$input.all().map(i=>i.json);
if(!S.done&&r.some(x=>x&&x.__rl))S.done=er(503,'service_unavailable','Servicio temporalmente no disponible. Intenta de nuevo en unos segundos.');
if(!S.done){const s=recs(r[0])[0];const sf=s?F(s):null;
 if(!sf||!sf['Activa']||new Date(sf['Vence']).getTime()<Date.now())S.done=er(401,'session_expired','Sesión no válida o expirada.');
 else S.empId=String(sf['Número de empleado']);}
const qs=S.done?[NOOP()]:[G(MX,T.emp,{filterByFormula:"{Número de empleado}='"+esc(S.empId)+"'",maxRecords:1}),G(PIP,T.tact,{filterByFormula:"AND({employeeId}='"+esc(S.empId)+"',{active})",maxRecords:1})];
if(!S.done){const R0=S.ctx.route,b0=S.ctx.body||{},p0=S.ctx.params||{};const raw=(R0==='activate')?('e:'+b0.evaluationId):(['goals','reviews','close','evidenceUpload'].includes(R0))?('c:'+p0.id):'';
 if(raw&&/^[A-Za-z0-9:_-]{3,90}$/.test(raw)){S.lock={key:raw,owner:Math.random().toString(36).slice(2)+Date.now().toString(36),rec:null,stale:[]};
  qs.push({method:'POST',url:'https://api.airtable.com/v0/'+PIP+'/'+T.lock,body:{records:[{fields:{lockKey:S.lock.key,owner:S.lock.owner,route:R0}}]}});}}
return qs.map(q=>({json:Object.assign({},q,{state:S})}));
