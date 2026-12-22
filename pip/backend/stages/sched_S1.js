const S=$('S0').first().json.state;const r=$input.all().map(i=>i.json);S.cases=recs(r[0]);S.outbox=recs(r[1]);S.admins=recs(r[2]).map(x=>F(x));S.truncated=r.length<3||r.some(x=>!x||!Array.isArray(x.records)||x.offset||x.error||x.statusCode>=400)||S.cases.length>=100||S.outbox.length>=100||S.admins.length>=50;
const act=S.cases.filter(x=>['active','awaiting_do','closed'].includes(F(x).status)).map(x=>F(x).caseId);
const lead=[...new Set(S.cases.map(x=>String(F(x).leaderId)))].slice(0,40);
if(new Set(S.cases.map(x=>String(F(x).leaderId))).size>40)S.truncated=true;
const qs=[];S.iR=null;S.iL=null;
if(act.length){S.iR=qs.length;qs.push(G(PIP,T.rev,{filterByFormula:"OR("+act.map(i=>"{caseId}='"+esc(i)+"'").join(',')+")",pageSize:100}));}
if(lead.length){S.iL=qs.length;qs.push(G(MX,T.emp,{filterByFormula:"OR("+lead.map(i=>"{Número de empleado}='"+esc(i)+"'").join(',')+")",pageSize:100}));}
if(!qs.length)qs.push(NOOP());
return qs.map(q=>({json:Object.assign({},q,{state:S})}));

