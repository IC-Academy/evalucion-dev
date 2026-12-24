const E=$('Entrada').first().json;
const now=new Date();
const S={t0:Date.now(),ctx:{route:E.route,method:E.method,tokenHash:E.tokenHash||'',params:E.params||{},query:E.query||{},body:E.body||{}},today:mx(now),nowIso:now.toISOString(),done:null,w:[]};
let qs;
if(!/^[a-f0-9]{64}$/.test(S.ctx.tokenHash)){S.done=er(401,'unauthorized','Sesión no válida.');qs=[NOOP()];}
else qs=[G(MX,T.ses,{filterByFormula:"{Hash del token}='"+S.ctx.tokenHash+"'",maxRecords:1})];
return qs.map(q=>({json:Object.assign({},q,{state:S})}));
