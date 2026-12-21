// Variante compacta: líneas del prelude como constantes de plantilla compartidas (sin duplicar texto).
const fs=require('fs'),path=require('path');const dir=path.join(__dirname,'stages');
const pre=fs.readFileSync(path.join(dir,'00_prelude.js'),'utf8').split('\n').filter(Boolean);
const names=l=>[...l.matchAll(/^const ([A-Za-z_]\w*)=/g)].map(m=>m[1]).concat([...l.matchAll(/[,;]([A-Z_][A-Z_0-9]*)=/g)].map(m=>m[1]));
const decl=pre.map((l,i)=>({l,i,n:[...new Set(names(l))]}));
const tl=s=>s.replace(/\\/g,'\\\\').replace(/`/g,'\\`').replace(/\$\{/g,'\\${');
const used=(txt,n)=>new RegExp('(^|[^A-Za-z0-9_$])'+n+'([^A-Za-z0-9_]|$)').test(txt);
function need(code){const inc=new Set();let ch=true;while(ch){ch=false;for(const d of decl){if(inc.has(d.i))continue;const text=code+[...inc].map(i=>pre[i]).join('\n');if(d.n.some(n=>used(text,n))){inc.add(d.i);ch=true;}}}return [...inc].sort((a,b)=>a-b);}
const read=f=>fs.readFileSync(path.join(dir,f),'utf8');
const stages=[['P0','10_P0.js'],['P1','20_P1.js'],['P2','30_P2.js'],['P3','40_P3.js'],['P4','50_P4.js'],['P5','60_P5.js'],['P6','70_P6.js'],['P7','80_P7.js']];
let usedL=new Set();const bodies=stages.map(([n,f])=>{const c=read(f);const ls=need(c);ls.forEach(i=>usedL.add(i));return {n,ls,c};});
let o="import { workflow, node, trigger, expr } from '@n8n/workflow-sdk';\n";
[...usedL].sort((a,b)=>a-b).forEach(i=>{o+='const L'+i+' = `'+tl(pre[i])+'`;\n';});
o+="const cr = { airtableTokenApi: { id: 'BoYM4dyfG4DmBVuV', name: 'Airtable Personal Access Token account' } };\nconst gp = { method: expr('{{ $json.method }}'), url: expr('{{ $json.url }}'), authentication: 'predefinedCredentialType', nodeCredentialType: 'airtableTokenApi', sendBody: expr('{{ $json.method === \"POST\" || $json.method === \"PATCH\" }}'), specifyBody: 'json', jsonBody: expr('{{ JSON.stringify($json.body || {}) }}'), options: { response: { response: { neverError: true } }, timeout: 30000 } };\n";
o+="const entrada = trigger({ type: 'n8n-nodes-base.executeWorkflowTrigger', version: 1.1, config: { name: 'Entrada', position: [0,200], parameters: { inputSource: 'passthrough' } } });\n";
bodies.forEach((b,i)=>{const head=b.ls.map(x=>'${L'+x+'}').join('\n');o+='const '+b.n+' = node({ type: \'n8n-nodes-base.code\', version: 2, config: { name: \''+b.n+'\', position: ['+(300+i*600)+',200], parameters: { mode: \'runOnceForAllItems\', language: \'javaScript\', jsCode: `'+head+'\n'+tl(b.c)+'` } } });\n';
 if(i<7)o+='const G'+i+' = node({ type: \'n8n-nodes-base.httpRequest\', version: 4.2, config: { name: \'G'+i+'\', position: ['+(600+i*600)+',200], credentials: cr, parameters: gp } });\n';});
o+="export default workflow('pip-stg-engine', 'PIP STG — Engine (sub-workflow)')\n  .add(entrada).to(P0).to(G0).to(P1).to(G1).to(P2).to(G2).to(P3).to(G3).to(P4).to(G4).to(P5).to(G5).to(P6).to(G6).to(P7);\n";
fs.mkdirSync(path.join(__dirname,'dist'),{recursive:true});fs.writeFileSync(path.join(__dirname,'dist','engine.compact.ts'),o);console.log('bytes',o.length);
