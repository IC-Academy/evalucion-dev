# PIP · EDD México (staging)

## Alcance confirmado
- **Exclusivamente cuadrante 1 (Black Spot)** de la Nine Box, con resultado final liberado o cerrado. No se recalculan ni editan evaluaciones. El backend lee el cuadrante oficial del periodo y verifica la elegibilidad al crear el expediente.
- Acceso exclusivo de DO (administrador autorizado) y el líder directo asignado. Ningún acceso para colaborador ni líder indirecto. La sesión original EDD identifica al usuario; el cliente jamás determina permisos.
- DO habilita el expediente. El líder registra 1–5 objetivos SMART, ligados a las competencias evaluadas. El reloj NO inicia al habilitar; inicia al confirmar el registro completo de objetivos por el líder. Hitos: +15 y +30 días naturales, zona America/Mexico_City. La fecha del servidor es la única fuente válida. No se reinicia el contador por reintentos.
- Día 15 y 30: líder captura resultado por objetivo, valoración, evidencia y observación. El día 30 exige registro de día 15. Se permiten registros tardíos con fecha real y marca de atraso; no se alteran vencimientos.
- DO valida al final el resultado y cierra el plan con justificación. No se automatizan decisiones laborales.
- No se reutiliza el plan anterior de evaluación. No se modifica el expediente histórico. Las competencias mostradas son referencia de la evaluación, no nuevas calificaciones.

## Estado de esta entrega
Prototipo ejecutable con datos ficticios, estados en memoria y reloj de prueba. Sin envío real ni almacenamiento productivo. La demo nunca llama Airtable ni n8n. El código de dominio JS es verificable con Node. Los ejemplos de evidencia son referencias textuales, no carga física. Por seguridad no se incorpora al menú real hasta que exista y se pruebe el backend. No se habilita para colaboradores ni para personal real en este PR.

## Modelo propuesto (base aislada PIP DEV; no modificar tablas EDD productivas)
1. PIP_Cases: caseId, evaluationId, employeeId, periodId, tenant, leaderId, quadrantSnapshot, evaluationReleaseState, competencySnapshot, status, activatedBy/At, registeredBy/At, startDate, due15, due30, closureDecision/Notes/By/At, revision.
2. PIP_Goals: goalId, caseId, competencyCode, objective, indicator, baseline, target, actions, targetDate, revision.
3. PIP_Reviews: reviewId, caseId, milestone (15/30), goalId, actual, outcome, evidenceRefs, notes, completedBy/At, overdue.
4. PIP_Evidence: evidenceId, caseId, goalId, milestone, storageRef, mime, size, uploadedBy/At, status. Archivos en almacenamiento privado permitido, nunca URLs públicas; acceso y descarga autorizados por expediente.
5. PIP_NotificationOutbox: uniqueKey(caseId,milestone,recipientId,channel), dueDate, status, attempts, lastAttemptAt, sentAt, providerMessageId.
6. PIP_Audit: eventId, caseId, action, actorId, timestamp, requestId, revision, fieldsChanged. Evitar tokens y texto confidencial en logs.

Claves únicas lógicas: tenant+periodId+employeeId por expediente (uniqueKey; un solo PIP por colaborador y periodo); caseId+milestone+goalId por seguimiento. Airtable no garantiza unicidad ni escritura transaccional: serializar escrituras por expediente en un único worker/cola o persistencia con restricción única real; implementar idempotencia y verificar revisión; bloquear registro de objetivos o hito si queda incompleto; notificaciones solo para transiciones confirmadas. No hacer upsert ciego ni emitir mensajes mientras el lote no haya quedado confirmado.

## Contrato backend n8n STG
Todas las rutas usan sesión EDD verificada del servidor (token, vigencia, tenant y STG), permisos DO explícitos, asignación directa activa comprobada contra la fuente y controles de propiedad en cada solicitud. Nunca aceptar actorId, role, quadrant, leaderId, fechas, correos ni tenant desde el cuerpo como autoridad. Credenciales permanecen en n8n. Solo se devuelven datos mínimos; sin datos de otros líderes. Usar prefijo aislado `/pip/stg` y lista de orígenes CORS de staging. Respuestas `{ok:true,data:{...}}` o `{ok:false,error:{code,message}}`; 401 sesión inválida, 403 rol/propiedad, 404 no encontrado, 409 conflicto/versión, 422 validación o transición.

