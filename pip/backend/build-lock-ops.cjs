// Ops para añadir exclusión mutua (LK, GLK, LK2, RL, GRL) al motor PIP y actualizar P1, P2, P5.
const fs=require('fs'),path=require('path');const {shake}=require('./build-sdk.cjs');const dir=path.join(__dirname,'stages');
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
const cred={airtableTokenApi:{id:'BoYM4dyfG4DmBVuV',name:'Airtable Personal Access Token account'}};
const code=(name,f,x)=>({type:'addNode',node:{name,type:'n8n-nodes-base.code',typeVersion:2,position:[x,420],parameters:{mode:'runOnceForAllItems',language:'javaScript',jsCode:shake(rd(f))}}});
const gw=(name,x)=>({type:'addNode',node:{name,type:'n8n-nodes-base.httpRequest',typeVersion:4.2,position:[x,420],credentials:cred,parameters:{method:'={{ $json.method }}',url:'={{ $json.url }}',authentication:'predefinedCredentialType',nodeCredentialType:'airtableTokenApi',sendBody:'={{ $json.method === "POST" || $json.method === "PATCH" }}',specifyBody:'json',jsonBody:'={{ JSON.stringify($json.body || {}) }}',options:{response:{response:{neverError:true}},timeout:30000}}}});
const set=(n,f)=>({type:'setNodeParameter',nodeName:n,path:'/jsCode',value:shake(rd(f))});
const c=(s,t)=>({type:'addConnection',source:s,target:t});
const rc=(s,t)=>({type:'removeConnection',source:s,target:t});
const ops=[set('P1','20_P1.js'),set('P2','30_P2.js'),set('P5','60_P5.js'),
 code('LK','25_LK.js',1500),gw('GLK',1800),code('LK2','26_LK2.js',2100),code('RL','75_RL.js',4800),gw('GRL',5100),
 rc('G1','P2'),c('G1','LK'),c('LK','GLK'),c('GLK','LK2'),c('LK2','P2'),
 rc('G6','P7'),c('G6','RL'),c('RL','GRL'),c('GRL','P7')];
fs.writeFileSync(path.join(__dirname,'dist','lock-ops.json'),JSON.stringify(ops));console.log(JSON.stringify(ops).length);
