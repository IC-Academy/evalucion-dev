// node build-sched-ops.cjs -> dist/sched-ops.json (setNodeParameter /jsCode para S0..S4, prelude tree-shaken como build-sched.cjs)
const fs=require('fs'),path=require('path');const sh=require('./build-sdk.cjs').shake;const d=path.join(__dirname,'stages');
const ops=['S0','S1','S2','S3','S4'].map(n=>({type:'setNodeParameter',nodeName:n,path:'/jsCode',value:sh(fs.readFileSync(path.join(d,'sched_'+n+'.js'),'utf8'))}));
fs.writeFileSync(path.join(__dirname,'dist','sched-ops.json'),JSON.stringify(ops));console.log(ops.map(o=>o.nodeName+':'+o.value.length).join(' '));
