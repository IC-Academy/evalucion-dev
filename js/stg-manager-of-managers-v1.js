/* STG · Módulo de jerarquía de líderes. Demo estrictamente visual.
 * No contiene calificaciones reales ni consulta expedientes de terceros.
 * Cualquier acceso productivo requerirá autorización por subárbol en backend. */
(function(){
'use strict';
const examples={
  jacqueline:{owner:'Jacqueline Cortés',leaders:[
    {id:'jessica',name:'Jessica Díaz',area:'Capacitación y Desarrollo',reports:[
      {id:'j1',name:'Colaborador J-01',position:'Responsable regional',auto:4.5,leader:3.8,a:4.2,p:3.6,state:'Calibración',notes:'Fortaleza en servicio; mejorar seguimiento y cierre de compromisos.'},
      {id:'j2',name:'Colaborador J-02',position:'Especialista de capacitación',auto:4.2,leader:4.4,a:4.6,p:4.2,state:'Calibrada',notes:'Buen desempeño, iniciativa y colaboración.'},
      {id:'j3',name:'Colaborador J-03',position:'Coordinación regional',auto:4.4,leader:3.5,a:3.8,p:3.3,state:'Calibrada',notes:'Fortalecer planificación y medición de entregables.'},
      {id:'j4',name:'Colaborador J-04',position:'Analista de desarrollo',auto:4.0,leader:4.0,a:4.0,p:4.0,state:'Pendiente de calibración',notes:'Desempeño y actitud consistentes.'}
    ]},
    {id:'israel',name:'Israel Núñez',area:'Atención al Personal',reports:[
      {id:'i1',name:'Colaborador I-01',position:'Especialista de atención',auto:4.7,leader:4.0,a:4.2,p:3.9,state:'Calibrada',notes:'Atención eficaz; consolidar controles de seguimiento.'}
    ]}
  ]},
  general:{owner:'Líder principal',leaders:[
    {id:'a',name:'Responsable de área A',area:'Área operativa',reports:[
      {id:'a1',name:'Colaborador A-01',position:'Analista',auto:4.6,leader:3.9,a:4.2,p:3.7,state:'Calibrada',notes:'Continuar desarrollo en ejecución.'},
      {id:'a2',name:'Colaborador A-02',position:'Coordinador',auto:4.4,leader:4.5,a:4.8,p:4.3,state:'Calibrada',notes:'Fortaleza en liderazgo.'},
      {id:'a3',name:'Colaborador A-03',position:'Especialista',auto:3.8,leader:3.4,a:3.6,p:3.2,state:'Pendiente de calibración',notes:'Mejorar planeación y resultados.'}
    ]},
    {id:'b',name:'Responsable de área B',area:'Área administrativa',reports:[
      {id:'b1',name:'Colaborador B-01',position:'Analista',auto:4.1,leader:4.0,a:4.0,p:4.0,state:'Calibrada',notes:'Ejecución satisfactoria.'},
      {id:'b2',name:'Colaborador B-02',position:'Especialista',auto:4.7,leader:4.2,a:4.6,p:3.9,state:'Calibración',notes:'Potencial de crecimiento.'}
    ]}
  ]}
};
let selected='todos',selectedPerson='',activeProfile='',timer=0;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n).toFixed(2);
const quad=(a,p)=>{if(!Number.isFinite(a)||!Number.isFinite(p))return null;const x=a<3?0:a<4?1:2,y=p<3?0:p<4?1:2;return y*3+x+1};
const labelQ=n=>(['','Black Spot','Sembrando','Semilla','En Maceta','Sol','Cosecha','Agua','Corazón','Green Spot'][n]||'—');
const cls=n=>n>=4?'green':n>=3?'yellow':'red';
// Illustrative remarks only. These are NOT quotes from a real manager or Airtable.
// In production the authorized hierarchy-detail endpoint must supply these fields.
const sampleRemarks={
 j1:{strengths:'Mantiene buena disposición para atender solicitudes y apoya a otras áreas.',opportunities:'Fortalecer la priorización y el cierre de actividades.',weaknesses:'Algunos compromisos carecen de fecha y evidencia de cumplimiento.',threats:'La carga simultánea de solicitudes puede provocar retrasos.',leaderSummary:'Cumple sus principales funciones, pero necesita mejorar la trazabilidad de entregables.',improvementPlan:'Establecer un tablero semanal de pendientes y revisar los cierres con su responsable.',continuity:'Impacto moderado; preparar documentación y respaldo operativo.'},
 j2:{strengths:'Promueve el trabajo colaborativo y propone mejoras prácticas.',opportunities:'Desarrollar capacidades para coordinar proyectos transversales.',weaknesses:'Debe fortalecer el seguimiento de indicadores.',threats:'Dependencia de conocimiento concentrado en una sola persona.',leaderSummary:'Resultados sólidos con potencial para asumir responsabilidades adicionales.',improvementPlan:'Definir dos indicadores del área y un plan de desarrollo semestral.',continuity:'Impacto alto; identificar un relevo y documentar procesos.'},
 j3:{strengths:'Conoce la operación regional y responde ante incidencias.',opportunities:'Mejorar la planificación anticipada y la comunicación de avances.',weaknesses:'No todos los entregables están respaldados por indicadores.',threats:'Los cambios de prioridad pueden afectar los compromisos.',leaderSummary:'Se recomienda reforzar la disciplina de seguimiento y la organización.',improvementPlan:'Implementar revisiones quincenales y una matriz de compromisos.',continuity:'Impacto moderado; transferir conocimiento a un segundo responsable.'},
 j4:{strengths:'Mantiene colaboración constante y buena disposición para aprender.',opportunities:'Profundizar conocimientos técnicos y autonomía de ejecución.',weaknesses:'Requiere estructurar mejor sus reportes.',threats:'El incremento de solicitudes puede generar cuellos de botella.',leaderSummary:'Desempeño y actitud consistentes; cumple las expectativas del puesto.',improvementPlan:'Definir objetivos de especialización y revisar avances cada mes.',continuity:'Impacto bajo; existe cobertura parcial.'},
 i1:{strengths:'Resuelve solicitudes con actitud de servicio.',opportunities:'Estandarizar respuestas y seguimiento a casos.',weaknesses:'Los tiempos de respuesta son variables ante picos de demanda.',threats:'La acumulación de casos podría afectar la experiencia del colaborador.',leaderSummary:'La atención es eficaz, pero debe consolidar controles de seguimiento.',improvementPlan:'Implementar bitácora de atención, SLA y revisión semanal.',continuity:'Impacto alto; documentar protocolos y capacitar un reemplazo.'}
};
function demoRemarks(r){
  return sampleRemarks[r.id]||{
    strengths:'Demuestra compromiso con sus responsabilidades y el equipo.',
    opportunities:'Fortalecer la planeación y el seguimiento de entregables.',
    weaknesses:'Se requiere mayor documentación de actividades.',
    threats:'La concentración de conocimiento representa una vulnerabilidad operativa.',
    leaderSummary:r.notes,
    improvementPlan:'Definir acciones, responsable y fecha compromiso.',
    continuity:'Impacto por evaluar; validar cobertura y conocimiento transferible.'
  };
}
function remark(label,value){return '<div class="edd-remark"><span>'+esc(label)+'</span><p>'+esc(value||'Sin comentario registrado')+'</p></div>'}

const style=`
#eddHierarchyDemo{font-family:inherit;margin:0 0 24px;color:#183a60}
#eddHierarchyDemo *{box-sizing:border-box}
#eddHierarchyDemo .edd-head{background:linear-gradient(110deg,#08284f,#125f9e);color:white;border-radius:16px;padding:23px 26px;display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap}
#eddHierarchyDemo .edd-head h2{color:white;font-size:24px;margin:2px 0 4px}
#eddHierarchyDemo .edd-head p{margin:0;color:#d8e9fc;font-size:12px}
#eddHierarchyDemo .edd-tag{background:#f9edc7;color:#86550d;border-radius:30px;padding:7px 12px;font-size:11px;font-weight:800;height:max-content}
#eddHierarchyDemo .edd-title{font-size:10px;letter-spacing:1.6px;font-weight:850;color:#7daee7}
#eddHierarchyDemo .edd-hierarchy-explainer{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:14px 0}
#eddHierarchyDemo .edd-scope-level{background:#fff;border:1px solid #d9e6f5;border-radius:12px;padding:15px;border-left:5px solid #1b70c1}
#eddHierarchyDemo .edd-scope-level.indirect{border-left-color:#39946f}
#eddHierarchyDemo .edd-scope-level strong{display:block;color:#144374;font-size:11px;margin-bottom:4px;letter-spacing:.07em}
#eddHierarchyDemo .edd-scope-level span{font-size:12px;color:#637d98;line-height:1.5}
#eddHierarchyDemo .edd-grid{display:grid;grid-template-columns:1.1fr 2fr;gap:15px;margin-top:16px}
#eddHierarchyDemo .edd-card{border:1px solid #dce7f3;background:white;border-radius:15px;padding:18px;box-shadow:0 5px 24px #052b5010}
#eddHierarchyDemo .edd-card h3{font-size:16px;color:#103c6a;margin:0 0 4px}
#eddHierarchyDemo .edd-sub{font-size:12px;color:#6d8097;margin:0 0 14px}
#eddHierarchyDemo .edd-numbers{display:flex;gap:12px;margin-top:14px;flex-wrap:wrap}
#eddHierarchyDemo .edd-num{background:#f1f7fe;border:1px solid #deebfa;border-radius:12px;padding:10px 13px;min-width:108px}
#eddHierarchyDemo .edd-num b{font-size:22px;display:block;color:#0e477c}#eddHierarchyDemo .edd-num span{font-size:10px;color:#627d99}
#eddHierarchyDemo .edd-manager{display:block;width:100%;border:1px solid #dce6f2;border-radius:10px;text-align:left;background:#fafcff;padding:13px 14px;margin:8px 0;color:#143c69;cursor:pointer}
#eddHierarchyDemo .edd-manager b{display:block;font-size:13px}#eddHierarchyDemo .edd-manager small{color:#6983a0}
#eddHierarchyDemo .edd-manager[aria-pressed="true"]{background:#e3f0ff;border-color:#1e68b9;box-shadow:inset 4px 0 0 #1e68b9}
#eddHierarchyDemo .edd-toolbar{display:flex;align-items:center;gap:10px;justify-content:space-between;flex-wrap:wrap;margin:8px 0 14px}
#eddHierarchyDemo .edd-toolbar input{border:1px solid #d8e4f1;border-radius:9px;padding:9px 11px;max-width:265px;width:100%}
#eddHierarchyDemo .edd-scroll{overflow-x:auto}#eddHierarchyDemo table{width:100%;border-collapse:collapse;min-width:690px}
#eddHierarchyDemo th{font-size:10px;text-transform:uppercase;letter-spacing:.07em;color:#627c9a;background:#f5f9ff}
#eddHierarchyDemo td,#eddHierarchyDemo th{text-align:left;border-bottom:1px solid #e8eef7;padding:11px 9px}
#eddHierarchyDemo td{font-size:12px}#eddHierarchyDemo td strong{color:#153f6e}
#eddHierarchyDemo .edd-score{font-weight:800;font-size:13px;color:#183e66}
#eddHierarchyDemo .edd-q{border-radius:20px;white-space:nowrap;background:#eaf1fb;color:#235d95;padding:4px 8px;font-weight:750;font-size:11px}
#eddHierarchyDemo .edd-link{background:#1d64af;color:white;border:0;border-radius:7px;padding:7px 10px;font-weight:700;font-size:11px;cursor:pointer}
#eddHierarchyDemo .edd-detail{border-left:4px solid #2780cd;background:#f3f8ff;border-radius:0 12px 12px 0;margin-top:15px;padding:14px}
#eddHierarchyDemo .edd-detail h4{color:#104271;margin:0 0 6px;font-size:14px}#eddHierarchyDemo .edd-detail p{font-size:12px;color:#55738f;margin:4px 0 10px}
#eddHierarchyDemo .edd-bars{display:grid;gap:8px;margin:12px 0}
#eddHierarchyDemo .edd-bar{display:flex;align-items:center;gap:9px;font-size:11px}
#eddHierarchyDemo .edd-bar label{width:95px;color:#456684}
#eddHierarchyDemo .edd-track{height:10px;background:#dce8f7;border-radius:20px;flex:1;overflow:hidden}
#eddHierarchyDemo .edd-fill{height:100%;background:#2473c1;border-radius:20px}
#eddHierarchyDemo .edd-bar strong{min-width:34px;text-align:right}
#eddHierarchyDemo .edd-9box{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;max-width:310px;margin:12px 0}
#eddHierarchyDemo .edd-cell{font-size:10px;border:1px solid #d7e6f6;border-radius:7px;padding:9px 5px;text-align:center;color:#718ba5;background:white}
#eddHierarchyDemo .edd-cell.on{background:#dcf1e8;border:2px solid #278965;color:#166143;font-weight:800}
#eddHierarchyDemo .edd-foot{color:#7a8da3;font-size:11px;line-height:1.5;margin-top:14px}
#eddHierarchyDemo .edd-commentary-heading{font-size:14px;color:#103c69;margin:19px 0 5px}
#eddHierarchyDemo .edd-commentary-note{font-size:11px;color:#7387a1;margin:0 0 12px}
#eddHierarchyDemo .edd-remarks-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
#eddHierarchyDemo .edd-remark{background:#fff;border:1px solid #dbe7f6;border-radius:10px;padding:12px;min-width:0}
#eddHierarchyDemo .edd-remark span{font-size:11px;text-transform:uppercase;font-weight:800;letter-spacing:.045em;color:#245e99;display:block;margin-bottom:5px}
#eddHierarchyDemo .edd-remark p{font-size:12px;line-height:1.5;color:#374f6b;margin:0;white-space:pre-wrap;overflow-wrap:anywhere}
#eddHierarchyDemo .edd-remark-wide{grid-column:1/-1}
#eddHierarchyDemo .edd-remark-safety{border-left:3px solid #cc973e}
@media(max-width:640px){#eddHierarchyDemo .edd-remarks-grid{grid-template-columns:1fr}}

@media(max-width:900px){#eddHierarchyDemo .edd-grid,#eddHierarchyDemo .edd-hierarchy-explainer{grid-template-columns:1fr}}
`;
function current(){return examples[activeProfile]||examples.general}
function draw(){
 const root=document.getElementById('eddHierarchyDemo');if(!root)return;
 const profile=current(), all=profile.leaders.flatMap(l=>l.reports.map(r=>({...r,manager:l.name,managerId:l.id,area:l.area}))), filtered=selected==='todos'?all:all.filter(r=>r.managerId===selected);
 root.innerHTML=`
 <style>${style}</style>
 <div class="edd-head"><div><span class="edd-title">SEGUNDO NIVEL · REPORTES INDIRECTOS</span><h2>Evaluaciones realizadas por mis líderes subordinados</h2>
 <p>Arriba: Mi equipo (reportes directos). Abajo: colaboradores que reportan indirectamente a través de mis líderes.</p></div><span class="edd-tag">CASO JACQUELINE · DATOS SIMULADOS</span></div>
 <div class="edd-hierarchy-explainer"><div class="edd-scope-level"><strong>01 · MI EQUIPO — REPORTES DIRECTOS</strong><span>${activeProfile==='jacqueline'?'Ejemplo Jacqueline Cortés → Jessica Díaz e Israel Núñez. En el usuario de revisión 255989, el equipo directo real está arriba y este ejemplo es únicamente ilustrativo.':'La tabla superior Mi equipo muestra únicamente colaboradores que reportan directamente al usuario.'}</span></div><div class="edd-scope-level indirect"><strong>02 · EQUIPO DE MIS LÍDERES — REPORTES INDIRECTOS</strong><span>Selecciona un líder subordinado para revisar cómo evaluó a sus propios colaboradores.</span></div></div><div class="edd-numbers"><div class="edd-num"><b>${profile.leaders.length}</b><span>Responsables subordinados</span></div>
 <div class="edd-num"><b>${all.length}</b><span>Colaboradores de segundo nivel</span></div>
 <div class="edd-num"><b>${all.filter(x=>/calibrada/i.test(x.state)).length}</b><span>Ejemplos calibrados</span></div>
 <div class="edd-num"><b>${fmt(all.reduce((n,x)=>n+x.leader,0)/all.length)}</b><span>Promedio dado por líderes*</span></div></div>
 <div class="edd-grid"><section class="edd-card"><h3>Líderes subordinados</h3><p class="edd-sub">Selecciona un responsable directo para revisar a las personas que le reportan.</p>
 <button class="edd-manager" data-manager="todos" aria-pressed="${selected==='todos'}"><b>Todos los responsables</b><small>${all.length} expedientes demostrativos</small></button>
 ${profile.leaders.map(l=>`<button class="edd-manager" data-manager="${esc(l.id)}" aria-pressed="${selected===l.id}"><b>${esc(l.name)}</b><small>${esc(l.area)} · ${l.reports.length} colaboradores</small></button>`).join('')}</section>
 <section class="edd-card"><h3>Colaboradores de segundo nivel · indirectos</h3><p class="edd-sub">Compara autoevaluación vs. calificación del responsable. Selecciona “Ver detalle”.</p>
 <div class="edd-toolbar"><span class="edd-sub" id="eddCount">${filtered.length} colaboradores</span><input type="search" id="eddFind" aria-label="Buscar colaborador" placeholder="Buscar colaborador o responsable"></div>
 <div class="edd-scroll"><table><thead><tr><th>Colaborador</th><th>Evaluado por</th><th>Auto</th><th>Líder</th><th>Brecha</th><th>9-Box</th><th></th></tr></thead><tbody id="eddRows">
 ${filtered.map(r=>`<tr data-filter="${esc((r.name+' '+r.manager+' '+r.position).toLowerCase())}"><td><strong>${esc(r.name)}</strong><br><small>${esc(r.position)}</small></td><td>${esc(r.manager)}</td><td class="edd-score">${fmt(r.auto)}</td><td class="edd-score">${fmt(r.leader)}</td><td>${r.leader-r.auto>=0?'+':''}${fmt(r.leader-r.auto)}</td><td><span class="edd-q">${quad(r.a,r.p)} · ${labelQ(quad(r.a,r.p))}</span></td><td><button class="edd-link" data-person="${esc(r.id)}">Ver detalle</button></td></tr>`).join('')}
 </tbody></table></div><div id="eddPersonDetails"></div></section></div>
 <p class="edd-foot">*Todos los puntajes, comentarios, ubicaciones y estados de esta vista son simulados, aunque el caso organizacional reproduce una jerarquía de ejemplo. No se extraen datos de empleados subordinados de Airtable. En producción el backend debe validar por sesión que cada colaborador pertenece al subárbol del líder autenticado (incluidos los niveles intermedios); la interfaz no puede otorgar ese permiso.</p>`;
 root.querySelectorAll('[data-manager]').forEach(b=>b.addEventListener('click',()=>{selected=b.dataset.manager;selectedPerson='';draw()}));
 root.querySelectorAll('[data-person]').forEach(b=>b.addEventListener('click',()=>{selectedPerson=b.dataset.person;showPerson()}));
 root.querySelector('#eddFind').addEventListener('input',e=>{const q=e.target.value.toLowerCase();let n=0;root.querySelectorAll('#eddRows tr').forEach(tr=>{const match=tr.dataset.filter.includes(q);tr.hidden=!match;if(match)n++});root.querySelector('#eddCount').textContent=n+' colaboradores'});
 if(!selectedPerson&&filtered.length)selectedPerson=filtered[0].id;
 showPerson();
}
function showPerson(){const root=document.getElementById('eddHierarchyDemo');if(!root)return;
 const people=current().leaders.flatMap(l=>l.reports.map(p=>({...p,manager:l.name})));const r=people.find(x=>x.id===selectedPerson);
 const div=root.querySelector('#eddPersonDetails');if(!div)return;
 root.querySelectorAll('[data-person]').forEach(el=>{el.style.opacity=el.dataset.person===selectedPerson?'1':'.8'});
 if(!r){div.innerHTML='';return}
 const n=quad(r.a,r.p);const sequence=[3,6,9,2,5,8,1,4,7];
 const remarks=demoRemarks(r);
 div.innerHTML=`<div class="edd-detail"><h4>Expediente: ${esc(r.name)} · evaluado por ${esc(r.manager)}</h4>
 <p><b>${esc(r.state)}</b> · Comparación entre percepción personal y evaluación del responsable. Calificaciones ilustrativas.</p>
 <div class="edd-bars">
 ${[['Autoevaluación',r.auto],['Evaluación líder',r.leader],['Actitud',r.a],['Desempeño',r.p]].map(([name,v])=>`<div class="edd-bar"><label>${name}</label><div class="edd-track"><div class="edd-fill" style="width:${v*20}%"></div></div><strong>${fmt(v)}</strong></div>`).join('')}
 </div><h4>9-Box según evaluación del responsable: cuadrante ${n} · ${labelQ(n)}</h4>
 <div class="edd-9box">${sequence.map(x=>`<div class="edd-cell ${x===n?'on':''}">${x} · ${labelQ(x)}</div>`).join('')}</div>
 <h4 class="edd-commentary-heading">Comentarios y observaciones de la evaluación</h4>
 <p class="edd-commentary-note">Contenido de ejemplo para validar el diseño. No son comentarios capturados por Jessica, Israel ni ningún líder real.</p>
 <div class="edd-remarks-grid">
 ${remark('Fortalezas',remarks.strengths)}
 ${remark('Oportunidades de desarrollo',remarks.opportunities)}
 ${remark('Debilidades o brechas',remarks.weaknesses)}
 ${remark('Amenazas o riesgos',remarks.threats)}
 <div class="edd-remark-wide">${remark('Comentario general del líder',remarks.leaderSummary)}</div>
 <div class="edd-remark-wide">${remark('Plan de mejora y desarrollo',remarks.improvementPlan)}</div>
 <div class="edd-remark-wide edd-remark-safety">${remark('Impacto si la persona deja la empresa / continuidad',remarks.continuity)}</div>
 </div>
 <p><strong>Vista productiva prevista:</strong> comentarios exactos registrados en Airtable mediante el backend jerárquico autorizado, incluyendo notas por competencia, FODA, objetivos y continuidad. Consulta de solo lectura.</p></div>`;
}
function visible(){const auth=window.EDDAuth;const session=auth&&auth.getSession&&auth.getSession();const hash=location.hash||'';return !!session && (hash.startsWith('#/lider/dashboard')||hash.startsWith('#/lider/mi-area')) && !!document.querySelector('#app-root .backend-live-section');}
function mount(){const old=document.getElementById('eddHierarchyDemo');if(!visible()){if(old)old.remove();return}
 const session=window.EDDAuth.getSession();const user=(window.EDDAuth.getAppUser&&window.EDDAuth.getAppUser())||{};const me=String(user.empleado||user.employeeId||session.employeeId||session.empleado||'');
 const next=(me==='272464'||me==='255989')?'jacqueline':'general';
 const root=document.querySelector('#app-root .backend-live-section');if(!root)return;
 if(old&&old.parentNode===root&&activeProfile===next)return;
 if(old)old.remove();activeProfile=next;selected='todos';selectedPerson='';
 const section=document.createElement('section');section.id='eddHierarchyDemo';root.appendChild(section);draw();
}
new MutationObserver(()=>{clearTimeout(timer);timer=setTimeout(mount,100)}).observe(document.getElementById('app-root')||document.body,{subtree:true,childList:true});
window.addEventListener('hashchange',()=>setTimeout(mount,70));mount();
})();