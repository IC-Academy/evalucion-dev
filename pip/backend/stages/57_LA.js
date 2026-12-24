const S=$('P4').first().json.state;
const R0=S.ctx.route,b0=S.ctx.body||{},p0=S.ctx.params||{};
let q=NOOP();
if(!S.done&&['activate','goals','reviews','close','evidenceUpload'].includes(R0)&&S.w&&S.w.length){
 if(Date.now()-S.t0>25000)S.done=er(503,'timeout_budget','El servicio tardó demasiado; no se realizó ninguna escritura. Reintenta con el mismo requestId.');
 else{const raw=(R0==='activate')?('e:'+b0.evaluationId):('c:'+p0.id);
  if(!/^[A-Za-z0-9:_-]{3,90}$/.test(raw))S.done=er(422,'validation','Identificador inválido.');
  else{const cr=(S.A&&S.idx&&S.idx.case!==undefined)?recs(S.A[S.idx.case])[0]:null;S.cv=cr?{rev:F(cr).revision||1,st:F(cr).status}:null;
   if(S.evidenceCreate)S.sha=require('crypto').createHash('sha256').update(Buffer.from(String(b0.contentBase64||'').trim(),'base64')).digest('hex');
   S.lock={key:raw,owner:Math.random().toString(36).slice(2)+Date.now().toString(36),rec:null,stale:[]};
   q={method:'POST',url:'https://api.airtable.com/v0/'+PIP+'/'+T.lock,body:{records:[{fields:{lockKey:S.lock.key,owner:S.lock.owner,route:R0}}]}};}}}
return [{json:Object.assign({},q,{state:S})}];
