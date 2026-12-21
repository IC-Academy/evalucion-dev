const S=$('P6').first().json.state;const ids=[];
if(S.lock){if(S.lock.rec)ids.push(S.lock.rec);(S.lock.stale||[]).forEach(x=>ids.push(x));}
const q=ids.length?{method:'DELETE',url:'https://api.airtable.com/v0/'+PIP+'/'+T.lock+'?'+ids.map(i=>'records[]='+i).join('&')}:NOOP();
return [{json:Object.assign({},q,{state:S})}];
