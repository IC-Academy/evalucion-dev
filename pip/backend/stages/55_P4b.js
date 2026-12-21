const items=$input.all();const S0=items[0].json.state;const ro=S0.ctx.route;
if(!S0.done&&(ro==='goals'||ro==='reviews')){S0.race={t:ro,caseId:S0.ctx.params.id,ms:String((S0.ctx.body||{}).milestone||''),rq:(S0.ctx.body||{}).requestId};}
return items.map(i=>{const j=i.json;if(S0.race&&S0.race.t==='goals'&&j.method==='POST'&&String(j.url).endsWith('/'+T.goals)&&j.body&&Array.isArray(j.body.records))j.body.records.forEach(x=>{x.fields.requestId=S0.race.rq;});j.state=S0;return {json:j};});
