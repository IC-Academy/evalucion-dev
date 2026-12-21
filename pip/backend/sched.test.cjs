const assert=require('node:assert/strict');const fs=require('fs'),path=require('path');
const {FakeAT}=require('./harness.cjs');
const dir=path.join(__dirname,'stages');const PRE=fs.readFileSync(path.join(dir,'00_prelude.js'),'utf8');
const TB={emp:'tblxFKAfHHLUO1m70',cases:'tblRUMgk0V8409dks',rev:'tblP7LHTMotZEaJIl',out:'tbl7toxMTZ7gUGkRw',aud:'tblxcap2YptGTjdva'};
function runSched(at,send){const nodes={};const st=(n,f,input)=>{const src=fs.readFileSync(path.join(dir,f),'utf8');const fn=new Function('$input','$','require',require('./build-sdk.cjs').shake(src));const res=fn({all:()=>input.map(j=>({json:j}))},x=>({first:()=>({json:nodes[x][0]})}),require);nodes[n]=res.map(r=>r.json);return nodes[n];};
 const gw=its=>its.map(q=>at.call(q));
 let o=st('S0','sched_S0.js',[]);o=st('S1','sched_S1.js',gw(o));o=st('S2','sched_S2.js',gw(o));o=st('S3','sched_S3.js',gw(o));
 const sent=o.filter(x=>!x.skip).map(x=>send(x));o=st('S4','sched_S4.js',sent);gw(o);return {sent};}
const add=(s,k)=>{const x=new Date(s+'T00:00:00Z');x.setUTCDate(x.getUTCDate()+k);return x.toISOString().slice(0,10);};
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Mexico_City'}).format(new Date());
function world(){const at=new FakeAT();
 at.add(TB.emp,{'Número de empleado':'9001','Correo corporativo':'do.real@intercon.com.mx','Estatus empleado':'Activo','Rol plataforma':'Administrador'});
 at.add(TB.emp,{'Número de empleado':'9002','Correo corporativo':'lider.real@intercon.com.mx','Estatus empleado':'Activo','Rol plataforma':'Líder'});
 const mk=(id,demo,d15)=>at.add(TB.cases,{caseId:id,leaderId:'9002',employeeName:'X',status:'active',isDemo:demo,startDate:add(d15,-15),due15:d15,due30:add(d15,15),revision:2});
 mk('PIP-DEMO1',true,today);mk('PIP-REAL1',false,today);mk('PIP-FUT',true,add(today,5));
 return at;}
let n=0;const T=(a,f)=>{f();n++;console.log('PASS',a);};
const at=world();let calls=0;
T('demo→solo destinatario de prueba (pendiente→enviado); real→bloqueado_stg sin envío; futuro sin aviso',()=>{const r=runSched(at,x=>{calls++;assert.equal(x.to,'jmejia@intercon.com.mx');return {id:'msg'+calls};});
 const o=at.t[TB.out].map(x=>x.fields);const demo=o.filter(x=>x.caseId==='PIP-DEMO1');assert.equal(demo.length,2);assert(demo.every(x=>x.status==='sent'&&x.recipientEmail==='jmejia@intercon.com.mx'&&x.attempts===1&&x.sentAt));
 const real=o.filter(x=>x.caseId==='PIP-REAL1');assert.equal(real.length,2);assert(real.every(x=>x.status==='blocked_stg'));assert(!o.some(x=>x.caseId==='PIP-FUT'));assert.equal(r.sent.length,2);});
T('sin duplicados al re-ejecutar el mismo día',()=>{const before=at.t[TB.out].length;let c=0;runSched(at,()=>{c++;return {};});assert.equal(at.t[TB.out].length,before);assert.equal(c,0);});
T('fallo de envío → failed y reintento; tras 3 intentos no reintenta',()=>{const at2=world();for(let i=0;i<4;i++)runSched(at2,()=>({error:{message:'smtp down'}}));const d=at2.t[TB.out].filter(x=>x.fields.caseId==='PIP-DEMO1');assert(d.every(x=>x.fields.status==='failed'&&x.fields.attempts===3),JSON.stringify(d.map(x=>x.fields)));let c=0;runSched(at2,()=>{c++;return {};});assert.equal(c,0);});
T('día 15 registrado → no avisa; auditoría del scheduler',()=>{const at3=world();at3.add(TB.rev,{caseId:'PIP-DEMO1',milestone:'15'});runSched(at3,()=>({id:'m'}));assert(!at3.t[TB.out].some(x=>x.fields.caseId==='PIP-DEMO1'));assert(at3.t[TB.aud].some(x=>x.fields.action==='scheduler'));});
console.log(n+' pruebas scheduler OK');
