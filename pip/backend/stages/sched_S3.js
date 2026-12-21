const S=$('S2').first().json.state;const r=$input.all().map(i=>i.json);
const sends=[];
(recs(r[0])).forEach(x=>{const f=F(x);if(f.status==='pending'&&f.uniqueKey)sends.push({id:x.id,key:f.uniqueKey,to:f.recipientEmail,caseId:f.caseId,milestone:Number(f.milestone),due:f.dueDate,role:f.recipientRole,attempts:0});});
S.retry.forEach(x=>sends.push(x));
S.sends=sends;S.created=S.cre.length?recs(r[0]).length:0;
const out=sends.map(s=>({json:{state:S,to:s.to,subject:'[PIP STG - PRUEBA] Recordatorio de seguimiento día '+s.milestone,body:'<p>Recordatorio automático (ambiente de pruebas STG).</p><p>Expediente <b>'+s.caseId+'</b>: el seguimiento del día '+s.milestone+' venció/vence el '+s.due+'. Regístralo en el módulo Plan de Mejora del Desempeño. Puedes registrarlo con retraso; se conservará la fecha real de captura.</p><p>Mensaje de prueba: no contiene datos personales de colaboradores.</p>',idx:sends.indexOf(s)}}));
return out.length?out:[{json:{state:S,skip:true}}];
