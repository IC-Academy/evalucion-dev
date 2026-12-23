# PIP · Concurrencia y escritura serializada por expediente

## Mecanismo actual (STG, motor v6/v7)
Try-lock en la tabla `PIP_Locks` (Airtable) para las rutas que escriben sobre un expediente (`goals`, `reviews`, `close`, `evidenceUpload`, `activate`):
1. P1: tras validar la sesión, inserta una fila `{lockKey, owner, route}`.
2. LK/LK2: espera 700 ms, lee todas las filas del `lockKey`, descarta las de más de 60 s (TTL) y elige ganadora la de menor `createdTime` (desempate por id). Si no es la ganadora → **409 `busy`** sin leer ni escribir estado.
3. P2…P6: la ganadora lee estado, valida y escribe.
4. RL/GRL: borra su fila (y las vencidas) antes de responder.
Respaldo adicional: verificación posterior "earliest-wins" por `requestId` (objetivos/seguimientos) y `uniqueKey` (activación).

## Evidencia (STG, sesión real 10005)
3 / 10 / 20 solicitudes simultáneas con requestId distintos sobre un expediente en `awaiting_goals`: siempre 1×201 y el resto 409; 1 objetivo; revisión 2; 0 filas de lock residuales.

## Limitaciones de Airtable como mecanismo de bloqueo (documentadas)
- **Sin transacciones ni restricciones únicas ni compare-and-set**: no existe un "insertar si no existe" atómico. El lock es cooperativo.
- La elección depende de que una lectura posterior a una escritura confirmada vea esa escritura (lectura-tras-escritura). Airtable lo cumple en la práctica, pero no ofrece garantía contractual; por eso se espera 700 ms tras el claim.
- `createdTime` tiene resolución de milisegundos y lo asigna el servidor de Airtable; empates se resuelven por id.
- TTL de 60 s: si el motor muere a mitad de una operación, el expediente queda bloqueado hasta 60 s. Operaciones que superen 60 s podrían perder la exclusión (la latencia observada es 10–20 s con 20 solicitudes).
- Un usuario autenticado sin permiso puede ocupar un expediente hasta ~10 s antes de recibir 403 (DoS menor, acotado por sesión).
- Límite de 5 req/s por base de Airtable: ráfagas grandes pueden producir 429/errores 502 `write_failed` (reintentar con el mismo requestId es seguro).
- Las lecturas de listas pueden mostrar estado atrasado unos segundos tras escribir (la UI reconcilia con el detalle).

## Requisito de liberación productiva (compuerta)
El mecanismo actual reduce pero **no garantiza matemáticamente** la serialización. Antes de producción debe elegirse y probarse una de:
1. **Almacén con inserción condicional atómica** para el lock (p. ej. Azure Table Storage / Cosmos DB / Redis `SET NX PX`) invocado desde n8n; Airtable sigue siendo el almacén de datos. (Recomendada.)
2. **Ejecución serializada**: cola de un solo consumidor por expediente (worker con concurrencia 1) — requiere infraestructura fuera de n8n Cloud estándar.
3. Aceptar formalmente el riesgo residual del try-lock de Airtable (documentado arriba) con aprobación del dueño del proceso.
Criterio de aceptación: repetir 3/10/20 (y 50) solicitudes simultáneas en goals, reviews y close con 0 duplicados, y prueba de caída del motor a mitad de operación (recuperación por TTL).

## Resultados STG del 22-dic-2026 (código v9, líder 10005, casos sintéticos)

| Corrida | 201 | 409 | Otros | Objetivos | Revisión | Bloqueos residuales | Tiempos |
|---|---|---|---|---|---|---|---|
| K · 3 | 1 | 2 | 0 | 1 | 2 | 0 | 6.8–7.1 s |
| M · 10 | 1 | 9 | 0 | 1 | 2 | 0 | 7.9–9.2 s |
| P · 20 | 1 | 19 | 0 | 1 | 2 | 0 | 12.1–14.4 s |
| Q · 50 | 1 | 48 | **1× HTTP 401** | 1 | 2 | **8** | 20.1–27.9 s |

**Q = FAIL (desviación).** El estado de datos es correcto (1 objetivo, contador una vez), pero con 50 solicitudes simultáneas Airtable respondió `RATE_LIMIT_REACHED` (límite por base): el borrado de locks (GRL) falló en 8 solicitudes y la lectura de sesión falló en 1, que el motor devolvió como 401. Los locks residuales caducan a los 60 s y no bloquean (LK2 solo considera locks vivos), pero no deben quedar. Mitigaciones pendientes: reintentos con espera ante 429 en los gateways, y mapear 429 a 503 en P0. No es una garantía atómica; sigue vigente la puerta de producción descrita arriba.
