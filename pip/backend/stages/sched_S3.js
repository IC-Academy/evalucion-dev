const S=$('S2').first().json.state;const r=$input.all().map(i=>i.json);
const TEST='jmejia@intercon.com.mx',sends=[];
function add(s){if(s.to!==TEST||!s.payload)return;try{const p=JSON.parse(s.payload);if(typeof p.subject!=='string'||typeof p.body!=='string')return;sends.push({...s,subject:p.subject,body:p.body});}catch(e){}}
const created=S.cre.length?r.flatMap(x=>recs(x)):[];
created.forEach(x=>{const f=F(x);if(f.status==='pending'&&f.messagePayload&&f.uniqueKey)add({id:x.id,key:f.uniqueKey,to:f.recipientEmail,payload:f.messagePayload,attempts:0});});
S.retry.forEach(add);S.sends=sends;S.created=created.length;
return sends.length?sends.map((s,i)=>({json:{state:S,to:s.to,subject:s.subject,body:s.body,idx:i}})):[{json:{state:S,skip:true}}];
