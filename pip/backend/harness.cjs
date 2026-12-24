// Mini Airtable + n8n Code-node harness: runs the REAL stage sources end-to-end against an in-memory store.
const fs=require('fs'),path=require('path');
const dir=path.join(__dirname,'stages');
const PRE=fs.readFileSync(path.join(dir,'00_prelude.js'),'utf8');
const stageSrc=n=>fs.readFileSync(path.join(dir,fs.readdirSync(dir).find(f=>f.includes('_'+n+'.js'))),'utf8');
// ---- formula evaluator (subset used by the stages)
function parseFormula(s){let i=0;const ws=()=>{while(s[i]===' ')i++;};
 function val(){ws();if(s[i]==='{'){const j=s.indexOf('}',i);const f=s.slice(i+1,j);i=j+1;return {t:'f',v:f};}
  if(s[i]==="'"){let o='';i++;while(s[i]!=="'"){if(s[i]==='\\'){i++;}o+=s[i++];}i++;return {t:'s',v:o};}
  if(/[0-9-]/.test(s[i])){let j=i;while(/[0-9.\-]/.test(s[j]||''))j++;const n=Number(s.slice(i,j));i=j;return {t:'n',v:n};}
  let j=i;while(/[A-Z_]/.test(s[j]))j++;const fn=s.slice(i,j);i=j;ws();if(s[i]!=='(')throw Error('bad '+s.slice(i,i+20));i++;const args=[];ws();if(s[i]===')'){i++;return {t:'c',fn,args};}
  for(;;){args.push(expr());ws();if(s[i]===','){i++;continue;}if(s[i]===')'){i++;break;}throw Error('bad args '+s.slice(i,i+20));}return {t:'c',fn,args};}
 function expr(){const l=val();ws();const m=s.slice(i).match(/^(!=|<=|>=|=|<|>)/);if(m){i+=m[0].length;const r=val();return {t:'cmp',op:m[1],l,r};}return l;}
 return expr();}
function ev(n,rec){const f=rec.fields;const g=x=>x.t==='f'?(f[x.v]===undefined?null:f[x.v]):x.v;
 if(n.t==='c'){if(n.fn==='AND')return n.args.every(a=>truthy(ev(a,rec)));if(n.fn==='OR')return n.args.some(a=>truthy(ev(a,rec)));if(n.fn==='NOT')return !truthy(ev(n.args[0],rec));throw Error('fn '+n.fn);}
 if(n.t==='cmp'){let a=g(n.l),b=g(n.r);if(typeof b==='string'&&b===''){a=a==null?'':a;}else if(typeof b==='number'){a=a==null?0:Number(a);}
  if(a&&typeof a==='object'&&a.name)a=a.name;switch(n.op){case'=':return a==b;case'!=':return a!=b;case'<':return a<b;case'>':return a>b;case'<=':return a<=b;case'>=':return a>=b;}}
 return g(n);}
const truthy=v=>!!v;
class FakeAT{constructor(){this.t={};this.n=1;this.log=[];}
 add(tbl,fields,id){const r={id:id||'rec'+String(this.n++).padStart(14,'0'),createdTime:new Date(Date.now()+this.n).toISOString(),fields:{...fields}};(this.t[tbl]=this.t[tbl]||[]).push(r);return r;}
 call(q){if(this.rl&&this.rl(q))return {__rl:true,statusCode:429,error:{type:'RATE_LIMIT_REACHED'}};const m=q.url.match(/v0\/(app\w+)\/(tbl\w+)(\?.*)?$/);const tbl=m[2];const rows=this.t[tbl]=this.t[tbl]||[];const qs=new URLSearchParams((m[3]||'').slice(1));this.log.push(q.method+' '+tbl);
  if(q.method==='GET'){let out=rows;const ff=qs.get('filterByFormula');if(ff)out=out.filter(r=>truthy(ev(parseFormula(ff),r)));const mr=qs.get('maxRecords');if(mr)out=out.slice(0,+mr);return {records:out.map(r=>JSON.parse(JSON.stringify(r)))};}
  if(q.method==='POST'){return {records:q.body.records.map(x=>{if(this.failNext){this.failNext=false;}return JSON.parse(JSON.stringify(this.add(tbl,x.fields)));})};}
  if(q.method==='PATCH'){return {records:q.body.records.map(x=>{const r=rows.find(y=>y.id===x.id);Object.assign(r.fields,x.fields);return r;})};}
  if(q.method==='DELETE'){const ids=qs.getAll('records[]');for(const id of ids){const k=rows.findIndex(y=>y.id===id);if(k>=0)rows.splice(k,1);}return {records:ids.map(id=>({id,deleted:true}))};}}}
function codeNode(name,body){return new Function('$input','$','mx_unused',PRE+'\n'+body);}
// run the full engine chain for one request
function runEngine(at,entrada,stages){const out={};const mk=items=>({all:()=>items.map(j=>({json:j})),first:()=>({json:items[0]})});
 const nodes={Entrada:mk([entrada])};
 const st=(name,src,input)=>{const fn=new Function('$input','$','require',require('./build-sdk.cjs').shake(src.replace(/await new Promise\(x=>setTimeout\(x,\d+\)\);?/g,';')));const res=fn({all:()=>input.map(j=>({json:j}))},n=>({first:()=>({json:nodes[n].items[0]}),all:()=>nodes[n].items.map(j=>({json:j}))}),require);nodes[name]={items:res.map(x=>x.json)};return nodes[name].items;};
 // Entrada needs .items
 nodes.Entrada={items:[entrada]};
 const gw=items=>{if(process.env.PIP_COUNT&&global.__cs)global.__cs.push([global.__cur,items.length,items.filter(q=>q&&q.method==='GET'&&/maxRecords=1/.test(q.url)&&/fields%5B%5D=caseId$/.test(q.url)).length]);return items.map(q=>at.call(q));};
 const seq=[['P0','10_P0'],['P1','20_P1'],['P2','30_P2'],['P3','40_P3'],['P4','50_P4'],['LA','57_LA'],['LB','58_LB'],['LC','59_LC'],['P4b','55_P4b'],['P5','60_P5'],['P6','70_P6'],['RL','75_RL']];
 let input=[];const stOf=n=>nodes[n].items[0].state;let skipTo=null;
 for(const [n,f] of seq){
  if(skipTo&&n!==skipTo)continue;if(n===skipTo)skipTo=null;
  const src=fs.readFileSync(path.join(dir,f+'.js'),'utf8');global.__cur=n;const items=st(n,src,input);
  input=(n==='P4'||n==='LC'||(n==='P3'&&stOf('P3').p3none))?items:gw(items);if(/^P\d/.test(n))nodes['G'+n.slice(1)]={items:input};
  if(n==='P2'&&stOf('P2').done)skipTo='P7';
  if(n==='P4'){const s=stOf('P4');if(s.done||!(s.w&&s.w.length))skipTo='P7';}
  if(n==='LC'&&stOf('LC').done)skipTo='RL';
 }
 const items=st('P7',fs.readFileSync(path.join(dir,'80_P7.js'),'utf8'),input);return items[0];}
module.exports={FakeAT,runEngine};
