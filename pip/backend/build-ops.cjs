// Genera operaciones update_workflow (setNodeParameter /jsCode) para etapas indicadas: node build-ops.cjs P4 P5 P6
const fs=require('fs'),path=require('path');const dir=path.join(__dirname,'stages');
const pre=fs.readFileSync(path.join(dir,'00_prelude.js'),'utf8').split('\n').filter(Boolean);
const names=l=>[...l.matchAll(/^const ([A-Za-z_]\w*)=/g)].map(m=>m[1]).concat([...l.matchAll(/[,;]([A-Z_][A-Z_0-9]*)=/g)].map(m=>m[1]));
const decl=pre.map((l,i)=>({l,i,n:[...new Set(names(l))]}));
const used=(txt,n)=>new RegExp('(^|[^A-Za-z0-9_$])'+n+'([^A-Za-z0-9_]|$)').test(txt);
function need(code){const inc=new Set();let ch=true;while(ch){ch=false;for(const d of decl){if(inc.has(d.i))continue;const text=code+[...inc].map(i=>pre[i]).join('\n');if(d.n.some(n=>used(text,n))){inc.add(d.i);ch=true;}}}return [...inc].sort((a,b)=>a-b);}
const map={P0:'10_P0.js',P1:'20_P1.js',P2:'30_P2.js',P3:'40_P3.js',P4:'50_P4.js',P4b:'55_P4b.js',LK:'25_LK.js',LK2:'26_LK2.js',LA:'57_LA.js',LB:'58_LB.js',LC:'59_LC.js',RL:'75_RL.js',P5:'60_P5.js',P6:'70_P6.js',P7:'80_P7.js'};
const ops=process.argv.slice(2).map(n=>{const c=fs.readFileSync(path.join(dir,map[n]),'utf8');return {type:'setNodeParameter',nodeName:n,path:'/jsCode',value:need(c).map(i=>pre[i]).join('\n')+'\n'+c};});
fs.writeFileSync(path.join(__dirname,'dist','ops.json'),JSON.stringify(ops));console.log(ops.map(o=>o.nodeName+':'+o.value.length).join(' '));
