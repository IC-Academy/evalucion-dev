let S;for(const n of ['P6','P5','P4b','LC','LB','LA','P4','P3','P2','P1','P0']){try{const s=$(n).first().json.state;if(s){S=s;break;}}catch(e){}}
const res=S.done||S.resp||er(500,'internal','Respuesta no determinada.');
return [{json:{code:res.code,body:res.body}}];
