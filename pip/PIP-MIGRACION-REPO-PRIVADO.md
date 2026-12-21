# PIP · Migración del backend a un repositorio privado (preparación)

Estado: **no ejecutada**. Requiere que un administrador cree el repo privado (la sesión de Claude no puede crear repos en la organización).

## Qué queda en el repo público (`IC-Academy/evalucion-dev`)
Solo frontend: `pip.html`, `js/pip-api.js`, `js/pip-app.js`, `js/pip-entry.js` y la referencia en `index.html`. (`js/pip-api.js` contiene los webhookIds de las rutas con `:id`; no son secretos de autorización —todo endpoint exige sesión— pero identifican endpoints.)

## Qué se mueve al repo privado (sugerido `IC-Academy/pip-backend-stg`)
`pip/backend/**`, `pip/PIP-*.md`, `pip/pip-core.js`, `pip/pip-test.cjs`, `pip/pip-ui-test.cjs`, `pip/pip-demo.html` (contienen IDs de bases/tablas Airtable, id de credencial n8n y fixtures).

## Pasos (sin reescribir historial)
1. Crear el repo privado vacío.
2. Desde un clon: `git subtree split -P pip -b pip-split` → `git push git@github.com:IC-Academy/pip-backend-stg.git pip-split:main` (conserva historial de `pip/` en el repo privado).
3. Respaldo conservado: `pip-backend-stg.tgz` (entregado en el chat).
4. En el repo público: commit/PR que elimina `pip/` (excepto lo que el frontend necesite) — **no** reescribe historial.
5. Verificar `pip.html` en STG tras el merge.

## Historial público (hallazgos de la auditoría)
123 commits revisados: 0 tokens/PAT/Bearer/claves/.env. Quedan visibles en el historial: IDs de bases (incluida la base EDD prod `appig2ktTos57y3Fz`, ya presente en docs previas), IDs de tablas, id de credencial n8n, host `jmejiaromero.app.n8n.cloud`, webhookIds. Reescribir historial (`git filter-repo`) es **destructivo** y requiere autorización explícita; alternativa de bajo riesgo: rotar/ignorar (los IDs no son credenciales) y mantener el backend fuera del repo público de aquí en adelante.
