const S=$('LK').first().json.state;const lr=$input.all().map(i=>i.json);
if(S.lock){const now=Date.now();const all=recs(lr[0]);const live=all.filter(x=>now-Date.parse(x.createdTime)<60000).sort((a,b)=>a.createdTime<b.createdTime?-1:a.createdTime>b.createdTime?1:a.id<b.id?-1:1);
 const mine=live.find(x=>F(x).owner===S.lock.owner);S.lock.rec=mine?mine.id:null;S.lock.stale=all.filter(x=>now-Date.parse(x.createdTime)>=60000).map(x=>x.id);
 if(!mine||live[0].id!==mine.id)S.done=er(409,'busy','Hay otra operación en curso sobre este expediente. Reintenta en unos segundos.');}
const out=$('G1').all().map(i=>i.json);out[0]=Object.assign({},out[0],{state:S});
return out.map(j=>({json:j}));
