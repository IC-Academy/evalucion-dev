// Genera el código SDK de n8n (workflows PIP STG) a partir de stages/*.js, con tree-shaking del prelude.
const fs=require('fs'),path=require('path');const dir=path.join(__dirname,'stages');
const pre=fs.readFileSync(path.join(dir,'00_prelude.js'),'utf8').split('\n').filter(Boolean);
const names=l=>[...l.matchAll(/^const ([A-Za-z_]\w*)=/g)].map(m=>m[1]).concat([...l.matchAll(/[,;]([A-Z_][A-Z_0-9]*)=/g)].map(m=>m[1]));
const decl=pre.map(l=>({l,n:[...new Set(names(l).filter(x=>x.length>0))]}));
function shake(code){let used=new Set(),body=code,inc=new Set(),changed=true;
 const uses=(txt,n)=>new RegExp('(^|[^A-Za-z0-9_$])'+n.replace(/\$/g,'\\$')+'([^A-Za-z0-9_]|$)').test(txt);
 while(changed){changed=false;for(const d of decl){if(inc.has(d.l))continue;const text=body+[...inc].join('\n');if(d.n.some(n=>uses(text,n))){inc.add(d.l);changed=true;}}}
 return pre.filter(l=>inc.has(l)).join('\n')+'\n'+code;}
const read=f=>fs.readFileSync(path.join(dir,f),'utf8');
const cred="{ airtableTokenApi: { id: 'BoYM4dyfG4DmBVuV', name: 'Airtable Personal Access Token account' } }";
const q=s=>JSON.stringify(s);
const codeNode=(id,name,src,pos)=>`const ${id} = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: ${q(name)}, position: [${pos}], parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode: ${q(shake(src))} } } });`;
const gw=(id,name,pos)=>`const ${id} = node({ type: 'n8n-nodes-base.httpRequest', version: 4.2, config: { name: ${q(name)}, position: [${pos}], credentials: ${cred}, parameters: { method: expr('{{ $json.method }}'), url: expr('{{ $json.url }}'), authentication: 'predefinedCredentialType', nodeCredentialType: 'airtableTokenApi', sendBody: expr('{{ $json.method === "POST" || $json.method === "PATCH" }}'), specifyBody: 'json', jsonBody: expr('{{ JSON.stringify($json.body || {}) }}'), options: { response: { response: { neverError: true } }, timeout: 30000 } } } });`;
function engine(){const st=[['P0','10_P0.js'],['P1','20_P1.js'],['P2','30_P2.js'],['P3','40_P3.js'],['P4','50_P4.js'],['P5','60_P5.js'],['P6','70_P6.js']];
 let o="import { workflow, node, trigger, expr } from '@n8n/workflow-sdk';\nconst entrada = trigger({ type: 'n8n-nodes-base.executeWorkflowTrigger', version: 1.1, config: { name: 'Entrada', position: [0,200], parameters: { inputSource: 'passthrough' } } });\n";
 st.forEach(([n,f],i)=>{o+=codeNode(n,n,read(f),[300+i*600,200])+'\n'+gw('G'+i,'G'+i,[600+i*600,200])+'\n';});
 o+=codeNode('P7','P7',read('80_P7.js'),[4500,200])+'\n';
 o+="export default workflow('pip-stg-engine', 'PIP STG — Engine (sub-workflow)')\n  .add(entrada).to(P0).to(G0).to(P1).to(G1).to(P2).to(G2).to(P3).to(G3).to(P4).to(G4).to(P5).to(G5).to(P6).to(G6).to(P7);\n";return o;}
const entradaCode=route=>"const j=$input.first().json;const h=j.headers||{};const a=String(h.authorization||h.Authorization||'');const t=a.replace(/^Bearer\\s+/i,'').trim();const tokenHash=t?require('crypto').createHash('sha256').update(t).digest('hex'):'';return [{json:{route:"+JSON.stringify(route)+",method:"+JSON.stringify('M')+",tokenHash,params:j.params||{},query:j.query||{},body:j.body||{}}}];";
function endpoint(name,method,pathStr,route,engineId,extra){const ws=`const wh = trigger({ type: 'n8n-nodes-base.webhook', version: 2.1, config: { name: 'Webhook', position: [0,200], parameters: { httpMethod: ${q(method)}, path: ${q(pathStr)}, authentication: 'none', responseMode: 'responseNode', options: { allowedOrigins: 'https://stg.evaluacion.intercon.com.mx' } } } });`;
 const norm=`const norm = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'Normalizar', position: [300,200], parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode: ${q(entradaCode(route).replace('"M"',q(method)))} } } });`;
 const ex=`const eng = node({ type: 'n8n-nodes-base.executeWorkflow', version: 1.2, config: { name: 'Motor PIP', position: [600,200], parameters: { source: 'database', workflowId: { __rl: true, mode: 'id', value: ${q(engineId)} }, mode: 'once', options: { waitForSubWorkflow: true } } } });`;
 const rs=`const rsp = node({ type: 'n8n-nodes-base.respondToWebhook', version: 1.5, config: { name: 'Responder', position: [900,200], parameters: { respondWith: 'json', responseBody: expr('{{ $json.body }}'), options: { responseCode: expr('{{ $json.code }}') } } } });`;
 return "import { workflow, node, trigger, expr } from '@n8n/workflow-sdk';\n"+ws+'\n'+norm+'\n'+ex+'\n'+rs+`\nexport default workflow(${q('pip-stg-'+route)}, ${q(name)})\n  .add(wh).to(norm).to(eng).to(rsp);\n`;}
module.exports={engine,endpoint,shake};
if(require.main===module){const e=engine();fs.mkdirSync(path.join(__dirname,'dist'),{recursive:true});fs.writeFileSync(path.join(__dirname,'dist','engine.sdk.ts'),e);console.log('engine bytes',e.length);}
