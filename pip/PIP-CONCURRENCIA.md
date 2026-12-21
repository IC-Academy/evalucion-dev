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
