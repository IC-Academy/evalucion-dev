/* PIP STG — interfaz DO y líder. Autorización real en backend; aquí solo se presenta lo permitido. */
(function () {
  'use strict';
  const A = window.PIPApi, $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ST = { awaiting_goals: ['Pendiente de objetivos', 'warn'], active: ['En seguimiento', ''], awaiting_do: ['Pendiente de validación DO', 'warn'], closed: ['Cerrado', 'ok'], cancelled: ['Anulado', 'warn'], pending_activation: ['Pendiente de iniciar plan', 'warn'] };
  const EVS = { released: 'Liberada', closed: 'Cerrada' };
  const evResult = c => 'Black Spot (cuadrante ' + esc(c.quadrant || 1) + ')' + (c.evaluationState ? ' · Evaluación ' + esc(EVS[c.evaluationState] || c.evaluationState) : '') + (c.originalResult ? ' · <b>Resultado original</b> (evaluación EDD): Actitud ' + esc(c.originalResult.attitudePct) + '% · Desempeño ' + esc(c.originalResult.performancePct) + '%' : '');
  const DEC = { improved: 'Mejoró', continue_monitoring: 'Continuar monitoreo', not_met: 'No cumplió' };
  const OUT = { met: 'Cumplido', on_track: 'En camino', partial: 'Parcial', not_met: 'No cumplido' };
  const S = { me: null, data: null, tab: 'cases', sel: null, det: null, busy: false };
  const msg = (t, err) => { $('msg').innerHTML = t ? '<div class="msg' + (err ? ' err' : '') + '">' + esc(t) + '</div>' : ''; if (t) window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const pill = k => { const x = ST[k] || [k, '']; return '<span class="pill ' + x[1] + '">' + esc(x[0]) + '</span>'; };
  const errMsg = e => (e && e.message) || 'Ocurrió un error.';
  async function guard(fn) {
    const k = S.sel || 'global'; S.fl = S.fl || {};
    if (S.busy || S.fl[k]) return; // una sola operación en vuelo por expediente
    S.busy = true; S.fl[k] = 1;
    document.querySelectorAll('button:not([disabled])').forEach(b => { b.disabled = true; b.dataset.guardOff = '1'; });
    try { await fn(); } catch (e) { msg(errMsg(e), true); }
    finally { S.busy = false; delete S.fl[k]; document.querySelectorAll('button[data-guard-off]').forEach(b => { b.disabled = false; delete b.dataset.guardOff; }); }
  }

  async function boot() {
    try { S.me = await A.me(); } catch (e) { $('app').innerHTML = '<div class="empty">' + (e.status === 401 ? 'Tu sesión expiró o no has iniciado sesión. <a href="index.html">Ir a EDD</a>.' : 'No tienes acceso a este módulo.') + '</div>'; return; }
    if (!S.me.canAccess) { $('app').innerHTML = '<div class="empty">No tienes acceso al módulo PIP.</div>'; return; }
    $('who').textContent = S.me.user.name + ' · ' + (S.me.role === 'do' ? 'Desarrollo Organizacional' : 'Líder directo');
    await refresh();
  }
  async function refresh(keepSel, expectCase) { S.data = await A.list(S.f); if (expectCase && !S.data.cases.some(c => c.caseId === expectCase)) { await new Promise(r => setTimeout(r, 2500)); S.data = await A.list(S.f); } if (S.sel && keepSel !== false) { try { S.det = await A.detail(S.sel); const lc = S.data.cases.find(c => c.caseId === S.sel); if (lc && S.det && S.det.case && S.det.case.status) lc.status = S.det.case.status; } catch (e) { S.det = null; S.sel = null; } } render(); }

  function render() {
    const d = S.data, isDO = S.me.role === 'do';
    let h = '';
    const kp = k => '<div class="kpis">' + [['Black Spot', k.totalBlackSpot], ['Sin plan', k.pendingEnable], ['Esperan objetivos', k.awaitingGoals], ['En seguimiento', k.active], ['Por vencer (≤3 d)', k.dueSoon], ['Vencidos', k.overdue], ['Por validar', k.awaitingValidation], ['Cerrados', k.closed], ...(k.cancelled == null ? [] : [['Anulados', k.cancelled]])].map(x => '<div class="card kpi"><b>' + esc(x[1]) + '</b><span>' + x[0] + '</span></div>').join('') + '</div>';
    const ST = { pending_activation: 'Sin plan', awaiting_goals: 'Pendiente de objetivos', active: 'En seguimiento', awaiting_do: 'Pendiente de validación DO', closed: 'Cerrado', cancelled: 'Anulado' };
    if (isDO && d.dashboard) {
      h += '<h3 class="muted" style="margin:6px 0">Indicadores reales</h3>' + kp(d.dashboard);
      if (d.dashboardTest) h += '<details class="muted"><summary>Registros de prueba (no afectan los indicadores reales)</summary>' + kp(d.dashboardTest) + '</details>';
      const fc = d.facets || { areas: [], leaders: [], statuses: [] }, f = S.f || {};
      const sel = (id, lab, opts) => '<label>' + lab + '<select id="' + id + '"><option value="">Todos</option>' + opts.map(o => '<option value="' + esc(o[0]) + '"' + (String(f[id.slice(2)] || '') === String(o[0]) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select></label>';
      h += '<div class="card grid2" id="filters">' + sel('f-area', 'Área', fc.areas.map(a => [a, a])) + sel('f-leader', 'Líder', fc.leaders.map(l => [l.id, l.name])) + sel('f-status', 'Estado del PIP', fc.statuses.map(x => [x, ST[x] || x])) + '<label>Colaborador (nombre o número)<input id="f-employee" value="' + esc(f.employee || '') + '"></label><button class="btn" id="f-clear" type="button">Limpiar filtros</button></div>';
    }
    const tabs = isDO ? [['cases', 'Expedientes'], ['cand', 'Black Spot sin plan (' + d.candidates.length + ')'], ['pend', 'Seguimientos pendientes / vencidos'], ['val', 'Por validar y cerrar']] : [['cases', 'Mis colaboradores Black Spot']];
    h += '<div class="tabs">' + tabs.map(t => '<button class="tab' + (S.tab === t[0] ? ' on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>';
    h += '<div class="layout"><div>' + listHtml() + '</div><div class="card" id="detail">' + detailHtml() + '</div></div>';
    if (d.truncated) h += '<p class="muted">Se muestran los primeros 100 expedientes.</p>';
    $('app').innerHTML = h; bind();
  }
  function listHtml() {
    const d = S.data, leader = S.me.role === 'leader'; let items = [];
    const candidates = d.candidates.map((c, i) => '<button class="row" data-cand="' + i + '"><b>' + esc(c.employeeName) + (c.isDemo ? ' <span class="pill demo">PRUEBA</span>' : '') + '</b><small>' + esc(c.area) + ' · ' + esc(c.position) + '</small><br>' + (leader ? '<span class="pill warn">Iniciar plan de mejora →</span>' : pill('pending_activation')) + '</button>').join('');
    if (S.tab === 'cand') return candidates || '<div class="empty">Sin candidatos Black Spot pendientes.</div>';
    items = d.cases;
    if (S.tab === 'pend') items = items.filter(c => c.status === 'active' && c.milestones.some(m => m.state === 'overdue' || m.state === 'due' || m.dueSoon));
    if (S.tab === 'val') items = items.filter(c => c.status === 'awaiting_do');
    return (leader ? candidates : '') + (items.length ? items.map(c => '<button class="row' + (S.sel === c.caseId ? ' sel' : '') + '" data-case="' + esc(c.caseId) + '"><b>' + esc(c.employeeName) + (c.isDemo ? ' <span class="pill demo">PRUEBA</span>' : '') + '</b><small>' + esc(c.area) + ' · Líder: ' + esc(c.leaderName || c.leaderId) + '</small><br>' + (leader && c.status === 'awaiting_goals' ? '<span class="pill warn">Registrar plan de mejora →</span>' : pill(c.status)) + c.milestones.filter(m => m.state === 'overdue').map(m => '<span class="pill bad">Día ' + m.milestone + ' vencido</span>').join('') + c.milestones.filter(m => m.dueSoon).map(m => '<span class="pill warn">Día ' + m.milestone + ' por vencer</span>').join('') + '</button>').join('') : (leader && candidates ? '' : '<div class="empty">Sin expedientes en esta vista.</div>'));
  }
  function detailHtml() {
    if (S.cand) { const c = S.cand, leader = S.me.role === 'leader'; return '<h2>' + esc(c.employeeName) + '</h2><p class="muted">' + esc(c.area) + ' · ' + esc(c.position) + ' · Periodo ' + esc(c.periodId) + '</p><p class="muted">Número de empleado: <b>' + esc(c.employeeId) + '</b> · Resultado de la evaluación: <b>Black Spot (cuadrante 1) · Evaluación liberada/cerrada</b></p>' + (leader ? '<p>Registra los objetivos SMART para iniciar el seguimiento de 30 días.</p><button class="btn" id="enable">Iniciar plan de mejora</button>' : '<p class="muted">Pendiente de que el líder directo registre el plan de mejora.</p>'); }
    const x = S.det; if (!x) return '<div class="empty">Selecciona un expediente.</div>';
    const c = x.case, a = x.actions, isDO = S.me.role === 'do';
    let h = '<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><h2>' + esc(c.employeeName) + (c.isDemo ? ' <span class="pill demo">PRUEBA</span>' : '') + '</h2><p class="muted">' + esc(c.area) + ' · ' + esc(c.position) + ' · Líder: ' + esc(c.leaderName || c.leaderId) + ' · Periodo ' + esc(c.periodId) + '</p><p class="muted">Número de empleado: <b>' + esc(c.employeeId) + '</b> · Resultado de la evaluación: <b>' + evResult(c) + '</b></p></div><div>' + pill(c.status) + (c.closureDecision ? '<span class="pill ok">' + esc(DEC[c.closureDecision] || c.closureDecision) + '</span>' : '') + '</div></div>';
    h += '<p class="muted">Fecha de referencia del servidor: <b>' + esc(x.today) + '</b>' + (x.dayCounter ? ' · Día ' + Math.min(x.dayCounter.elapsed, 30) + ' de 30' : ' · Contador no iniciado') + '</p>';
    const m = x.milestones;
    h += '<div class="tl"><div class="st done"><b>Expediente iniciado</b><small>' + esc((c.activatedAt || '').slice(0, 10)) + '</small></div><div class="st ' + (c.startDate ? 'done' : 'att') + '"><b>Objetivos / inicio</b><small>' + esc(c.startDate || 'Pendiente') + '</small></div>' + m.map(k => '<div class="st ' + (k.state === 'completed' ? 'done' : k.state === 'overdue' ? 'late' : k.state === 'due' ? 'att' : '') + '"><b>Día ' + k.milestone + '</b><small>' + (k.dueDate ? esc(k.dueDate) + ' · ' : '') + ({ completed: 'Completado' + (k.completedLate ? ' (tardío)' : ''), overdue: 'Vencido', due: 'Vence hoy', pending: 'Pendiente', not_started: 'No iniciado' }[k.state]) + '</small></div>').join('').replace(/(<div class="st[^]*?<\/div>)(?=$)/, '$1') + '</div>';
    if (c.competencies.length) h += '<h3>Competencias con calificaciones bajas (origen de la evaluación)</h3>' + c.competencies.map(k => '<span class="pill bad">' + esc(k.name || k.code) + ' · ' + esc(k.score) + '</span>').join('');
    if (a.canRegisterGoals) h += goalsForm(x);
    if (x.goals.length) h += '<h3>Objetivos SMART</h3>' + x.goals.map(g => '<div class="box"><b>' + esc(g.goalId) + ' · ' + esc(g.competency) + '</b><br>' + esc(g.objective) + '<br><small class="muted">Indicador: ' + esc(g.indicator) + ' · Base: ' + esc(g.baseline) + ' · Meta: ' + esc(g.target) + '<br>Acciones: ' + esc(g.actions) + '<br>Evidencia: ' + esc(g.expectedEvidence) + '</small></div>').join('');
    [15, 30].forEach(n => { const r = x.reviews[n]; if (r && r.length) h += '<h3>Seguimiento día ' + n + (r[0].overdue ? ' (registrado con retraso)' : '') + '</h3><small class="muted">Capturado: ' + esc(String(r[0].completedAt || '').slice(0, 10)) + '</small>' + r.map(e => '<div class="box"><b>' + esc(e.goalId) + '</b> · ' + esc(OUT[e.outcome] || e.outcome) + ' · ' + esc(e.progressPct) + '%<br>' + esc(e.actual) + '<br><small class="muted">' + esc(e.notes) + (e.correctiveActions ? ' · Acciones correctivas: ' + esc(e.correctiveActions) : '') + (e.conclusion ? '<br>Conclusión: ' + esc(e.conclusion) : '') + '</small></div>').join(''); });
    h += '<h3>Evidencias (' + x.evidence.length + ')</h3>' + (x.evidence.length ? x.evidence.map(e => '<div class="box" style="display:flex;justify-content:space-between;gap:8px;align-items:center"><span>' + esc(e.fileName) + ' <small class="muted">· ' + esc(e.goalId) + ' · día ' + esc(e.milestone) + ' · ' + Math.round(e.sizeBytes / 1024) + ' KB</small></span><button class="btn sec" data-dl="' + esc(e.evidenceId) + '" data-fn="' + esc(e.fileName) + '">Consultar</button></div>').join('') : '<p class="muted">Sin evidencias.</p>');
    if (a.canUploadEvidence) h += uploadForm(x);
    if (a.canReview15) h += reviewForm(x, 15); if (a.canReview30) h += reviewForm(x, 30);
    if (a.canClose) h += '<h3>Validación y cierre (DO)</h3><label>Decisión<select id="cl-dec"><option value="improved">Mejoró</option><option value="continue_monitoring">Continuar monitoreo</option><option value="not_met">No cumplió</option></select></label><label>Justificación (mín. 10 caracteres)<textarea id="cl-notes"></textarea></label><p><button class="btn" id="close">Validar y cerrar PIP</button></p>';
    if (c.status === 'closed') h += '<h3>Cierre</h3><div class="box"><b>' + esc(DEC[c.closureDecision] || c.closureDecision) + '</b><br>' + esc(c.closureNotes) + '</div>';
    return h;
  }
  function uploadForm(x) { const opts = x.goals.map(g => '<option value="' + g.goalId + '">' + g.goalId + '</option>').join(''); return '<h3>Cargar evidencia</h3><div class="grid2"><label>Objetivo<select id="ev-goal">' + opts + '</select></label><label>Hito<select id="ev-ms"><option value="15">Día 15</option><option value="30">Día 30</option></select></label><label class="full">Archivo (PDF, PNG, JPG, DOCX, XLSX, TXT · máx. 4.5 MB)<input type="file" id="ev-file" accept=".pdf,.png,.jpg,.jpeg,.docx,.xlsx,.txt"></label></div><p><button class="btn sec" id="ev-up">Subir evidencia</button></p>'; }
  function goalsForm(x) {
    const opts = x.case.competencies.map(k => '<option value="' + esc(k.code) + '">' + esc(k.name || k.code) + ' (' + esc(k.score) + ')</option>').join('');
    return '<h3>Registrar plan de mejora · Objetivos SMART (1 a 5)</h3><p class="muted">Al confirmar inicia el contador de 30 días. Esta acción se realiza una sola vez.</p><div id="goals">' + goalBlock(opts, 0) + '</div><p><button class="btn sec" id="g-add">+ Agregar objetivo</button> <button class="btn" id="g-save">Guardar plan de mejora e iniciar contador</button></p><template id="g-tpl">' + goalBlock(opts, -1) + '</template>';
  }
  function goalBlock(opts, i) { return '<div class="box goal"><div style="display:flex;justify-content:space-between;align-items:center"><b>Objetivo</b><button type="button" class="btn sec g-del">Eliminar objetivo</button></div><div class="grid2"><label>Competencia<select data-f="competency">' + opts + '</select></label><label>Indicador<input data-f="indicator"></label><label class="full">Objetivo específico<textarea data-f="objective"></textarea></label><label>Línea base<input data-f="baseline"></label><label>Meta<input data-f="target"></label><label class="full">Acciones<textarea data-f="action"></textarea></label><label class="full">Evidencia<input data-f="expectedEvidence"></label></div></div>'; }
  function reviewForm(x, n) {
    const ev = x.evidence;
    return '<h3>Seguimiento día ' + n + '</h3><div class="rv" data-n="' + n + '">' + x.goals.map(g => '<div class="box" data-g="' + g.goalId + '"><b>' + g.goalId + ' · ' + esc(g.objective) + '</b><div class="grid2"><label>Resultado actual<input data-f="actual"></label><label>Avance vs meta (0–100)<input type="number" min="0" max="100" data-f="progressPct"></label><label>Valoración<select data-f="outcome"><option value="on_track">En camino</option><option value="met">Cumplido</option><option value="partial">Parcial</option><option value="not_met">No cumplido</option></select></label><label>Evidencia<select data-f="evidenceIds" multiple size="3">' + ev.map(e => '<option value="' + esc(e.evidenceId) + '">' + esc(e.fileName) + '</option>').join('') + '</select></label><label class="full">Observaciones<textarea data-f="notes"></textarea></label><label class="full">Acciones correctivas (obligatorio si Parcial / No cumplido)<textarea data-f="correctiveActions"></textarea></label></div></div>').join('') + (n === 30 ? '<label>Conclusión del día 30<textarea id="rv-concl"></textarea></label>' : '') + '<p class="muted">Si el seguimiento ya venció se registra con retraso; se conserva la fecha real de captura.</p><p><button class="btn" data-save="' + n + '">Guardar seguimiento día ' + n + '</button></p></div>';
  }

  function bind() {
    ['area', 'leader', 'status', 'employee'].forEach(k => { const e = $('f-' + k); if (e) e.onchange = () => guard(async () => { S.f = Object.assign({}, S.f, { [k]: e.value.trim() }); await refresh(); }); });
    const fcl = $('f-clear'); if (fcl) fcl.onclick = () => guard(async () => { S.f = {}; await refresh(); });
    document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { S.tab = b.dataset.tab; S.cand = null; render(); });
    document.querySelectorAll('[data-case]').forEach(b => b.onclick = () => guard(async () => { S.cand = null; S.sel = b.dataset.case; S.det = await A.detail(S.sel); msg(''); render(); $('detail')?.scrollIntoView({behavior:'smooth',block:'start'}); }));
    document.querySelectorAll('[data-cand]').forEach(b => b.onclick = () => { S.cand = S.data.candidates[+b.dataset.cand]; S.sel = null; S.det = null; render(); $('detail')?.scrollIntoView({behavior:'smooth',block:'start'}); });
    const en = $('enable'); if (en) en.onclick = () => guard(async () => { const r = await A.activate(S.cand, (S._rqByEvaluation ||= {})[S.cand.evaluationId] || (S._rqByEvaluation[S.cand.evaluationId] = A.rid())); delete S._rqByEvaluation[S.cand.evaluationId]; msg('Plan iniciado. Registra los objetivos SMART; el contador comienza al guardar.'); S.sel = r.caseId; S.cand = null; S.tab = 'cases'; await refresh(true, r.caseId); $('detail')?.scrollIntoView({behavior:'smooth',block:'start'}); });
    document.querySelectorAll('[data-dl]').forEach(b => b.onclick = () => guard(async () => { const r = await A.download(b.dataset.dl); const bin = atob(r.contentBase64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); const url = URL.createObjectURL(new Blob([u], { type: r.mime })); const a = document.createElement('a'); a.href = url; a.download = r.fileName; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000); }));
    const gl = $('goals'); if (gl) gl.onclick = e => { const d = e.target.closest && e.target.closest('.g-del'); if (!d) return; if (document.querySelectorAll('.goal').length <= 1) return msg('El plan debe tener al menos un objetivo.', true); d.closest('.goal').remove(); msg(''); };
    const add = $('g-add'); if (add) add.onclick = () => { if (document.querySelectorAll('.goal').length >= 5) return msg('Máximo 5 objetivos.', true); $('goals').appendChild($('g-tpl').content.cloneNode(true)); };
    const gs = $('g-save'); if (gs) gs.onclick = () => guard(async () => { const goals = [...document.querySelectorAll('.goal')].map(b => { const o = {}; b.querySelectorAll('[data-f]').forEach(f => o[f.dataset.f] = f.value.trim()); return o; }); const r = await A.goals(S.sel, goals, S.det.case.revision, S._gq || (S._gq = A.rid())); S._gq = null; msg('Objetivos registrados. Contador iniciado el ' + r.startDate + ' (día 15: ' + r.due15 + ', día 30: ' + r.due30 + ').'); await refresh(); });
    const up = $('ev-up'); if (up) up.onclick = () => guard(async () => { const f = $('ev-file').files[0]; if (!f) throw new Error('Selecciona un archivo.'); if (f.size > 4500000) throw new Error('El archivo excede 4.5 MB.'); const b64 = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(f); }); const r = await A.upload(S.sel, { goalId: $('ev-goal').value, milestone: $('ev-ms').value, fileName: f.name, mime: f.type, contentBase64: b64, requestId: A.rid() }); msg('Evidencia cargada: ' + r.evidenceId + (r.duplicate ? ' (ya existía)' : '')); await refresh(); });
    document.querySelectorAll('[data-save]').forEach(b => b.onclick = () => guard(async () => { const n = +b.dataset.save, box = b.closest('.rv'); const entries = [...box.querySelectorAll('[data-g]')].map(e => { const o = { goalId: e.dataset.g }; e.querySelectorAll('[data-f]').forEach(f => { o[f.dataset.f] = f.multiple ? [...f.selectedOptions].map(x => x.value) : (f.type === 'number' ? Number(f.value) : f.value.trim()); }); return o; }); const body = { milestone: n, entries, revision: S.det.case.revision, requestId: S['_r' + n] || (S['_r' + n] = A.rid()) }; if (n === 30) body.conclusion = ($('rv-concl').value || '').trim(); const r = await A.review(S.sel, body); S['_r' + n] = null; msg('Seguimiento día ' + n + ' registrado' + (r.late ? ' (con retraso)' : '') + '.'); await refresh(); }));
    const cl = $('close'); if (cl) cl.onclick = () => guard(async () => { const r = await A.close(S.sel, { decision: $('cl-dec').value, notes: $('cl-notes').value.trim(), revision: S.det.case.revision, requestId: A.rid() }); msg('PIP cerrado: ' + (DEC[r.decision] || r.decision)); await refresh(); });
  }
  boot();
})();


