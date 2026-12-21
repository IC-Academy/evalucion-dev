/* PIP STG — acceso al módulo solo si el backend confirma canAccess (se oculta ante 401/403). */
(function () {
  'use strict';
  const ID = 'pip-entry';
  let checked = null, ok = false, busy = false;
  const tok = () => { try { const s = JSON.parse(sessionStorage.getItem('edd_session') || 'null'); return s && s.token || null; } catch (e) { return null; } };
  const rm = () => { const x = document.getElementById(ID); if (x) x.remove(); };
  function mount() {
    if (!ok || document.getElementById(ID)) return;
    const b = document.createElement('button'); b.id = ID; b.type = 'button'; b.setAttribute('aria-label', 'Abrir Plan de Mejora del Desempeño');
    b.innerHTML = '<span style="font-size:16px">▲</span><span>Plan de Mejora del Desempeño</span>';
    Object.assign(b.style, { position: 'fixed', right: '18px', bottom: '70px', zIndex: '9998', display: 'flex', alignItems: 'center', gap: '9px', padding: '11px 15px', border: '1px solid rgba(255,255,255,.18)', borderRadius: '12px', background: '#002a5c', color: '#fff', font: '700 12px Inter, Segoe UI, Arial, sans-serif', boxShadow: '0 10px 28px rgba(13,31,55,.22)', cursor: 'pointer' });
    b.onclick = () => { location.href = 'pip.html'; }; document.body.appendChild(b);
  }
  async function check() {
    const t = tok(); if (!t) { checked = null; ok = false; rm(); return; }
    if (busy) return; if (checked === t) { mount(); return; }
    busy = true;
    try { const d = await window.PIPApi.me(); ok = !!(d && d.canAccess); checked = t; ok ? mount() : rm(); }
    catch (e) { ok = false; rm(); } finally { busy = false; }
  }
  setInterval(check, 3000); check();
})();
