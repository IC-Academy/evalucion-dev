# PIP · Checklist final de pruebas y liberación productiva

## A. Pruebas completadas en STG (con evidencia)
- [x] Autenticación: sin token 401; empleado 403; líder ajeno 403
- [x] Elegibilidad exclusiva Q1 (Black Spot) con resultado liberado/cerrado; Q2 y no liberado rechazados (422)
- [x] Contador: inicia solo al confirmar objetivos; due15=+15, due30=+30 (America/Mexico_City); reintentos no reinician
- [x] Evidencias: tipos permitidos, deduplicación sha256, descarga autorizada, límite 4.5 MB (4,500,000 → 201; 4,500,001 → 413)
- [x] Seguimientos día 15/30 (con retraso permitido, fecha real conservada), validación y cierre DO
- [x] Idempotencia por requestId; conflicto de revisión
- [x] Concurrencia 3/10/20 (try-lock) — ver `PIP-CONCURRENCIA.md`
- [x] Flujo integral desde la UI (DO → líder 10005 → DO) con capturas
- [x] Notificaciones día 15/30 sin duplicados; en STG solo a jmejia@intercon.com.mx
- [x] Regresión EDD: solo workflows PIP modificados; sin escrituras a la base EDD
- [ ] Verificar recepción de los 5 correos "[PIP STG - PRUEBA]" (pendiente de confirmación de Jorge)
- [ ] Probar filtros del dashboard en la UI tras desplegar PR de dashboard

## B. Compuertas antes de producción (bloqueantes)
- [ ] **Serialización garantizada** por expediente (ver `PIP-CONCURRENCIA.md`, opción 1 o 3 aprobada) y pruebas 3/10/20/50 repetidas en el mecanismo final
- [ ] Decisión sobre expedientes reales 217209 y 272895 (habilitados el 2026-12-21 desde STG por sesión 255989): confirmar si fue intencional; no se eliminan ni modifican hasta entonces
- [ ] Backend en repositorio privado (`PIP-MIGRACION-REPO-PRIVADO.md`); decisión sobre historial público
- [ ] Revisión de seguridad independiente (CORS ≠ autorización; validación servidor de sesión/rol/ambiente/propiedad)
- [ ] Autorización explícita de producción y de IC ADMIN (réplica posterior)

## C. Pasos de liberación (cuando exista autorización)
1. Crear base Airtable **PIP PROD** (copiar esquema de PIP DEV sin datos; tablas PIP_Cases/Goals/Reviews/Evidence/NotificationOutbox/Audit/Locks; **sin** PIP_TestFixtures/PIP_TestActors).
2. Clonar workflows `/pip/prod`: constante `ENV='PROD'` (desactiva allowDemo, actores de prueba y reloj de pruebas), base/tablas PROD, CORS solo al dominio de producción, credenciales de producción.
3. Scheduler PROD: destinatarios reales (líder directo + DO), 07:00 America/Mexico_City, sin redirección; probar primero en modo `dry-run`.
4. Frontend: apuntar `pip-api.js` a rutas prod; publicar en el repo/Pages de producción.
5. Humo en producción con un expediente controlado y rollback (despublicar workflows, ocultar botón vía `pip-entry.js`).
6. Monitoreo 48 h: ejecuciones fallidas, 409 busy, errores 502, locks residuales.

## D. Rollback
Despublicar los workflows `PIP — *`; ocultar el botón (`js/pip-entry.js`); los datos PIP son independientes (no afectan EDD). Versiones previas del motor disponibles en el historial de n8n.

## E. Limpieza controlada de sintéticos (preparada, NO ejecutada)
Alcance (solo STG, base `PIP DEV`): filas con `isDemo=true` en PIP_Cases (A, B, E, F, G, H, I, J) y sus filas hijas por `caseId` en PIP_Goals, PIP_Reviews, PIP_Evidence, PIP_Audit y PIP_NotificationOutbox; PIP_Locks vacía; fixtures `PIP_TestFixtures` (EV-SYN-*) y `PIP_TestActors` solo al retirar las pruebas.
Procedimiento: (1) exportar respaldo de cada tabla; (2) listar con filtro `isDemo=true` y revisar que ningún `employeeId` real esté incluido (reales: 217209, 272895 — NO tocar); (3) borrar por lotes ≤50 en orden hijos → casos; (4) verificar conteos y dashboard real sin cambios; (5) registrar en auditoría.
Condición: autorización explícita de Jorge. Los sintéticos no afectan indicadores reales (dashboard separado) ni EDD.

## Actualización 22-dic-2026 (fase 1 y 2)
- [x] PR #5 (líder inicia PIP, anulados) y PR #6 (recordatorios 13/28, resumen DO, cierre desde día 30) desplegados en STG: motor v9, scheduler 329b0b51.
- [x] Recordatorios día 13/28 y resumen DO al día 30 probados con correos reales recibidos solo en jmejia@.
- [x] Cierre anticipado bloqueado (backend 422/409 y botón oculto); cierre exclusivo de DO.
- [ ] Concurrencia 50: FAIL por límite de tasa de Airtable (ver PIP-CONCURRENCIA.md). Requiere reintentos ante 429 y/o cola de un solo consumidor.
- [ ] Decisión de almacenamiento con escritura atómica o aceptación formal de riesgo (sin cambios).
- [ ] Decidir si se elimina el campo Línea base.
- [ ] Evaluación extraordinaria PIP: pendiente del cuestionario definitivo de DO (no desarrollada).
- [ ] Repositorio privado para pip/backend (pendiente de creación por Jorge).
- [ ] Limpieza controlada de casos sintéticos (no ejecutada; excluye reales).
- [ ] Definir destino de 4 expedientes reales en awaiting_goals (265479, 132707, 269796, 253333).

