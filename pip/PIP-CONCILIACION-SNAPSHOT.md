# PIP · Reporte de conciliación del snapshot de la evaluación original (STG, 23-dic-2026)

Alcance: campos `originalAttitudePct`, `originalPerformancePct`, `originalResultSource`, `originalResultSnapshotAt` en `PIP_Cases` (base PIP DEV). **No se modificó ningún expediente real ni ninguna evaluación original.** La lectura de EDD México fue solo lectura.

## 1. Casos sintéticos con fuente verificada (12) — snapshot escrito y comparado contra su fixture
| Caso | Fuente (fixture) | Actitud % | Desempeño % | Estado |
|---|---|---|---|---|
| PIP-SYN-A | EV-SYN-A | 48 | 52 | Verificado (backfill 23-dic) |
| PIP-SYN-B | EV-SYN-B | 55 | 45 | Verificado (backfill) |
| PIP-SYN-E | EV-SYN-E | 50 | 50 | Verificado (backfill) |
| PIP-SYN-F | EV-SYN-F | 45 | 58 | Verificado (backfill) |
| PIP-SYN-G | EV-SYN-G | 47 | 51 | Verificado (backfill) |
| PIP-SYN-H | EV-SYN-H | 44 | 49 | Verificado (backfill) |
| PIP-SYN-K | EV-SYN-K | 46 | 51 | Verificado (backfill) |
| PIP-SYN-L | EV-SYN-L | 52 | 48 | Verificado (backfill) |
| PIP-SYN-M | EV-SYN-M | 42 | 55 | Verificado (backfill) |
| PIP-SYN-N | EV-SYN-N | 54 | 45 | Verificado (backfill) |
| PIP-SYN-Y | EV-SYN-Y | 47 | 41 | Verificado (escrito por el motor al activar) |
| PIP-SYN-V | EV-SYN-V | 49 | 43 | Verificado (escrito por el motor al activar) |

Mapeo fixture: `attitudePct` = fldsmB4oPVgPJn6uN, `performancePct` = fldhBlAXLyoXCT5lO. Fecha del snapshot de backfill: 2026-12-23T17:10Z.

## 2. Casos sintéticos sin fuente (21) — no verificables, sin snapshot
P, Q, R3/R10/R20/R50, S3/S10/S20/S50, T3/T10/T20/T50, U3/U10/U20/U50, X20002, I, J. Se crearon directamente como casos (sin fixture/evaluación de origen); la UI no muestra porcentajes para ellos. No se inventan valores.

## 3. Expedientes reales (6) — solo reporte, NO actualizados
Fuente: EDD México, tabla de evaluaciones, campos «Actitud (backend)» / «Desempeño (backend)» por ID de evaluación exacto.
| Caso | Evaluación | Actitud % | Desempeño % | Estado del caso | Acción futura propuesta |
|---|---|---|---|---|---|
| PIP-265479-PER202601 | EV-2026-01-265479-LIDER | 52 | 50 | awaiting_goals | Escribir snapshot con autorización |
| PIP-132707-PER202601 | EV-2026-01-132707-LIDER | 48 | 55 | awaiting_goals | ídem |
| PIP-269796-PER202601 | EV-2026-01-269796-LIDER | 56 | 52.5 | awaiting_goals | ídem |
| PIP-253333-PER202601 | EV-2026-01-253333-LIDER | 56 | 52.5 | awaiting_goals | ídem |
| PIP-217209-PER202601 | EV-2026-01-217209-LIDER | 52 | 58.5 | cancelled | Revisar si aplica (anulado) |
| PIP-272895-PER202601 | EV-2026-01-272895-LIDER | 56 | 55.83 | cancelled | Revisar si aplica (anulado) |

Procedimiento propuesto (requiere autorización explícita): PATCH de los 4 campos por caseId, con `source`=ID de evaluación y fecha de snapshot; auditoría `snapshot_backfill`; no tocar `status`, `revision` ni la evaluación original; verificación posterior campo a campo contra EDD México.
