/* EDD 360° V2 — módulo administrativo, fase 1: solo consulta. */
(function () {
  'use strict';
  const Api = window.EDD360Api;
  const $ = id => document.getElementById(id);
  const esc = v => String(v === null || v === undefined ? '' : v).replace(/[&<>'"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c]));
  const ND = '<span class="nd" title="No disponible">N/D</span>';
  const has = v => v !== null && v !== undefined && v !== '';
  const val = v => has(v) ? esc(v) : ND;
  const pct = v => has(v) ? Number(v).toLocaleString('es-MX', { maximumFractionDigits: 2 }) + '%' : ND;
  const TZ = 'America/Mexico_City';
  const day = v => { if (!has(v)) return ND; const s = String(v), d = s.length === 10 ? new Date(s + 'T12:00:00Z') : new Date(s); return isNaN(d) ? ND : d.toLocaleDateString('es-MX', { timeZone: TZ, day: '2-digit', month: 'short', year: 'numeric' }); };
  const stamp = v => { if (!has(v)) return ND; const d = new Date(v); return isNaN(d) ? ND : d.toLocaleString('es-MX', { timeZone: TZ, day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };
  const cellStamp = v => has(v) ? `<span class="when">${stamp(v).replace(/, (?=[^,]*$)/, '<small>')}</small></span>` : ND;
  const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  const CAMPAIGN_STATUS = { draft: 'Borrador', ready: 'Lista', active: 'Activa', closed: 'Cerrada', released: 'Resultados liberados', archived: 'Archivada' };
  const CLASSES = { operational: 'Operativa', historical: 'Histórica', synthetic: 'Prueba sintética' };
  const PERSON = { completed: 'Cumplió', in_progress: 'En proceso', not_started: 'Sin iniciar', not_assigned: 'Sin asignaciones', excluded: 'Excluido' };
  const ASSIGN = { completed: 'Completada', draft: 'Borrador', pending: 'Pendiente' };
  const REASON = { status_excluded: 'Excluido en la campaña', email_domain_not_allowed: 'Correo fuera de @intercon.com.mx', not_evaluable: 'No puede ser evaluado', missing_area: 'Sin área 360', missing_employee_number: 'Sin número de empleado' };
  const NAV = [['dashboard', 'Dashboard', 1], ['seguimiento', 'Seguimiento', 1], ['resultados', 'Resultados', 0], ['participantes', 'Participantes', 1], ['asignaciones', 'Asignaciones', 1], ['ciclos', 'Ciclos', 0], ['auditoria', 'Auditoría', 0], ['configuracion', 'Configuración', 0]];
  // Los administradores sí consultan estos resultados; el mínimo de 3 aplica a lo que ve el participante.
  const ALERT_TEXT = { below_confidentiality_threshold: 'Participantes con cobertura insuficiente (menos de 3 evaluaciones): su resultado es preliminar y no se muestra al participante.' };
  const badge = (k, map) => `<span class="badge b-${esc(k)}">${esc(map[k] || k)}</span>`;

  const S = { campaigns: [], id: null, cache: {}, seq: 0, updated: null, tables: {}, lastFocus: null };
  const current = () => S.campaigns.find(c => c.campaignId === S.id) || null;
  const remember = id => { try { sessionStorage.setItem('edd360_admin_campaign', id); } catch (e) { /* sin almacenamiento */ } };
  const remembered = () => { try { return sessionStorage.getItem('edd360_admin_campaign'); } catch (e) { return null; } };
  const route = () => { const h = location.hash.slice(1); return NAV.some(n => n[0] === h) ? h : 'dashboard'; };

  function gate(title, text, action, busy) {
    $('app').hidden = true; closeDrawer(); $('gate').hidden = false; $('gate').classList.toggle('busy', !!busy);
    $('gateTitle').textContent = title; $('gateText').textContent = text; $('gateAction').innerHTML = action || '';
    const b = $('gateRetry'); if (b) b.onclick = start;
  }
  function authFail(e) {
    if (e.status === 401) { S.cache = {}; gate('Inicia sesión para continuar', 'Tu sesión EDD no existe o ya venció.', '<a class="btn primary" href="index.html">Ir a iniciar sesión</a>'); return true; }
    if (e.status === 403) { S.cache = {}; gate('Acceso restringido', 'Este módulo es solo para administradores de la plataforma.', '<a class="btn primary" href="360-live.html">Ir a Evaluación 360°</a>'); return true; }
    return false;
  }

  async function start() {
    gate('Validando acceso…', 'Se está comprobando tu sesión y tu rol.', '', true);
    try {
      const { data } = await Api.campaigns();
      S.campaigns = data.campaigns || [];
      const keep = [S.id, remembered()].find(id => S.campaigns.some(c => c.campaignId === id));
      S.id = keep || data.defaultCampaignId || null;
      const u = (Api.session() || {}).user || {};
      $('who').textContent = u.nombreCompleto || u.nombre || u.name || '';
      $('gate').hidden = true; $('app').hidden = false;
      render();
    } catch (e) {
      if (!authFail(e)) gate('No fue posible abrir el módulo', e.message, '<button class="btn primary" id="gateRetry" type="button">Reintentar</button>');
    }
  }

  async function load(kind, force) {
    const key = S.id + '|' + kind;
    if (!force && S.cache[key]) return S.cache[key];
    const r = await Api[kind](S.id);
    return (S.cache[key] = r);
  }

  function drawNav() {
    const r = route();
    $('side').innerHTML = NAV.map(([k, l, on]) => on ? `<a href="#${k}" class="${k === r ? 'on' : ''}" ${k === r ? 'aria-current="page"' : ''}>${l}</a>` : `<a href="#${k}" class="soon ${k === r ? 'on' : ''}">${l}<small>Próximamente</small></a>`).join('');
  }
  function drawContext() {
    const c = current();
    const groups = [['operational', 'Campañas operativas'], ['historical', 'Campañas históricas'], ['synthetic', 'Pruebas sintéticas']];
    const opts = groups.map(([g, l]) => { const list = S.campaigns.filter(x => x.classification === g); return `<optgroup label="${l}${list.length ? '' : ' (ninguna)'}">${list.map(x => `<option value="${esc(x.campaignId)}" ${x.campaignId === S.id ? 'selected' : ''}>${esc(x.name || x.campaignId)} · ${esc(CAMPAIGN_STATUS[x.status] || x.status)}</option>`).join('')}</optgroup>`; }).join('');
    const days = c && c.status === 'active' && has(c.daysRemaining) ? (c.daysRemaining >= 0 ? `${c.daysRemaining} días restantes` : `Venció hace ${-c.daysRemaining} días`) : '';
    $('context').innerHTML = `<div class="ctx-main"><h1>${c ? esc(c.name || c.campaignId) : 'Elige una campaña'}</h1>${c ? `<div class="ctx-tags">${badge(c.status, CAMPAIGN_STATUS)}<span class="badge c-${c.classification}">${CLASSES[c.classification]}</span>${c.classification === 'historical' ? '<span class="ro">Solo consulta</span>' : ''}</div><dl class="ctx-dates"><div><dt>Inicio</dt><dd>${day(c.startDate)}</dd></div><div><dt>Cierre programado</dt><dd>${day(c.endDate)}</dd></div>${days ? `<div><dt>Plazo</dt><dd>${days}</dd></div>` : ''}<div><dt>Identificador</dt><dd>${esc(c.campaignId)}</dd></div></dl>` : ''}</div>
      <div class="ctx-actions"><label for="campaignSel">Campaña</label><select id="campaignSel">${c ? '' : '<option value="" selected disabled>Selecciona…</option>'}${opts}</select><button class="btn" type="button" id="refresh" ${c ? '' : 'disabled'}>Actualizar</button><small id="updated">${S.updated ? 'Última actualización: ' + stamp(S.updated) : ''}</small></div>`;
    $('campaignSel').onchange = e => { S.id = e.target.value; S.updated = null; S.tables = {}; remember(S.id); closeDrawer(); render(); };
    $('refresh').onclick = async () => { S.cache = {}; try { S.campaigns = (await Api.campaigns()).data.campaigns || S.campaigns; } catch (e) { if (authFail(e)) return; } render(true); };
  }

  async function render(force) {
    drawNav(); drawContext();
    const r = route(), seq = ++S.seq, v = $('view'), nav = NAV.find(n => n[0] === r);
    document.title = nav[1] + ' · EDD 360° Administración';
    if (!nav[2]) { v.innerHTML = `<section class="card empty"><h2>${nav[1]}</h2><p>Esta sección estará disponible en una fase posterior.</p></section>`; return; }
    if (!S.id) { v.innerHTML = '<section class="card empty"><h2>No hay una campaña operativa</h2><p>Selecciona una campaña en la parte superior para consultarla.</p></section>'; return; }
    v.innerHTML = '<div class="loading"><div class="spinner" aria-hidden="true"></div><p>Cargando información de la campaña…</p></div>';
    try {
      const kind = r === 'dashboard' ? 'dashboard' : r === 'asignaciones' ? 'assignments' : 'participants';
      const res = await load(kind, force);
      if (seq !== S.seq) return;
      S.updated = res.meta.generatedAt || new Date().toISOString();
      $('updated').innerHTML = 'Última actualización: ' + stamp(S.updated);
      ({ dashboard: viewDashboard, seguimiento: viewTracking, participantes: viewParticipants, asignaciones: viewAssignments })[r](v, res.data);
    } catch (e) {
      if (seq !== S.seq || authFail(e)) return;
      v.innerHTML = `<section class="card empty"><h2>No fue posible cargar la información</h2><p>${esc(e.message)}</p><button class="btn primary" type="button" id="retry">Reintentar</button></section>`;
      $('retry').onclick = () => render(true);
    }
  }

  /* ---------- Dashboard ---------- */
  function hbar(label, value, note, cls) {
    return `<div class="hbar"><div class="hbar-h"><span>${esc(label)}</span><b>${pct(value)}</b></div><div class="track"><i class="${cls || ''}" style="width:${Math.max(0, Math.min(100, Number(value) || 0))}%"></i></div><small>${note}</small></div>`;
  }
  function daily(list) {
    if (!list.length) return '<p class="none">Todavía no hay evaluaciones completadas.</p>';
    const W = 560, H = 190, L = 8, B = 26, T = 20, max = Math.max(...list.map(d => d.completed)), step = (W - L * 2) / list.length, bw = Math.min(46, step * .62), every = Math.ceil(list.length / 10);
    const lab = d => new Date(d + 'T12:00:00Z').toLocaleDateString('es-MX', { timeZone: TZ, day: '2-digit', month: 'short' });
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Evaluaciones completadas por día"><line x1="${L}" x2="${W - L}" y1="${H - B}" y2="${H - B}" class="axis"/>${list.map((d, i) => { const x = L + step * i + step / 2, h = (H - B - T) * d.completed / max; return `<g><title>${lab(d.date)}: ${d.completed} completadas, ${d.cumulative} acumuladas</title><rect x="${x - bw / 2}" y="${H - B - h}" width="${bw}" height="${h}" rx="3" class="col"/><text x="${x}" y="${H - B - h - 6}" class="cv">${d.completed}</text>${i % every ? '' : `<text x="${x}" y="${H - 8}" class="cx">${lab(d.date)}</text>`}</g>`; }).join('')}</svg>`;
  }
  function viewDashboard(v, d) {
    const k = d.kpis, p = d.participantStatus, a = k.assigned;
    const kpi = (l, n, s) => `<article class="card kpi"><span>${l}</span><b>${n}</b>${s ? `<small>${s}</small>` : ''}</article>`;
    const parts = [['completed', p.completed], ['in_progress', p.inProgress], ['not_started', p.notStarted], ['not_assigned', p.notAssigned], ['excluded', p.excluded]];
    const total = parts.reduce((s, x) => s + x[1], 0);
    const covTotal = d.coverage.reduce((s, c) => s + c.participants, 0);
    v.innerHTML = `<div class="kpis">${kpi('Participantes', val(k.participants))}${kpi('Asignadas', val(k.assigned))}${kpi('Completadas', val(k.completed))}${kpi('Pendientes', val(k.pending), has(k.draft) ? `${k.draft} en borrador` : '')}${kpi('Avance', pct(k.progressPct))}</div>
    ${d.alerts.length ? `<section class="card alerts" aria-label="Alertas"><h2>Alertas</h2><ul>${d.alerts.map(x => `<li class="${x.severity === 'critical' ? 'crit' : 'warn'}"><b>${has(x.count) ? x.count : '!'}</b><span>${esc(ALERT_TEXT[x.code] || x.message)}</span></li>`).join('')}</ul></section>` : ''}
    <section class="card"><h2>Avance de la campaña</h2><div class="track big"><i style="width:${Number(k.progressPct) || 0}%"></i></div><p class="note">${has(a) ? `${k.completed} de ${a} evaluaciones completadas` : 'La campaña no tiene asignaciones generadas.'}</p></section>
    <div class="grid2">
      <div class="colstack"><section class="card"><h2>Cumplimiento de los participantes</h2>${total ? `<div class="stack" role="img" aria-label="${parts.map(x => PERSON[x[0]] + ': ' + x[1]).join(', ')}">${parts.filter(x => x[1]).map(x => `<i class="s-${x[0]}" style="flex:${x[1]}"></i>`).join('')}</div>` : ''}<ul class="legend">${parts.map(x => `<li><i class="s-${x[0]}"></i><span>${PERSON[x[0]]}</span><b>${x[1]}</b></li>`).join('')}</ul></section>
      <section class="card"><h2>Evolución diaria</h2><p class="note">Evaluaciones completadas por día.</p>${daily(d.daily)}<p class="foot">${esc(d.dailyNote)}${d.integrity.completedWithoutDate ? ` ${d.integrity.completedWithoutDate} completadas no tienen fecha.` : ''}</p></section></div>
      <section class="card"><h2>Cobertura recibida</h2><p class="note">Evaluaciones completadas que ha recibido cada participante.</p>${covTotal ? d.coverage.map(c => hbar(`${c.received} de ${c.expected}`, Math.round(c.participants * 10000 / covTotal) / 100, `${c.participants} participantes${c.received < d.coverageThreshold ? ' · por debajo del mínimo de ' + d.coverageThreshold : ''}`, c.received < d.coverageThreshold ? 'low' : '')).join('') : '<p class="none">Sin información de cobertura.</p>'}</section>
    </div>
    <section class="card"><h2>Avance por área</h2><p class="note">Evaluaciones que deben realizar los participantes de cada área.</p>${d.areas.length ? '<div class="bars">' + d.areas.slice().sort((x, y) => (y.progressPct || 0) - (x.progressPct || 0)).map(g => hbar(g.area || g.areaId, g.progressPct, `${g.completed} de ${g.assigned} · cobertura recibida ${has(g.coveragePct) ? g.coveragePct + '%' : 'N/D'}`)).join('') + '</div>' : '<p class="none">Sin áreas.</p>'}</section>
    <section class="card"><h2>Participantes con pendientes</h2>${d.pendingParticipants.length ? `<div class="scroll"><table><thead><tr><th>Participante</th><th>Área</th><th class="n">Completadas</th><th class="n">Pendientes</th><th>Estado</th><th>Última actividad</th></tr></thead><tbody>${d.pendingParticipants.map(x => `<tr><td><button class="link" type="button" data-emp="${esc(x.employeeNumber)}">${val(x.name)}</button></td><td>${val(x.area)}</td><td class="n">${x.completed} de ${x.assigned}</td><td class="n">${x.pending}</td><td>${badge(x.status, PERSON)}</td><td>${stamp(x.lastActivityAt)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="none">No hay evaluaciones pendientes.</p>'}</section>`;
    bindPeople(v);
  }
  const bindPeople = root => root.querySelectorAll('[data-emp]').forEach(b => { b.onclick = () => openRecord(b.dataset.emp, b); });

  /* ---------- Tabla con filtros, orden y paginación ---------- */
  function table(v, cfg) {
    const st = S.tables[cfg.key] = S.tables[cfg.key] || { f: {}, sort: cfg.sort, dir: 1, page: 1, size: 25 };
    v.innerHTML = `<section class="card"><div class="t-head"><h2>${cfg.title}</h2><span id="tCount"></span></div>${cfg.note ? `<p class="note">${cfg.note}</p>` : ''}<form class="filters" id="filters">${cfg.filters.map(f => `<label>${f.label}${f.options ? `<select name="${f.k}"><option value="">Todos</option>${f.options.map(o => `<option value="${esc(o[0])}">${esc(o[1])}</option>`).join('')}</select>` : `<input name="${f.k}" type="search" autocomplete="off">`}</label>`).join('')}<button class="btn" type="reset">Limpiar</button></form><div class="scroll"><table><thead><tr>${cfg.cols.map(c => `<th class="${c.n ? 'n' : ''}" data-col="${c.k}"><button type="button" class="sort">${c.label}<i></i></button></th>`).join('')}</tr></thead><tbody id="tBody"></tbody></table></div><div class="pager"><label>Filas <select id="tSize">${[10, 25, 50, 100].map(n => `<option ${n === st.size ? 'selected' : ''}>${n}</option>`).join('')}</select></label><span id="tPage"></span><button class="btn" type="button" id="tPrev">Anterior</button><button class="btn" type="button" id="tNext">Siguiente</button></div></section>`;
    const form = $('filters');
    cfg.filters.forEach(f => { form.elements[f.k].value = st.f[f.k] || ''; });
    const draw = () => {
      const col = cfg.cols.find(c => c.k === st.sort) || cfg.cols[0], get = col.get || (r => r[col.k]);
      const rows = cfg.rows.filter(r => cfg.filters.every(f => !st.f[f.k] || f.test(r, st.f[f.k]))).sort((a, b) => {
        const x = get(a), y = get(b);
        if (!has(x) || !has(y)) return has(x) ? -1 : has(y) ? 1 : 0;
        return st.dir * (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'es', { numeric: true }));
      });
      const pages = Math.max(1, Math.ceil(rows.length / st.size)); st.page = Math.min(st.page, pages);
      const page = rows.slice((st.page - 1) * st.size, st.page * st.size);
      $('tBody').innerHTML = page.length ? page.map(r => `<tr>${cfg.cols.map(c => `<td class="${c.n ? 'n' : ''}">${c.html ? c.html(r) : val(r[c.k])}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${cfg.cols.length}" class="none">${cfg.rows.length ? 'Ningún registro coincide con los filtros.' : 'La campaña no tiene registros.'}</td></tr>`;
      $('tCount').textContent = rows.length === cfg.rows.length ? `${rows.length} registros` : `${rows.length} de ${cfg.rows.length} registros`;
      $('tPage').textContent = `Página ${st.page} de ${pages}`; $('tPrev').disabled = st.page <= 1; $('tNext').disabled = st.page >= pages;
      v.querySelectorAll('th[data-col]').forEach(th => { const on = th.dataset.col === st.sort; th.setAttribute('aria-sort', on ? (st.dir > 0 ? 'ascending' : 'descending') : 'none'); });
      bindPeople($('tBody'));
    };
    form.onsubmit = e => e.preventDefault();
    form.oninput = () => { cfg.filters.forEach(f => { st.f[f.k] = form.elements[f.k].value.trim(); }); st.page = 1; draw(); };
    form.onreset = () => setTimeout(() => { form.querySelectorAll('input,select').forEach(x => { x.value = ''; }); st.f = {}; st.page = 1; draw(); });
    v.querySelectorAll('th[data-col]').forEach(th => { th.querySelector('button').onclick = () => { const k = th.dataset.col; if (st.sort === k) st.dir = -st.dir; else { st.sort = k; st.dir = 1; } draw(); }; });
    $('tSize').onchange = e => { st.size = Number(e.target.value); st.page = 1; draw(); };
    $('tPrev').onclick = () => { st.page--; draw(); }; $('tNext').onclick = () => { st.page++; draw(); };
    draw();
  }
  const text = (k, label, f) => ({ k, label, test: (r, q) => fold(r[f || k]).includes(fold(q)) });
  const choice = (k, label, options, test) => ({ k, label, options, test: test || ((r, q) => String(r[k]) === q) });
  const uniq = (rows, k) => [...new Set(rows.map(r => r[k]).filter(has))].sort((a, b) => String(a).localeCompare(String(b), 'es')).map(x => [x, x]);
  const person = (r, n, l) => has(r[n]) ? `<button class="link" type="button" data-emp="${esc(r[n])}">${val(r[l])}</button>` : val(r[l]);

  function viewTracking(v, d) {
    const R = d.participants;
    table(v, { key: 'tracking', title: 'Seguimiento', sort: 'name', rows: R, note: 'Cumplimiento es lo que la persona debe realizar. Cobertura es lo que la persona ha recibido.',
      filters: [text('name', 'Nombre'), text('employeeNumber', 'Número de empleado'), choice('area', 'Área', uniq(R, 'area')), choice('status', 'Estado', uniq(R, 'status').map(x => [x[0], PERSON[x[0]] || x[0]])),
        choice('comp', 'Cumplimiento', [['100', '100%'], ['mid', 'Entre 1% y 99%'], ['0', '0%'], ['nd', 'N/D']], (r, q) => q === 'nd' ? !has(r.compliancePct) : has(r.compliancePct) && (q === 'mid' ? r.compliancePct > 0 && r.compliancePct < 100 : r.compliancePct === Number(q))),
        choice('cov', 'Cobertura', [['full', 'Completa'], ['ok', 'Parcial, 3 o más'], ['low', 'Menos de 3'], ['nd', 'N/D']], (r, q) => q === 'nd' ? !has(r.receivedCompleted) : has(r.receivedCompleted) && (q === 'full' ? r.receivedCompleted === r.receivedExpected : q === 'ok' ? r.receivedCompleted >= 3 && r.receivedCompleted < r.receivedExpected : r.receivedCompleted < 3))],
      cols: [{ k: 'employeeNumber', label: 'Núm.' }, { k: 'name', label: 'Nombre', html: r => person(r, 'employeeNumber', 'name') }, { k: 'position', label: 'Puesto' }, { k: 'area', label: 'Área' }, { k: 'status', label: 'Estado', get: r => PERSON[r.status], html: r => badge(r.status, PERSON) }, { k: 'assigned', label: 'Asignadas', n: 1 }, { k: 'completed', label: 'Completadas', n: 1 }, { k: 'pending', label: 'Pendientes', n: 1 }, { k: 'compliancePct', label: 'Cumplimiento', n: 1, html: r => pct(r.compliancePct) }, { k: 'receivedExpected', label: 'Recibidas esperadas', n: 1 }, { k: 'receivedCompleted', label: 'Recibidas', n: 1 }, { k: 'coveragePct', label: 'Cobertura', n: 1, html: r => pct(r.coveragePct) }, { k: 'lastActivityAt', label: 'Última actividad', html: r => cellStamp(r.lastActivityAt) }] });
  }
  function viewParticipants(v, d) {
    const R = d.participants.map(p => Object.assign({ group: 'Participa' }, p)).concat(d.excludedParticipants.map(p => Object.assign({ group: 'Excluido' }, p)));
    table(v, { key: 'people', title: 'Participantes', sort: 'name', rows: R,
      filters: [text('name', 'Nombre'), text('employeeNumber', 'Número de empleado'), choice('area', 'Área', uniq(R, 'area')), choice('group', 'Participación', [['Participa', 'Participa'], ['Excluido', 'Excluido']])],
      cols: [{ k: 'employeeNumber', label: 'Núm.' }, { k: 'name', label: 'Nombre', html: r => r.group === 'Participa' ? person(r, 'employeeNumber', 'name') : val(r.name) }, { k: 'position', label: 'Puesto' }, { k: 'area', label: 'Área' }, { k: 'level', label: 'Nivel' }, { k: 'group', label: 'Participación', html: r => r.group === 'Excluido' ? `${badge('excluded', PERSON)} <small>${esc(REASON[r.reason] || r.reason)}</small>` : 'Participa' }] });
  }
  function viewAssignments(v, d) {
    const R = d.assignments;
    table(v, { key: 'assign', title: 'Asignaciones', sort: 'evaluatorName', rows: R, note: 'Información operativa reservada. No incluye calificaciones ni comentarios.',
      filters: [text('evaluatorName', 'Evaluador'), text('evaluatedName', 'Evaluado'), choice('evaluatedArea', 'Área evaluada', uniq(R, 'evaluatedArea')), choice('status', 'Estado', Object.entries(ASSIGN))],
      cols: [{ k: 'evaluatorNumber', label: 'Núm.' }, { k: 'evaluatorName', label: 'Evaluador', html: r => person(r, 'evaluatorNumber', 'evaluatorName') }, { k: 'evaluatedName', label: 'Evaluado', html: r => person(r, 'evaluatedNumber', 'evaluatedName') }, { k: 'evaluatedArea', label: 'Área evaluada' }, { k: 'status', label: 'Estado', get: r => ASSIGN[r.status], html: r => badge(r.status, ASSIGN) }, { k: 'startedAt', label: 'Iniciada', html: r => cellStamp(r.startedAt) }, { k: 'completedAt', label: 'Finalizada', html: r => cellStamp(r.completedAt) }] });
  }

  /* ---------- Expediente ---------- */
  function closeDrawer() { const d = $('drawer'); if (d.hidden) return; d.hidden = true; $('scrim').hidden = true; d.innerHTML = ''; S.record = null; if (S.lastFocus && S.lastFocus.isConnected) S.lastFocus.focus(); }
  async function openRecord(emp, from) {
    const d = $('drawer'), id = S.id, tag = S.record = {}; S.lastFocus = from || null;
    const shell = (title, body) => { d.innerHTML = `<div class="d-head"><h2 id="drawerTitle">${title}</h2><button class="btn" type="button" id="dClose">Cerrar</button></div>${body}`; $('dClose').onclick = closeDrawer; };
    d.hidden = false; $('scrim').hidden = false;
    shell('Expediente', '<div class="loading"><div class="spinner" aria-hidden="true"></div><p>Cargando expediente…</p></div>'); $('dClose').focus();
    try {
      const { data } = await Api.assignments(id, emp);
      if (S.record !== tag || id !== S.id) return;
      const p = data.participant, f = (l, x) => `<div><dt>${l}</dt><dd>${x}</dd></div>`;
      shell(val(p.name), `<p class="note">${val(p.position)} · ${val(p.area)}</p>${badge(p.status, PERSON)}<dl class="facts">${f('Número de empleado', val(p.employeeNumber))}${f('Nivel', val(p.level))}${f('Última actividad', stamp(p.lastActivityAt))}</dl>
        <h3>Debe realizar</h3><dl class="facts">${f('Asignadas', val(p.assigned))}${f('Completadas', val(p.completed))}${f('Pendientes', val(p.pending))}${f('Cumplimiento', pct(p.compliancePct))}</dl>
        <h3>Ha recibido</h3><dl class="facts">${f('Esperadas', val(p.receivedExpected))}${f('Completadas', val(p.receivedCompleted))}${f('Cobertura', pct(p.coveragePct))}</dl>
        <h3>Evaluaciones que realiza</h3>${data.assignments.length ? `<ul class="alist">${data.assignments.map(a => `<li><div><b>${val(a.evaluatedName)}</b><small>${val(a.evaluatedArea)}</small></div><div>${badge(a.status, ASSIGN)}<small>${a.status === 'completed' ? 'Finalizada ' + stamp(a.completedAt) : has(a.startedAt) ? 'Iniciada ' + stamp(a.startedAt) : 'Sin actividad'}</small></div></li>`).join('')}</ul>` : '<p class="none">No tiene asignaciones.</p>'}
        <p class="foot">Por confidencialidad, aquí no se muestra quién evaluó a esta persona ni sus calificaciones.</p>`);
      $('dClose').focus();
    } catch (e) {
      if (S.record !== tag || authFail(e)) return;
      shell('Expediente', `<p class="none">${esc(e.message)}</p>`);
    }
  }

  $('scrim').onclick = () => { closeDrawer(); toggleMenu(false); };
  function toggleMenu(on) { document.body.classList.toggle('menu-open', on); $('menuBtn').setAttribute('aria-expanded', String(on)); }
  $('menuBtn').onclick = () => toggleMenu(!document.body.classList.contains('menu-open'));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeDrawer(); toggleMenu(false); }
    if (e.key === 'Tab' && !$('drawer').hidden) { const f = [...$('drawer').querySelectorAll('button,a,select,input')]; if (f.length) { const i = f.indexOf(document.activeElement); if (i < 0 || (e.shiftKey ? i === 0 : i === f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } } }
  });
  window.addEventListener('hashchange', () => { toggleMenu(false); closeDrawer(); if (!$('app').hidden) { render(); $('main').focus(); } });
  start();
})();
