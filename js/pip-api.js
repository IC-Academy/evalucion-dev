/* PIP STG — adaptador de API. Reutiliza EDDApi.apiRequest (token de sesión; sin credenciales de Airtable en el navegador). */
(function (g) {
  'use strict';
  const rid = () => 'rq-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  const call = (path, o) => g.EDDApi.apiRequest('/pip/stg' + path, Object.assign({ suppressSessionExpired: true, timeoutMs: 45000 }, o || {}));
  const d = r => (r && r.data !== undefined ? r.data : r);
  g.PIPApi = {
    rid,
    me: () => call('/me').then(d),
    list: () => call('/cases?includeDemo=1').then(d),
    detail: id => call('/cases/' + encodeURIComponent(id)).then(d),
    activate: (c, requestId) => call('/cases/activate', { method: 'POST', body: { evaluationId: c.evaluationId, allowDemo: !!c.isDemo, requestId } }).then(d),
    goals: (id, goals, revision, requestId) => call('/cases/' + encodeURIComponent(id) + '/goals', { method: 'POST', body: { goals, revision, requestId } }).then(d),
    review: (id, body) => call('/cases/' + encodeURIComponent(id) + '/reviews', { method: 'POST', body }).then(d),
    close: (id, body) => call('/cases/' + encodeURIComponent(id) + '/close', { method: 'POST', body }).then(d),
    upload: (id, body) => call('/cases/' + encodeURIComponent(id) + '/evidence', { method: 'POST', body }).then(d),
    download: id => call('/evidence/' + encodeURIComponent(id) + '/download').then(d)
  };
})(window);
