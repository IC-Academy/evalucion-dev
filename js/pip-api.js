/* PIP STG — adaptador de API. Reutiliza EDDApi.apiRequest (token de sesión; sin credenciales de Airtable en el navegador). */
(function (g) {
  'use strict';
  const wcall = (w, path, o) => g.EDDApi.apiRequest('/' + w + '/pip/stg' + path, Object.assign({ suppressSessionExpired: true, timeoutMs: 45000 }, o || {}));
  const rid = () => 'rq-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  const call = (path, o) => g.EDDApi.apiRequest('/pip/stg' + path, Object.assign({ suppressSessionExpired: true, timeoutMs: 45000 }, o || {}));
  // n8n exige el webhookId como prefijo en rutas con parámetros (:id).
  const W = { detail: '338a37e9-1d74-42b7-9853-c5cd1ae41758', goals: '2b3e629a-e31c-4d96-9c54-b39421c8e87d', reviews: 'd33fc785-8c53-4578-9597-f8641b861f8d', close: '4901322b-080d-4fc9-a899-25997253ae60', evidence: '89269464-835c-415f-9b42-da99d1df2c1a', download: '1a4f8ce9-c1a6-45c5-bdfb-a4acf841a497' };
  const d = r => (r && r.data !== undefined ? r.data : r);
  g.PIPApi = {
    rid,
    me: () => call('/me').then(d),
    list: (f) => call('/cases?includeDemo=1' + Object.keys(f || {}).filter(k => f[k]).map(k => '&' + k + '=' + encodeURIComponent(f[k])).join('')).then(d),
    detail: id => g.EDDApi.apiRequest('/' + W.detail + '/pip/stg/cases/' + encodeURIComponent(id), { suppressSessionExpired: true, timeoutMs: 45000 }).then(d),
    activate: (c, requestId) => call('/cases/activate', { method: 'POST', body: { evaluationId: c.evaluationId, allowDemo: !!c.isDemo, requestId } }).then(d),
    goals: (id, goals, revision, requestId) => wcall(W.goals, '/cases/' + encodeURIComponent(id) + '/goals', { method: 'POST', body: { goals, revision, requestId } }).then(d),
    review: (id, body) => wcall(W.reviews, '/cases/' + encodeURIComponent(id) + '/reviews', { method: 'POST', body }).then(d),
    close: (id, body) => wcall(W.close, '/cases/' + encodeURIComponent(id) + '/close', { method: 'POST', body }).then(d),
    upload: (id, body) => wcall(W.evidence, '/cases/' + encodeURIComponent(id) + '/evidence', { method: 'POST', body }).then(d),
    download: id => wcall(W.download, '/evidence/' + encodeURIComponent(id) + '/download').then(d)
  };
})(window);