## Actualización 23-dic-2026
- [x] PR #7 fusionado a main y desplegado solo en STG (scheduler S0–S4 v `aeb5f135`; motor P4 con estado de evaluación).
- [x] 429/503 con reintentos acotados, jitter y Retry-After (motor v10); 401 solo para sesión inválida. Tests: 34 motor + 7 scheduler PASS.
- [x] Concurrencia 3/10/20: PASS. **50: sin PASS** (latencia 30–42 s, ver PIP-CONCURRENCIA.md).
- [ ] Verificar en vivo correo corporativo, fechas en español y botón Outlook tras PR #7 (scheduler).
- [ ] Capturas UI: No. empleado, resultado de evaluación original, "Eliminar objetivo".
- [ ] Seguridad: colaborador sin permisos (403) y líder sin colaboradores Black Spot (requiere sesiones de Jorge).
- [ ] Propuesta resultado original Actitud/Desempeño (snapshot en PIP_Cases al activar; sin modificar evaluaciones origen).
- [ ] Limpieza de 9 bloqueos huérfanos antiguos (requiere autorización).
- [ ] Compuerta de atomicidad (bloqueante para producción).

## Actualización 23-dic-2026 (tarde)
- [x] PR #8 fusionado (3e47a20). 9 bloqueos huérfanos limpiados con auditoría (AUD-CLEAN-20261223-LOCKS); 0 residuales.
- [x] Validación visual PR #7: No. empleado, resultado de la evaluación, "Eliminar objetivo" (2→1), correo corporativo con fecha en español, botón Outlook y firma DO (solo a jmejia@).
- [x] Seguridad: colaborador 403 (con desviación en `close`: 409 antes de 403); líder ajeno 403.
- [ ] **Corregir**: autorizar antes de tomar bloqueo (hallazgo 403→409).
- [x] Snapshot Actitud/Desempeño original (campos en PIP_Cases, backend STG desplegado, PR #9 en borrador para la UI). Casos reales existentes sin snapshot: pendiente decidir si se rellena.
- [ ] Latencia: aplicar medidas 1, 5 y 6 y repetir 3/10/20/50; PASS-50 pendiente.
- [ ] Riesgos de TTL de bloqueo: implementar re-lectura antes de escribir y TTL 120 s.
- [ ] Prueba con 10004/20002 reales: requiere buzón propio (hoy `jmejiaromero@`) o cuentas con correo de Jorge.

## Actualización 23-dic-2026 (noche) — revisión PR #10
| Ítem | Resultado |
|---|---|
| Colaborador sin permisos (actor 10005 desactivado temporalmente, restaurado): me, list, detail, activate, goals, review, close, upload, download | PASS: 9/9 → 403, `PIP_Locks` = 0 (el `close` ya no da 409) |
| Aislamiento de propiedad (caso de líder 20002 visto por 10005) | PASS (list excluye; detail/goals 403) |
| Líder sin candidatos Black Spot | PASS en harness local (`canAccess=false`, 403 al activar). **No ejecutable en vivo** sin sesión de otro líder; no se alteraron fixtures |
| Unicidad colaborador+periodo y hash de evidencia re-verificados tras el bloqueo | PASS (tests locales 41/41 y 10 activaciones / 10 cargas simultáneas en STG) |
| Concurrencia 3/10/20 | PASS |
| Concurrencia 50 | **FAIL** latencia 40.3 s (> 25 s); resto de criterios cumplidos |
| Snapshot Actitud/Desempeño: UI muestra "Actitud 47% · Desempeño 41%" (SYN-Y) | PASS |
| Correo consolidado DO en vivo (columna No. empleado, estados en color, solo a jmejia@) | PASS |
| Botones Outlook del recordatorio: «Agendar reunión» (deeplink outlook.office.com/calendar/deeplink/compose) y «Registrar seguimiento» | PASS en HTML enviado; el deeplink no se abrió (requiere sesión Microsoft) |
| Conciliación del snapshot | Ver `PIP-CONCILIACION-SNAPSHOT.md` (12 verificados, 21 sin fuente, 6 reales solo reportados) |
| Rendimiento / cola | Ver `PIP-RENDIMIENTO.md` |

### Versiones publicadas (STG)
Motor `5HJ1QEK40ORys344`: **d7029fd3-273e-46ed-9b3b-f1c00183ce2d** (integridad tras bloqueo); anterior e134171c-f72d-4e9b-b8ae-d4ddb7a1ff7f. Gateway v2 `eLr9vySXQheF47Vt`: 46a3fbde-6732-4921-9ce5-9fe631b13723. Scheduler `4UVb2ecXhk9ZiygG`: aeb5f135….

### Rollback
1. Motor: `restore_workflow_version` a e134171c-… (un paso atrás) o e821c80f-8007-400d-9be3-e50ee498feed (v9, sin bloqueo post-autorización) y `publish_workflow`.
2. Scheduler: restaurar 329b0b51-1115-4a2c-9e19-45b6c51b37dc y publicar.
3. Frontend: revertir el commit del PR #10 (si se fusiona) o fijar `pip-app.js?v=20261223-pip5`.
4. Tras un rollback: verificar `PIP_Locks` vacía, relojes de prueba en 0 y ejecutar 3/10 solicitudes simultáneas.

### Abierto / no liberable aún
Latencia de 50 simultáneas; atomicidad de Airtable no garantizada (compuerta productiva sigue); líder sin candidatos en vivo; recorte de llamadas LK/LK2; adjuntos duplicados en evidencia idéntica; relojes de prueba en 0 salvo fixtures históricos. No se tocó producción, IC ADMIN, expedientes reales ni evaluaciones originales.
