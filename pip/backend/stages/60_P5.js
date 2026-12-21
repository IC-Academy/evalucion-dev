const S=$('P4b').first().json.state;const r=$input.all().map(i=>i.json);
if(!S.done&&S.w.length){const bad=r.findIndex(x=>x&&x.error);if(bad>=0){S.done=er(502,'write_failed','No se pudo guardar. Reintenta con el mismo requestId.');S.errDetail=(r[bad].error.type||r[bad].error.message||'').toString().slice(0,100);}
 else if(S.evidenceCreate){const rec=recs(r[0])[0];if(rec)S.resp.body.data.recordId=rec.id;}
 else if(S.newCase){S.createdId=(recs(r[0])[0]||{}).id;}}
if(!S.done&&S.race)await new Promise(x=>setTimeout(x,2500));
const q=(!S.done&&S.race&&S.race.t==='goals')?G(PIP,T.goals,{filterByFormula:"{caseId}='"+esc(S.race.caseId)+"'",pageSize:100}):(!S.done&&S.race&&S.race.t==='reviews')?G(PIP,T.rev,{filterByFormula:"AND({caseId}='"+esc(S.race.caseId)+"',{milestone}='"+S.race.ms+"')",pageSize:100}):(!S.done&&S.newCase)?G(PIP,T.cases,{filterByFormula:"{uniqueKey}='"+esc(S.uk)+"'",pageSize:10}):NOOP();
return [{json:Object.assign({},q,{state:S})}];
