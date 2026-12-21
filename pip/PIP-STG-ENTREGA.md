# PIP STG — Entrega (21-dic-2026)

## Usuarios de prueba y escenarios (solo PIP DEV / STG)
| Sesión | Empleado | Rol en PIP | Nota |
|---|---|---|---|
| jmejia@ (real) | 255989 | DO (rol real EDD) | Validación y cierre |
| jmejia@ (demo) | 10005 USUARIO DEMO CAPTURAS EDD MX | Líder (PIP_TestActors, solo STG) | Líder de A, B, F |
| — | 300006 Daisy Linares | Líder ajeno | Dueña de E (prueba 403) |
| Colaborador sin rol PIP | 10005 con actor desactivado | 403 | Probado |
Escenarios sintéticos (periodo PER-STG-TEST, tabla PIP_TestFixtures): A Black Spot liberado (flujo completo, cerrado), B Black Spot cerrado (concurrencia), C Cuadrante 2 (rechazado), D Black Spot sin resultado liberado (rechazado), E Black Spot liberado, líder ajeno, F Black Spot (scheduler/reloj).

## Workflows activos en STG (n8n)
Motor 5HJ1QEK40ORys344 (v4) · Me EiPa9IKyl4Rvw0Wu · List 6OAsH1J39ht2FS43 · Detail W77EKkVNL9xfVTgA · Activate G01SDNfE5TpYJLCe · Goals 9LEy8OjPxMYNT5QL · Reviews kLWX0kaK0u1xRKrP · Close RlGNViKI4a9KMn8w · Upload Evidence YuX6t3CjB45dg4Im · Download Evidence W4PKLsXsvUiJE2MH.
Inactivo: Scheduler 4UVb2ecXhk9ZiygG (probado manualmente; sin publicar).
Rutas con `:id` requieren el webhookId como prefijo (ver js/pip-api.js).

## Pruebas reales
Ver resumen en el chat de entrega: autenticación, 403 por rol/propiedad, elegibilidad exclusiva Q1, objetivos y contador, evidencias, seguimientos 15/30 (tardío), cierre DO, idempotencia, concurrencia (corregida), scheduler sin duplicados, correo solo a jmejia@.

## Hallazgos pendientes / riesgos
- Concurrencia (motor v6): exclusión mutua por expediente con try-lock en la tabla PIP_Locks (claim en P1, elección del ganador por createdTime antes de leer estado, liberación al final, TTL 60 s). Pruebas simultáneas 3/10/20: siempre 1×201 y el resto 409, 1 objetivo, sin locks residuales. Se conserva además la verificación posterior (earliest-wins por requestId) como respaldo. Limitación: Airtable no ofrece transacciones; la garantía depende de lectura-tras-escritura consistente (se espera 700 ms tras el claim).
- Locks: un cliente autenticado con rol no autorizado puede ocupar brevemente un expediente (máx. 60 s) antes de recibir 403.
- Lista limitada a 100 expedientes y 100 filas de seguimiento por consulta.
- Base de elegibilidad Q1: Actitud/Desempeño (backend) de la fila Líder <60; confirmar con DO la base oficial/calibrada.
- Snapshot de competencias derivado de Respuestas: validar contra datos reales antes de habilitar casos reales.
- PIP_TestActors/PIP_TestFixtures/ENV='STG' NO deben existir en IC ADMIN ni producción.
- Límite de 4.5 MB de evidencia sin prueba concluyente.
- Frontend aún no desplegado en STG (PR #1 sin fusionar); sin capturas.
- Auditoría: una solicitud perdedora en carrera deja su fila de auditoría.

## Rollback
1. Despublicar/archivar los 10 workflows `PIP STG —` (EDD no depende de ellos).
2. Revertir PR #1 / borrar rama feature/pip-seguimiento-2026 (único cambio fuera de pip/: 2 líneas de script en index.html).
3. Borrar base "PIP DEV — EDD México (STG)" app0xK1xwZ0VjGvsJ.
Versiones del motor restaurables desde el historial de n8n.

## Producción intacta
Solo los 11 workflows PIP tienen updatedAt del 21-dic; el resto del instancia sin cambios desde ≤16-dic. Sin escrituras en la base EDD México (appig2ktTos57y3Fz). Sin cambios en IC ADMIN.
