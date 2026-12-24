# PIP · Rendimiento: llamadas a Airtable por etapa y evaluación de cola (23-dic-2026)

## 1. Llamadas a Airtable por ruta (harness local, motor e134171c + integridad d7029fd3)
Cada elemento emitido por una etapa es una llamada HTTP en su gateway (incluye relleno NOOP que sostiene el estado).
| Ruta | Total | Desglose por etapa |
|---|---|---|
| me / list | 14 | P0 1, P1 2, LK 1, LK2 2, P2 3, P3 4, P4 1 |
| detail | 12 | P0 1, P1 2, LK 1, LK2 2, P2 4, P3 1, P4 1 |
| activate | 21 | …P2 2, P3 1, P4 2, LA 1, LB 2, LC 2, P4b 2, P5 1, P6 1, RL 1 |
| goals | 27 | P2 5, P4 3, LA 1, LB 2, LC 3, P4b 3, P5 1, P6 1, RL 1 |
| evidenceUpload | 25 | LA 1, LB 3, LC 2, P4b 2 … |
| 409 (revisión) | 13 | sin lock ni escrituras |
| 403 colaborador | 7 | P0 1, P1 2, LK 1, LK2 2, P2 1; sin lock |

## 2. Candidatos a eliminar o agrupar
1. **LK / LK2 / GLK (≈3 llamadas por solicitud)**: ya no crean bloqueo (el bloqueo se movió a LA/LB/LC); solo emiten NOOP. Eliminarlos recorta ~3 de 7–27 llamadas. Requiere recablear P1/G1 → P2 y publicar; no se aplicó en esta ronda para no mezclar un cambio estructural con la validación de seguridad.
2. **P1 (2 llamadas)**: sesión + empleado se pueden resolver con una sola consulta con `filterByFormula` OR (o campo de rol en la sesión).
3. **P2 (hasta 5)**: lecturas de actor de prueba, caso, objetivos, revisiones y evidencia; objetivos/revisiones/evidencias solo se necesitan en `detail` y en las rutas que validan contra ellos; en `goals` solo hacen falta caso y objetivos existentes.
4. **P4b/P5/P6**: PATCH/POST/DELETE de escritura + auditoría; la auditoría puede agruparse en el mismo POST por lotes (hasta 10 registros) cuando sea la misma tabla.
5. **LB espera fija de 700 ms**: compensa la consistencia de lectura tras escritura de Airtable; se puede reducir solo con evidencia (afecta la exclusión mutua, no se tocó).
6. Los NOOP de relleno de cada etapa se pueden evitar con ramas IF que salten el gateway (ya existe para 403/409/validación).

## 3. Cola persistente con consumidor único y respuesta asíncrona (evaluación, sin infraestructura nueva)
Diseño: el endpoint valida sesión/rol/propiedad (403/401 inmediatos), inserta la solicitud en `PIP_Queue` (requestId único) y responde 202 con `requestId`; un workflow consumidor (n8n, un solo trigger programado o encadenado) toma la solicitud más antigua por expediente y ejecuta el motor actual; la UI consulta `GET /requests/{id}`.
- **Ventajas**: la contención desaparece del camino del usuario (respuesta en ~2–4 s con 1 escritura); el consumidor serializa por expediente sin 409 espurios; los reintentos son idempotentes por requestId; el pico de 50 solicitudes deja de saturar el límite de 5 req/s por base.
- **Costos y riesgos**: resultado asíncrono (cambia UX y contrato de la API); Airtable no tiene reclamo atómico, así que "único consumidor" debe garantizarse por configuración (un solo trigger activo + un solo ejecutor); la granularidad mínima de un trigger programado en n8n Cloud limita la latencia de procesamiento (por validar en la instancia/plan); más tablas y estados (queued/processing/done/failed) y barrido de solicitudes huérfanas.
- **Recomendación**: no implementar todavía. Primero aplicar el recorte de llamadas (§2) y confirmar el uso real: con la UI de una sola operación por expediente, la concurrencia real esperada es 1–2. Reevaluar la cola solo si hay colas reales de escritura simultánea o antes de producción si la compuerta de atomicidad lo exige. Seguridad: la cola mantiene autorización antes de encolar y vuelve a validar al consumir.

## 4. Optimización aplicada (motor 3b407dcf → 514f75a8, STG)
Respaldo previo: `pip/backend/dist/backup-motor-d7029fd3.json`. Cambios: se eliminaron LK, LK2 y la cadena GLK (ya no tenían función tras mover el bloqueo a LA/LB/LC); P2 lee solo las tablas que cada ruta necesita; IFD3 salta el gateway cuando P3 no emite consultas; se quitaron NOOP innecesarios.

| Ruta | Antes (HTTP/NOOP) | Después (HTTP/NOOP) |
|---|---|---|
| me / list | 11 / 1 | 10 / 0 |
| detail | 9 / 2 | 7 / 0 |
| activate | 15 / 2 | 14 / 1 |
| goals | 19 / 3 | 15 / 1 |
| upload | 19 / 4 | 16 / 2 |
| upload duplicado | 10 / 2 | 7 / 0 |
| goals 409 | 10 / 2 | 6 / 0 |
| 403 colaborador | 5 / 2 | 4 / 1 (NOOP solo del harness) |

NOOP restantes: P5/P6 en rutas de escritura (sostienen estado). Latencias en vivo antes de la optimización (goals simultáneos): 3 → 9.7 s, 10 → 10.6 s, 20 → 18.5 s, 50 → 40.3 s (excede 25 s). Las mediciones en vivo después se registran en la sección de resultados del PR #10.
