const S=$('P6').first().json.state;
const res=S.done||S.resp||er(500,'internal','Respuesta no determinada.');
return [{json:{code:res.code,body:res.body}}];
