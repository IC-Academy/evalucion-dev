# EDD 360° V2 — Contratos JSON (Fase 1)

Base: `https://jmejiaromero.app.n8n.cloud/webhook`. Workflow n8n: **EDD 360 V2 - Admin API** (`yaoukeGa6XkuCs8a`). Solo `GET`, solo lectura, CORS solo para staging.

Los contratos de `/360/admin/dashboard`, `/360/admin/participants` y `/360/admin/results` no cambian.

## Reglas comunes

- Encabezado `Authorization: Bearer <token de sesión EDD>`. El backend comprueba en cada solicitud la sesión (activa y vigente) y que el empleado sea `Administrador` y no esté inactivo.
- `null` significa que el dato no está disponible; la interfaz muestra N/D. `0` es un cero real.
- Éxito: `{ "success": true, "data": {...}, "meta": { "contract": "v2", "generatedAt": ISO, "correlationId": "n8n-<ejecución>" } }`
- Error: `{ "success": false, "code": string, "message": string, "error": { "code", "message" } }`

| HTTP | `code` |
|---|---|
| 400 | `campaign_required`, `invalid_parameter` |
| 401 | `unauthorized` |
| 403 | `forbidden` |
| 404 | `campaign_not_found`, `participant_not_found` |
| 409 | `campaign_ambiguous` |

## Objeto `campaign`

`campaignId`, `name`, `period`, `status` (`draft|ready|active|closed|released|archived`), `startDate`, `endDate`, `daysRemaining`, `activatedAt`, `closedAt`, `releasedAt`, `resultsReleased`, `classification` (`operational|historical|synthetic`), `classificationReason`, `testFlag`, `hasAssignments`.

`classification` la decide el backend: es `synthetic` si el identificador, el nombre o el creador corresponden a una prueba; `historical` si está cerrada, liberada o archivada; si no, `operational`. `Registro de prueba` se informa en `testFlag` y no decide la clasificación.

## GET /360/admin/v2/campaigns

`data`: `campaigns` (lista de `campaign`), `counts` (`operational`, `historical`, `synthetic`), `defaultCampaignId` (operativa activa, luego operativa, luego histórica; nunca sintética; puede ser `null`).

## GET /360/admin/v2/dashboard?campaignId=…

Opcional `include=integrity`: agrega conteos de respuestas (más lento).

`data`:
- `campaign`
- `kpis`: `participants`, `assigned`, `completed`, `pending`, `draft`, `progressPct`
- `participantStatus`: `completed`, `inProgress`, `notStarted`, `notAssigned`, `excluded`
- `coverage[]`: `received`, `expected`, `participants`; `coverageThreshold`; `belowThreshold`
- `areas[]`: `areaId`, `area`, `participants`, `assigned`, `completed`, `receivedExpected`, `receivedCompleted`, `progressPct`, `coveragePct`
- `daily[]`: `date` (America/Mexico_City), `completed`, `cumulative`; `dailyNote`
- `pendingParticipants[]`: `employeeNumber`, `name`, `area`, `assigned`, `completed`, `pending`, `status`, `lastActivityAt`
- `alerts[]`: `code`, `severity` (`warning|critical`), `count`, `message`
- `integrity`: `unbalancedParticipants`, `duplicatePairs`, `duplicateParticipants`, `selfAssignments`, `sameAreaAssignments`, `unknownParticipants`, `completedWithoutDate`; con `include=integrity`, también `responsesSubmitted`, `responsesDraft`, `duplicateResponses`

`daily` usa `Finalizada el`. Puede representar el último envío de una evaluación corregida, no el primero.

## GET /360/admin/v2/participants?campaignId=…

`data`: `campaign`, `total`, `participants[]` (`employeeNumber`, `name`, `position`, `area`, `areaId`, `level`, `status`, `assigned`, `completed`, `pending`, `draft`, `compliancePct`, `receivedExpected`, `receivedCompleted`, `coveragePct`, `lastActivityAt`) y `excludedParticipants[]` (datos básicos, `status: "excluded"`, `reason`).

`status` se deriva de las asignaciones: `completed`, `in_progress` (al menos una completada), `not_started`, `not_assigned`. No usa `Participantes.Estado`, salvo `excluded`.

## GET /360/admin/v2/assignments?campaignId=…

Opcionales: `employeeNumber` (expediente: solo lo que esa persona debe realizar) y `status` (`pending|draft|completed`).

`data`: `campaign`, `participant` (o `null`), `total`, `readonly: true`, `assignments[]` (`assignmentId`, `order`, `relationship`, `evaluatorNumber`, `evaluatorName`, `evaluatedNumber`, `evaluatedName`, `evaluatedPosition`, `evaluatedArea`, `status`, `locked`, `assignedAt`, `startedAt`, `completedAt`).

Nunca incluye calificaciones ni comentarios. Es información reservada a administradores.

## GET /360/results/me?campaignId=… (umbral de confidencialidad)

Publicado el 16-dic-2026. Una evaluación es válida si su asignación está `completed` y sus 12 calificaciones están `submitted` con valor entero de 1 a 5. Se cuentan evaluadores distintos: si uno aparece dos veces, solo cuenta la más reciente, y la autoevaluación no suma para el mínimo.

`sources` y `feedback[].source` son `null` cuando algún grupo de origen tiene menos de 3 evaluaciones, para que no se pueda deducir una calificación individual.

Con 3 o más evaluaciones válidas conserva todos los campos actuales y agrega `restricted: false`, `resultStatus` (`partial|complete`), `receivedEvaluations`, `expectedEvaluations`, `coveragePct` y `threshold`.

Con menos de 3:

```json
{
  "success": true,
  "campaignId": "…",
  "released": false,
  "campaignStatus": "released",
  "campaignReleased": true,
  "restricted": true,
  "resultStatus": "insufficient_feedback",
  "receivedEvaluations": 2,
  "expectedEvaluations": 4,
  "coveragePct": 50,
  "threshold": 3,
  "message": "Todavía no se ha recibido suficiente retroalimentación para mostrar tus resultados de forma confidencial."
}
```

Con 0 evaluaciones, `resultStatus` es `no_results`. `released: false` hace que las interfaces anteriores muestren su pantalla de resultados no disponibles en lugar de 0.00.

## Resultados para administradores (decisión del 16-dic-2026)

- Los administradores autorizados pueden consultar calificaciones individuales y por área aunque haya menos de 3 evaluaciones recibidas. `GET /360/admin/results` no cambia.
- El mínimo de 3 evaluadores distintos aplica a lo que ve el participante en `GET /360/results/me`.
- La interfaz administrativa debe marcar como **preliminar, con cobertura insuficiente** todo resultado individual con menos de 3 evaluaciones. El módulo V2 todavía no muestra calificaciones; la regla se aplica al construir la sección Resultados.
- La identidad de los evaluadores se reserva a operaciones administrativas justificadas. No debe aparecer junto a calificaciones ni comentarios.
