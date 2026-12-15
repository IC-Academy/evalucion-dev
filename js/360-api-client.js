/* EDD 360° V2 — cliente de la API administrativa. Solo lectura (GET). */
(function (global) {
  'use strict';
  const BASE = 'https://jmejiaromero.app.n8n.cloud/webhook/360/admin/v2';
  const TIMEOUT_MS = 45000;

  class ApiError extends Error {
    constructor(status, code, message) { super(message); this.status = status; this.code = code; }
  }
  function session() {
    try { const s = JSON.parse(sessionStorage.getItem('edd_session') || 'null'); return s && s.token ? s : null; } catch (e) { return null; }
  }
  async function get(resource, params) {
    const s = session();
    if (!s) throw new ApiError(401, 'no_session', 'No hay una sesión EDD activa.');
    const q = new URLSearchParams();
    Object.entries(params || {}).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') q.set(k, v); });
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
    let r, body = null;
    try {
      r = await fetch(BASE + '/' + resource + (q.toString() ? '?' + q : ''), { headers: { Authorization: 'Bearer ' + s.token }, signal: ctl.signal, cache: 'no-store' });
      try { body = await r.json(); } catch (e) { body = null; }
    } catch (e) {
      throw new ApiError(0, e.name === 'AbortError' ? 'timeout' : 'network', e.name === 'AbortError' ? 'El servidor tardó demasiado en responder.' : 'No fue posible conectar con el servidor.');
    } finally { clearTimeout(timer); }
    if (!r.ok || !body || body.success !== true) throw new ApiError(r.status, (body && body.code) || 'http_' + r.status, (body && body.message) || 'El servidor respondió con un error (' + r.status + ').');
    return { data: body.data, meta: body.meta || {} };
  }
  global.EDD360Api = {
    ApiError, session,
    campaigns: () => get('campaigns'),
    dashboard: campaignId => get('dashboard', { campaignId }),
    participants: campaignId => get('participants', { campaignId }),
    assignments: (campaignId, employeeNumber) => get('assignments', { campaignId, employeeNumber })
  };
})(window);
