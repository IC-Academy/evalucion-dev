let S;for(const n of ['P6','P5','P4b','LC','LB','LA','P4','P3','P2','P1','P0']){try{const s=$(n).first().json.state;if(s){S=s;break;}}catch(e){}}const ids=[];
if(S.lock){if(S.lock.rec)ids.push(S.lock.rec);(S.lock.stale||[]).forEach(x=>ids.push(x));}
const q=ids.length?{method:'DELETE',url:'https://api.airtable.com/v0/'+PIP+'/'+T.lock+'?'+ids.map(i=>'records[]='+i).join('&')}:NOOP();
return [{json:Object.assign({},q,{state:S})}];
