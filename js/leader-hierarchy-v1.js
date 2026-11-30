/* ============================================================================
 * leader-hierarchy-v1.js · EDD México · STG
 * Módulo "Evaluaciones de mis líderes" (reportes indirectos), debajo de Mi equipo.
 *
 * - Datos reales: GET /leader/hierarchy y GET /leader/hierarchy/evaluation
 *   (workflows n8n "EDD MX — Leader Hierarchy" / "... Evaluation").
 * - SOLO LECTURA: este módulo no llama a ningún endpoint de escritura.
 * - El alcance lo decide el backend a partir del token de sesión; el navegador
 *   solo indica qué expediente quiere ver y el backend valida el subárbol.
 * - Carga independiente: cualquier falla queda contenida aquí y no afecta a
 *   la tabla "Mi equipo" (GET /leader/team), que no se modifica.
 * - Nine Box: solo actitud/desempeño oficiales de la evaluación del líder;
 *   nunca autoevaluación, nunca nulos convertidos en cero.
 * ========================================================================== */
(function (global) {
  'use strict';

  const ROOT_ID = 'eddLeaderHierarchy';
  const state = {
    status: 'idle',          // idle | loading | ready | empty | hidden | error
    data: null,
    error: null,
    selectedLeader: null,
    search: '',
    record: { id: null, status: 'idle', data: null, error: null },
    loadedAt: 0,
    preview: false,
    loadSeq: 0
  };
  const CACHE_MS = 60000;
  const PREVIEW_ADMIN = '255989';
  function canTestJacqueline() {
    try { const u=global.EDDAuth && global.EDDAuth.getAppUser && global.EDDAuth.getAppUser();
      return global.location.hostname === 'stg.evaluacion.intercon.com.mx' && u && String(u.empleado)===PREVIEW_ADMIN;
    } catch (e) { return false; }
  }
  let timer = 0;
  let inflight = null;

  const esc = (s) => String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
  const fmt = (v, d) => (isNum(v) ? v.toFixed(d === undefined ? 2 : d) : '—');
  const signed = (v) => (isNum(v) ? (v > 0 ? '+' : '') + v.toFixed(2) : '—');
  const PROCESS = {
    draft: ['Autoevaluación en borrador', 'gray'], submitted: ['Autoevaluación enviada', 'yellow'],
    leader_submitted: ['Evaluación del líder enviada', 'blue'], calibration: ['En calibración', 'yellow'],
    released: ['Resultado liberado', 'green'], closed: ['Cerrada', 'green']
  };
  const badge = (txt, color) => '<span class="badge badge-' + (color || 'gray') + '">' + esc(txt) + '</span>';

  function statusBadge(m) {
    if (m.processState && PROCESS[m.processState]) return badge(PROCESS[m.processState][0], PROCESS[m.processState][1]);
    if (m.leaderStatus === 'Completada') return badge('Evaluación del líder completada', 'blue');
    if (m.leaderStatus) return badge('Líder: ' + m.leaderStatus, 'yellow');
    if (m.selfStatus) return badge('Autoevaluación: ' + m.selfStatus, 'gray');
    return badge('Sin evaluación iniciada', 'gray');
  }
  function nineBoxBadge(nb) {
    if (!nb || nb.status === 'pending_leader') return '<span class="muted">Pendiente del líder</span>';
    if (nb.status !== 'ok') return badge('Información insuficiente', 'gray');
    const info = global.EDDCalc && global.EDDCalc.CUADRANTES_INFO ? global.EDDCalc.CUADRANTES_INFO[nb.quadrant] : null;
    const color = info ? info.color : '#3b82c4';
    return '<span class="badge" style="background:' + esc(color) + ';color:#fff">' + esc(nb.quadrant + ' · ' + (nb.quadrantName || (info && info.nombre) || '')) + '</span>';
  }
  function calibratedCell(m) {
    const c = m.calibration;
    if (!c) return '<span class="muted">—</span>';
    if (c.state !== 'completed' || !isNum(c.calibratedScore)) return badge('Calibración en curso', 'yellow');
    const changed = isNum(m.leaderScore) && Math.abs(c.calibratedScore - m.leaderScore) >= 0.005;
    return '<span class="badge badge-' + (changed ? 'blue' : 'green') + '" title="' + (changed ? 'Ajustado en calibración' : 'Sin ajuste en calibración') + '">' + esc(fmt(c.calibratedScore)) + (changed ? ' · ajustado' : '') + '</span>';
  }

  // ---------------------------------------------------------------- visibilidad
  function visible() {
    const cfg = global.APP_CONFIG || {};
    if (cfg.mode !== 'api') return false;
    const hash = location.hash || '';
    if (!(hash.indexOf('#/lider/dashboard') === 0 || hash.indexOf('#/lider/mi-area') === 0)) return false;
    const auth = global.EDDAuth;
    if (!auth || !auth.getSession || !auth.getSession()) return false;
    return !!document.querySelector('#app-root .backend-live-section');
  }

  // ---------------------------------------------------------------- datos
  function load(force) {
    if (!global.EDDApi || typeof global.EDDApi.leaderHierarchy !== 'function') { state.status = 'hidden'; return Promise.resolve(); }
    if (!force && state.data && Date.now() - state.loadedAt < CACHE_MS) return Promise.resolve();
    if (inflight) return inflight;
    state.status = 'loading'; state.error = null; draw();
    const seq = ++state.loadSeq;
    const request = state.preview ? global.EDDApi.leaderHierarchyStgPreview(!!force) : global.EDDApi.leaderHierarchy(!!force);
    inflight = request.then((r) => {
      if (seq !== state.loadSeq) return;
      const data = r && r.data ? r.data : null;
      if (!r || r.success === false || !data) throw new Error('Respuesta inválida del servidor.');
      state.data = data; state.loadedAt = Date.now();
      const leaders = Array.isArray(data.leaders) ? data.leaders : [];
      state.status = leaders.length ? 'ready' : 'empty';
      if (!leaders.some((l) => l.employeeId === state.selectedLeader)) state.selectedLeader = leaders.length ? leaders[0].employeeId : null;
    }).catch((err) => {
      if (seq !== state.loadSeq) return;
      // 403: el usuario no es líder/administrador → la sección no aplica (sin datos inventados).
      if (err && err.status === 403 && !canTestJacqueline()) { state.status = 'hidden'; state.data = null; return; }
      if (err && err.tipo === 'unauthorized') { state.status = 'hidden'; return; } // auth.js gestiona la sesión expirada
      state.status = 'error'; state.error = (err && err.message) || 'No fue posible cargar la información.';
      console.error('EDD leader hierarchy:', err);
    }).finally(() => { inflight = null; draw(); });
    return inflight;
  }

  function openRecord(employeeId) {
    if (!/^[0-9]{1,12}$/.test(String(employeeId || ''))) return;
    state.record = { id: String(employeeId), status: 'loading', data: null, error: null };
    drawRecord();
    const request = state.preview ? global.EDDApi.leaderHierarchyStgPreviewEvaluation(employeeId) : global.EDDApi.leaderHierarchyEvaluation(employeeId);
    const previewScope=state.preview;
    request.then((r) => {
      if (state.preview !== previewScope) return;
      if (state.record.id !== String(employeeId)) return;
      if (!r || r.success === false || !r.data) throw new Error('Respuesta inválida del servidor.');
      state.record.status = 'ready'; state.record.data = r.data;
    }).catch((err) => {
      if (state.record.id !== String(employeeId) || state.preview !== previewScope) return;
      state.record.status = 'error';
      state.record.error = err && err.status === 403 ? 'No tienes autorización para consultar este expediente.' : ((err && err.message) || 'No fue posible cargar el expediente.');
    }).finally(() => drawRecord());
  }

  // ---------------------------------------------------------------- render
  function shell(inner) {
    return '<div class="card" style="margin-top:22px"><div class="admin-panel-head"><div>' +
      '<span class="admin-section-kicker">EQUIPO DE MIS LÍDERES · REPORTES INDIRECTOS</span>' +
      '<h2>Evaluaciones de mis líderes</h2>' +
      '<p>Consulta cómo tus líderes subordinados evaluaron a sus colaboradores. Solo lectura.</p>'+
      (state.preview?'<p style="margin:7px 0;color:#9c6416"><strong>REVISIÓN STG:</strong> sesión de Jorge, alcance de Jacqueline, sin suplantar identidad. Sin permisos de escritura.</p>':'')+'</div>' +
      (canTestJacqueline()?'<button class="btn btn-outline btn-sm" style="margin:4px" data-edh="preview">'+(state.preview?'Volver a mi jerarquía':'Probar jerarquía de Jacqueline (STG)')+'</button>':'')+
      '<button class="btn btn-outline btn-sm" data-edh="reload">Actualizar</button></div>' + inner + '</div>';
  }

  function draw() {
    const root = document.getElementById(ROOT_ID);
    if (!root) return;
    if (state.status === 'hidden' || state.status === 'idle') { root.innerHTML = ''; return; }
    if (state.status === 'loading' && !state.data) {
      root.innerHTML = shell('<p class="muted" role="status" style="padding:18px 0">Cargando la estructura de tus líderes…</p>');
      return bind(root);
    }
    if (state.status === 'error') {
      root.innerHTML = shell('<div class="alert alert-warning" role="alert" style="margin:12px 0">' + esc(state.error) +
        ' <button class="btn btn-outline btn-sm" data-edh="reload">Reintentar</button></div><p class="backend-read-note">Mi equipo sigue disponible arriba.</p>');
      return bind(root);
    }
    if (state.status === 'empty') {
      root.innerHTML = shell('<p class="muted" style="padding:14px 0">No tienes líderes subordinados con personal asignado en el periodo ' + esc(state.data.periodId || '') + '.</p>');
      return bind(root);
    }
    const d = state.data;
    const leaders = d.leaders || [];
    const sel = leaders.find((l) => l.employeeId === state.selectedLeader) || leaders[0];
    const q = state.search.trim().toLowerCase();
    const team = (sel.team || []).filter((m) => !q || ((m.name || '') + ' ' + m.employeeId + ' ' + (m.position || '') + ' ' + (m.area || '')).toLowerCase().indexOf(q) !== -1);
    const allIndirect = leaders.reduce((acc, l) => acc.concat(l.team || []), []);
    const leaderDone = allIndirect.filter((m) => m.leaderStatus === 'Completada').length;
    const kpi = (label, value, color) => '<div class="kpi-card"><div class="kpi-value ' + (color ? 'kpi-' + color : '') + '">' + esc(value) + '</div><div class="kpi-label">' + esc(label) + '</div></div>';

    const selector = leaders.map((l) => {
      const on = l.employeeId === sel.employeeId;
      return '<button type="button" class="btn ' + (on ? 'btn-primary' : 'btn-outline') + ' btn-sm" style="margin:4px 6px 4px 0;text-align:left" aria-pressed="' + on + '" data-edh="leader" data-id="' + esc(l.employeeId) + '">' +
        esc(l.name || l.employeeId) + ' <small style="opacity:.8">· ' + esc(l.teamCount) + ' a cargo' + (l.level > 1 ? ' · nivel ' + esc(l.level) : '') + '</small></button>';
    }).join('');

    const rows = team.map((m) => '<tr>' +
      '<td><div class="backend-person-cell"><strong>' + esc(m.name || m.employeeId) + '</strong><small>' + esc(m.employeeId) + '</small></div></td>' +
      '<td>' + esc(m.position || '—') + '<br><small class="muted">' + esc(m.area || '') + '</small></td>' +
      '<td>' + esc(m.evaluatorName || m.evaluatorId || '—') + (m.evaluatorMatchesAssignment === false ? '<br><small class="muted">Asignado: ' + esc(m.assignedLeaderName || m.assignedLeaderId) + '</small>' : '') + '</td>' +
      '<td><strong>' + fmt(m.selfScore) + '</strong></td>' +
      '<td><strong>' + fmt(m.leaderScore) + '</strong></td>' +
      '<td>' + signed(m.difference) + '</td>' +
      '<td>' + statusBadge(m) + '</td>' +
      '<td>' + calibratedCell(m) + '</td>' +
      '<td>' + nineBoxBadge(m.nineBox) + '</td>' +
      '<td>' + (m.canViewRecord ? '<button class="btn btn-outline btn-sm" data-edh="record" data-id="' + esc(m.employeeId) + '">Ver expediente</button>' : '') + '</td>' +
      '</tr>').join('');

    const occupants = (sel.team || []).filter((m) => m.nineBox && m.nineBox.status === 'ok')
      .map((m) => ({ empleado: m.employeeId, nombre: m.name || m.employeeId, cuadrante: m.nineBox.quadrant, destacado: false }));
    const noBox = (sel.team || []).length - occupants.length;
    const grid = global.EDDCharts && global.EDDCharts.renderNineBoxFull
      ? global.EDDCharts.renderNineBoxFull({ ocupantes: occupants, onCellClickJs: null, onMarkerClickJs: null }) : '';

    root.innerHTML = shell(
      '<div class="kpi-grid">' + kpi('Reportes directos', d.summary.directReports) + kpi('Reportes indirectos', d.summary.indirectReports) +
      kpi('Líderes subordinados', leaders.length) + kpi('Evaluaciones de líder completadas', leaderDone + ' / ' + allIndirect.length, leaderDone === allIndirect.length ? 'green' : 'yellow') + '</div>' +
      '<div style="margin:16px 0 6px"><strong>Responsables subordinados</strong><p class="muted" style="margin:2px 0 8px">Selecciona un líder para revisar a quiénes evaluó.</p>' + selector + '</div>' +
      '<div class="admin-panel-head" style="margin-top:12px"><div><h3 style="margin:0">Equipo de ' + esc(sel.name || sel.employeeId) + '</h3>' +
      '<p class="muted" style="margin:2px 0 0">' + esc(sel.position || '') + (sel.parentLeaderName && sel.level > 1 ? ' · reporta a ' + esc(sel.parentLeaderName) : '') + '</p></div>' +
      '<input type="search" data-edh="search" value="' + esc(state.search) + '" aria-label="Buscar colaborador" placeholder="Buscar colaborador" style="padding:9px 11px;border:1px solid #d8e4f1;border-radius:9px;max-width:260px;width:100%"></div>' +
      '<div class="admin-table-wrap"><table class="table"><thead><tr><th>Colaborador</th><th>Puesto / Área</th><th>Evaluado por</th><th>Auto</th><th>Líder</th><th>Diferencia</th><th>Estado</th><th>Calibrado</th><th>Nine Box</th><th></th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="10" class="muted">Sin colaboradores para el filtro seleccionado.</td></tr>') + '</tbody></table></div>' +
      '<p class="backend-read-note">Calificaciones en escala 1–5 del resultado global calculado por el backend. Diferencia = líder − autoevaluación. "—" indica que la evaluación aún no está completada.</p>' +
      '<div style="margin-top:18px"><h3>Nine Box del equipo de ' + esc(sel.name || '') + '</h3>' +
      '<p class="muted">Ubicación con actitud y desempeño oficiales de la evaluación del líder (no usa autoevaluación).' + (noBox ? ' ' + esc(noBox) + ' colaborador(es) sin ubicación por evaluación pendiente o información insuficiente.' : '') + '</p>' + grid + '</div>' +
      '<div id="eddLeaderHierarchyRecord"></div>' +
      '<p class="backend-read-note">Periodo ' + esc(d.periodId) + ' · Vista de consulta: no permite modificar evaluaciones, calibraciones, retroalimentaciones ni firmas.</p>'
    );
    bind(root);
    drawRecord();
  }

  function drawRecord() {
    const box = document.getElementById('eddLeaderHierarchyRecord');
    if (!box) return;
    const r = state.record;
    if (!r.id || r.status === 'idle') { box.innerHTML = ''; return; }
    const head = '<div class="card" style="margin-top:18px;border-left:4px solid #1d64af"><div class="admin-panel-head"><div><span class="admin-section-kicker">EXPEDIENTE · SOLO LECTURA</span>';
    if (r.status === 'loading') { box.innerHTML = head + '<h3>Cargando expediente…</h3></div></div></div>'; return; }
    if (r.status === 'error') { box.innerHTML = head + '<h3>Expediente no disponible</h3><p class="muted">' + esc(r.error) + '</p></div><button class="btn btn-outline btn-sm" data-edr="close">Cerrar</button></div></div>'; return bindRecord(box); }
    const x = r.data;
    const chain = (x.hierarchy && x.hierarchy.chain || []).map((p) => esc(p && (p.name || p.employeeId))).join(' → ');
    const sr = x.selfResult, lr = x.leaderResult, cal = x.calibration, nb = x.nineBox || {};
    const bar = (label, v100) => '<div style="display:flex;align-items:center;gap:9px;font-size:12px;margin:6px 0"><span style="width:150px">' + esc(label) + '</span>' +
      '<div class="progress" style="flex:1"><div class="progress-bar" style="width:' + (isNum(v100) ? Math.max(0, Math.min(100, v100)) : 0) + '%"></div></div><strong style="min-width:42px;text-align:right">' + (isNum(v100) ? v100.toFixed(1) : '—') + '</strong></div>';
    let nineHtml;
    if (nb.status === 'ok' && isNum(nb.attitudeScore) && isNum(nb.performanceScore) && global.EDDCharts && global.EDDCharts.renderNineBoxIndividual) {
      nineHtml = global.EDDCharts.renderNineBoxIndividual({ actitudProm: nb.attitudeScore / 20, desempenoProm: nb.performanceScore / 20, nombreColaborador: (x.employee && x.employee.name) || '' });
    } else if (nb.status === 'insufficient_data') {
      nineHtml = '<div class="alert alert-info">Información insuficiente para ubicar en la Nine Box (faltan ejes de actitud o desempeño en la evaluación del líder).</div>';
    } else {
      nineHtml = '<div class="alert alert-info">La ubicación en Nine Box estará disponible cuando el líder complete su evaluación.</div>';
    }
    const comps = (x.competencies || []).map((c) => '<tr><td><strong>' + esc(c.competencyId) + '</strong> ' + esc(c.name || '') + '<br><small class="muted">' + esc(c.section || 'Herramientas') + '</small></td><td>' + esc(c.self === null ? '—' : c.self) + '</td><td>' + esc(c.leader === null ? '—' : c.leader) + '</td><td>' + signed(c.gap) + '</td><td>' +
      (c.selfComment ? '<div><small class="muted">Colaborador:</small> ' + esc(c.selfComment) + '</div>' : '') + (c.leaderComment ? '<div><small class="muted">Líder:</small> ' + esc(c.leaderComment) + '</div>' : '') + '</td></tr>').join('');
    const objs = (x.objectives || []).map((o) => '<tr><td>' + esc(o.name || o.description || o.objectiveId) + (o.name && o.description ? '<br><small class="muted">' + esc(o.description) + '</small>' : '') + '</td><td>' + esc(o.goal || '—') + '</td><td>' +
      (isNum(o.employeeCompletionPercent) ? esc((o.employeeCompletionPercent <= 1 ? o.employeeCompletionPercent * 100 : o.employeeCompletionPercent).toFixed(1)) + '%' : '—') + ' · ' + fmt(o.employeeScore, 0) + '</td><td>' +
      (isNum(o.leaderValidatedPercent) ? esc(o.leaderValidatedPercent.toFixed(1)) + '%' : '—') + ' · ' + fmt(o.leaderScore, 0) + (o.leaderAdjustmentReason ? '<br><small class="muted">' + esc(o.leaderAdjustmentReason) + '</small>' : '') + '</td></tr>').join('');
    const comments = [['Fortalezas (autoevaluación)', sr && sr.strengths], ['Comentarios (autoevaluación)', sr && sr.comments], ['Fortalezas (líder)', lr && lr.strengths], ['Comentarios (líder)', lr && lr.comments]]
      .filter((p) => p[1]).map((p) => '<p><strong>' + esc(p[0]) + ':</strong> ' + esc(p[1]) + '</p>').join('');

    box.innerHTML = head + '<h3 style="margin:2px 0">' + esc((x.employee && x.employee.name) || r.id) + ' <small class="muted">' + esc(r.id) + '</small></h3>' +
      '<p class="muted" style="margin:2px 0">' + esc((x.employee && x.employee.position) || '') + ' · ' + esc((x.employee && x.employee.area) || '') + '</p>' +
      '<p class="muted" style="margin:2px 0">Estructura: ' + chain + ' · Evaluado por: <strong>' + esc((x.evaluator && (x.evaluator.name || x.evaluator.employeeId)) || '—') + '</strong></p></div>' +
      '<button class="btn btn-outline btn-sm" data-edr="close">Cerrar</button></div>' +
      '<div class="kpi-grid">' +
      '<div class="kpi-card"><div class="kpi-value">' + fmt(sr && sr.globalScore) + '</div><div class="kpi-label">Autoevaluación</div></div>' +
      '<div class="kpi-card"><div class="kpi-value">' + fmt(lr && lr.globalScore) + '</div><div class="kpi-label">Evaluación del líder (oficial)</div></div>' +
      '<div class="kpi-card"><div class="kpi-value">' + signed(x.difference) + '</div><div class="kpi-label">Diferencia</div></div>' +
      '<div class="kpi-card"><div class="kpi-value ' + (cal && isNum(cal.calibratedScore) ? 'kpi-blue' : 'kpi-gray') + '">' + (cal && isNum(cal.calibratedScore) ? fmt(cal.calibratedScore) : (cal ? 'En curso' : '—')) + '</div><div class="kpi-label">Resultado calibrado</div></div></div>' +
      (cal && cal.justification ? '<p class="muted"><strong>Justificación de calibración:</strong> ' + esc(cal.justification) + '</p>' : '') +
      '<div style="margin:12px 0"><h4>Actitud y desempeño (base 100)</h4>' + bar('Actitud · autoevaluación', sr && sr.attitudeScore) + bar('Actitud · líder', lr && lr.attitudeScore) + bar('Desempeño · autoevaluación', sr && sr.performanceScore) + bar('Desempeño · líder', lr && lr.performanceScore) + '</div>' +
      nineHtml +
      '<h4 style="margin-top:18px">Competencias</h4>' + (comps ? '<div class="admin-table-wrap"><table class="table"><thead><tr><th>Competencia</th><th>Auto</th><th>Líder</th><th>Brecha</th><th>Comentarios</th></tr></thead><tbody>' + comps + '</tbody></table></div>' : '<p class="muted">Sin respuestas completadas para mostrar.</p>') +
      '<h4 style="margin-top:18px">Objetivos</h4>' + (objs ? '<div class="admin-table-wrap"><table class="table"><thead><tr><th>Objetivo</th><th>Meta</th><th>Colaborador (% · estrellas)</th><th>Líder (% · estrellas)</th></tr></thead><tbody>' + objs + '</tbody></table></div>' : '<p class="muted">Sin objetivos completados para mostrar.</p>') +
      (comments ? '<h4 style="margin-top:18px">Comentarios</h4>' + comments : '') +
      '<p class="backend-read-note">Las secciones en borrador no se muestran. El riesgo de continuidad y las firmas no forman parte de esta vista.</p></div>';
    bindRecord(box);
    try { box.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { /* no crítico */ }
  }

  // ---------------------------------------------------------------- eventos
  function bind(root) {
    root.querySelectorAll('[data-edh="reload"]').forEach((b) => b.addEventListener('click', () => { if (global.EDDApi.clearReadCache) global.EDDApi.clearReadCache('/leader/hierarchy'); load(true); }));
    root.querySelectorAll('[data-edh="preview"]').forEach(b=>b.addEventListener('click',()=>{
      if(!canTestJacqueline())return;
      state.preview=!state.preview; state.loadSeq++; inflight=null; state.data=null;state.loadedAt=0;state.status='idle';state.selectedLeader=null;
      state.record={id:null,status:'idle',data:null,error:null};load(true);
    }));
    root.querySelectorAll('[data-edh="leader"]').forEach((b) => b.addEventListener('click', () => { state.selectedLeader = b.dataset.id; state.search = ''; state.record = { id: null, status: 'idle', data: null, error: null }; draw(); }));
    root.querySelectorAll('[data-edh="record"]').forEach((b) => b.addEventListener('click', () => openRecord(b.dataset.id)));
    const s = root.querySelector('[data-edh="search"]');
    if (s) s.addEventListener('input', (e) => { state.search = e.target.value; const pos = e.target.selectionStart; draw(); const n = document.querySelector('#' + ROOT_ID + ' [data-edh="search"]'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (err) { /* */ } } });
  }
  function bindRecord(box) {
    box.querySelectorAll('[data-edr="close"]').forEach((b) => b.addEventListener('click', () => { state.record = { id: null, status: 'idle', data: null, error: null }; drawRecord(); }));
  }

  // ---------------------------------------------------------------- montaje
  function currentOwner() {
    try { const u = global.EDDAuth.getAppUser && global.EDDAuth.getAppUser(); return u ? String(u.empleado || '') : ''; } catch (e) { return ''; }
  }
  function reset() {
    state.status = 'idle'; state.data = null; state.error = null; state.selectedLeader = null; state.search = '';
    state.record = { id: null, status: 'idle', data: null, error: null }; state.loadedAt = 0; state.preview=false;state.loadSeq++;inflight=null;
  }

  function mount() {
    const old = document.getElementById(ROOT_ID);
    if (!visible()) { if (old) old.remove(); return; }
    const owner = currentOwner();
    if (state.owner !== owner) { reset(); state.owner = owner; if (global.EDDApi && global.EDDApi.clearReadCache) global.EDDApi.clearReadCache('/leader/hierarchy'); }
    const host = document.querySelector('#app-root .backend-live-section');
    if (old && old.parentNode === host) return;
    if (old) old.remove();
    const section = document.createElement('section');
    section.id = ROOT_ID;
    section.setAttribute('aria-live', 'polite');
    host.appendChild(section);
    if (state.status === 'ready' || state.status === 'empty' || state.status === 'error' || state.status === 'hidden') draw();
    load(false);
  }

  // Al cerrar sesión se descarta todo lo cargado (no persiste en storage).
  global.addEventListener('edd:session-expired', () => { reset(); state.owner = null; });
  new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(mount, 80); })
    .observe(document.getElementById('app-root') || document.body, { childList: true, subtree: true });
  global.addEventListener('hashchange', () => setTimeout(mount, 60));
  mount();

  global.EDDLeaderHierarchy = { reload: () => load(true) };
})(window);