const S=$('P0').first().json.state;const r=$input.all().map(i=>i.json);
if(!S.done&&r.some(x=>x&&x.__rl))S.done=er(503,'service_unavailable','Servicio temporalmente no disponible. Intenta de nuevo en unos segundos.');
if(!S.done){const s=recs(r[0])[0];const sf=s?F(s):null;
 if(!sf||!sf['Activa']||new Date(sf['Vence']).getTime()<Date.now())S.done=er(401,'session_expired','Sesión no válida o expirada.');
 else S.empId=String(sf['Número de empleado']);}
const qs=S.done?[NOOP()]:[G(MX,T.emp,{filterByFormula:"{Número de empleado}='"+esc(S.empId)+"'",maxRecords:1}),G(PIP,T.tact,{filterByFormula:"AND({employeeId}='"+esc(S.empId)+"',{active})",maxRecords:1})];
return qs.map(q=>({json:Object.assign({},q,{state:S})}));
