const S=$('S0').first().json.state;const r=$input.all().map(i=>i.json);S.cases=recs(r[0]);S.outbox=recs(r[1]);S.admins=recs(r[2]).map(x=>F(x));
const act=S.cases.filter(x=>F(x).status==='active').map(x=>F(x).caseId);
const lead=[...new Set(S.cases.map(x=>String(F(x).leaderId)))].slice(0,40);
const qs=[];S.iR=null;S.iL=null;
if(act.length){S.iR=qs.length;qs.push(G(PIP,T.rev,{filterByFormula:"OR("+act.map(i=>"{caseId}='"+esc(i)+"'").join(',')+")",pageSize:100}));}
if(lead.length){S.iL=qs.length;qs.push(G(MX,T.emp,{filterByFormula:"OR("+lead.map(i=>"{Número de empleado}='"+esc(i)+"'").join(',')+")",pageSize:100}));}
if(!qs.length)qs.push(NOOP());
return qs.map(q=>({json:Object.assign({},q,{state:S})}));
