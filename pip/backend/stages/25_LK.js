const S=$('P1').first().json.state;
if(S.lock)await new Promise(x=>setTimeout(x,700));
const q=S.lock?G(PIP,T.lock,{filterByFormula:"{lockKey}='"+esc(S.lock.key)+"'",pageSize:100}):NOOP();
return [{json:Object.assign({},q,{state:S})}];