| Método | Ruta | Acción |
|---|---|---|
| GET | /pip/stg/me | Capacidad canAccess y rol verificados. Si líder, mostrar entrada solo si tiene casos asignados elegibles. |
| GET | /pip/stg/cases | DO: candidatos Q1 finales y casos existentes; líder: únicamente sus PIP habilitados. Filtrar en servidor, no navegador. |
| GET | /pip/stg/cases/:id | Expediente, competencias de origen, metas, hitos, evidencias, acciones permitidas; control de propiedad. |
| POST | /pip/stg/cases/activate | DO, body {evaluationId, requestId}; comprobar resultado final y Q1 oficial; idempotencia. |
| POST | /pip/stg/cases/:id/goals | Líder directo, body {goals:[{competency,objective,indicator,baseline,target,action}], revision, requestId}; confirmar una sola vez, persistir start/due15/due30 desde servidor. |
| POST | /pip/stg/cases/:id/reviews | Líder directo, body {milestone,entries:[{goalId,actual,outcome,evidenceIds,notes}],revision,requestId}; validación de hito, archivos, propiedad, revisión anterior y duplicados. |
| POST | /pip/stg/cases/:id/evidence | Líder directo autorizado; carga real mediante mecanismo privado con límites y tipo permitido; devolver evidenceId, no credenciales. |
| POST | /pip/stg/cases/:id/close | DO, body {decision,notes,revision,requestId}; exige revisión día 30 completa. |
| Schedule | PIP-STG-Reminder | Job diario en America/Mexico_City. Revisa hitos pendientes cuyo vencimiento ha llegado, encola un aviso al DO y al líder directo; deduplica; reintenta fallos; audita. Solo buzones de pruebas en STG. |

## Frontend real (siguiente integración)
Importar el cliente central existente EDDApi.apiRequest de js/api.js. Implementar adapter STG; no fetch directo a Airtable, no roles en query strings, no simulación automática si falla backend. Montar entrada en el menú existente únicamente tras /pip/stg/me exitoso; cerrar/ocultar tras 401 o cambio de sesión. Render de detalle con acciones permitidas por backend, no confiar en estado del navegador; conservar frontend EDD restante. La demo separada no debe publicarse en producción.

## Pruebas requeridas
- 1 elegible/Q2–9 excluidos; Q1 sin liberar excluido; usuario sin rol 403; líder ajeno 403 en GET y POST; colaborador 403.
- DO habilita sin arrancar contador; líder registra una sola vez; +15/+30 cruzando límites de mes/año; inicio no se puede retrofechar.
- Falta indicador/meta/evidencia: rechazar; hito prematuro: rechazar; tardío: marcado; segundo registro y reintento: no duplicar.
- Cierre solo DO después de día 30; persistencia tras recarga; no modificar ninguna evaluación previa.
- Avisos a dos roles, deduplicación, pruebas de fallo/reintento, sin correo real desde STG.
- Descargar evidencia ajena: 403; validar MIME, tamaño y almacenamiento privado.

Prueba local: `node pip-test.cjs`. Abrir `pip-demo.html` para recorrer DO → líder → avances → DO. Seleccionar fecha inicial y avanzar manualmente 15 y 30 días. Al recargar se restablece toda la simulación.


## Backend STG implementado (esta rama)
- `pip/backend/stages/*.js`: lógica del motor (sesión México por hash de token → rol → permisos/propiedad → elegibilidad Q1 desde `Actitud/Desempeño (backend)` <60 en ambos ejes, resultado `released|closed`, sin registros de prueba → escrituras idempotentes con `requestId`, revisión optimista y auditoría).
- `pip/backend/build-compact.cjs` genera el workflow motor (sub-workflow n8n); cada endpoint `/pip/stg/*` es un workflow delgado que lo invoca.
- Base Airtable aislada **PIP DEV — EDD México (STG)** (`app0xK1xwZ0VjGvsJ`). No se escribe en tablas EDD.
- Pruebas: `node pip/backend/engine.test.cjs` (21) y `node pip/backend/sched.test.cjs` (4), ejecutan el código real de los nodos contra un Airtable en memoria (`harness.cjs`).
- STG: notificaciones solo a la lista de prueba; destinatarios reales quedan `blocked_stg`.

## Workflows n8n creados (STG, inactivos)
| Workflow | ID | Ruta |
|---|---|---|
| PIP STG — Engine (sub-workflow) | 5HJ1QEK40ORys344 | (sin webhook) |
| PIP STG — Me/Permissions | EiPa9IKyl4Rvw0Wu | GET /pip/stg/me |
| PIP STG — List Cases | 6OAsH1J39ht2FS43 | GET /pip/stg/cases |
| PIP STG — Case Detail | W77EKkVNL9xfVTgA | GET /pip/stg/cases/:id |
| PIP STG — Activate Case | G01SDNfE5TpYJLCe | POST /pip/stg/cases/activate |
| PIP STG — Register SMART Goals | 9LEy8OjPxMYNT5QL | POST /pip/stg/cases/:id/goals |
| PIP STG — Save Review | kLWX0kaK0u1xRKrP | POST /pip/stg/cases/:id/reviews |
| PIP STG — Complete Case | RlGNViKI4a9KMn8w | POST /pip/stg/cases/:id/close |
Evidencia viva: ejecución n8n 70097 (motor, token inválido → 401 `session_expired`, 7 gateways HTTP a Airtable OK).
