const S=$('LK').first().json.state;const lr=$input.all().map(i=>i.json);
const g1=S.g1||[];delete S.g1;
if(S.lock){const m=g1.map(x=>recs(x)[0]).find(x=>x&&F(x).owner===S.lock.owner);if(m)S.lock.rec=m.id;}
if(!S.done&&(g1.some(x=>x&&x.__rl)||lr.some(x=>x&&x.__rl)))S.done=er(503,'service_unavailable','Servicio temporalmente no disponible. Intenta de nuevo en unos segundos.');
if(S.lock&&!S.done){const now=Date.now();const all=recs(lr[0]);const live=all.filter(x=>now-Date.parse(x.createdTime)<60000).sort((a,b)=>a.createdTime<b.createdTime?-1:a.createdTime>b.createdTime?1:a.id<b.id?-1:1);
 const mine=live.find(x=>F(x).owner===S.lock.owner);S.lock.rec=mine?mine.id:S.lock.rec;S.lock.stale=all.filter(x=>now-Date.parse(x.createdTime)>=60000).map(x=>x.id);
 if(!mine||live[0].id!==mine.id)S.done=er(409,'busy','Hay otra operación en curso sobre este expediente. Reintenta en unos segundos.');}
const out=g1.slice();out[0]=Object.assign({},out[0],{state:S});
return out.map(j=>({json:j}));
