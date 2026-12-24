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

## Control de límite de Airtable (429) — 23-dic-2026 (código v10)

**Diseño.** Cada gateway sigue siendo un nodo HTTP nativo (ruta rápida, `fullResponse` + `neverError`). Tras él, `R_<G>` normaliza la respuesta y marca como pendientes las 429/`RATE_LIMIT_REACHED` (y 502/503/504/red solo en lecturas GET); `I_<G>` deriva a `E_<G>` (sub-workflow "Airtable Gateway v2") **únicamente si hay pendientes**. El sub-workflow reintenta solo los pendientes con espera progresiva (1 s·2^n, tope 12 s, + hasta 50 % de jitter), respeta `Retry-After`, máx. 7 reintentos y 40 s de plazo. Las escrituras solo se reintentan ante 429 (la solicitud no se procesó), nunca ante 5xx/red (no se asume idempotencia). Si se agota: etapas devuelven **HTTP 503** `service_unavailable` (no 401; 401 queda para sesión realmente inválida). El borrado de bloqueos propios y vencidos (≥60 s) sigue en `RL`; no se borran bloqueos vigentes de otras solicitudes.

**Descartado:** gateway 100 % sub-workflow (v1 por ítem y v2 por lote): 20/50 solicitudes expiraban a 45 s (latencia ×2–3). No aceptable.

**Resultados STG (casos sintéticos nuevos SYN-T3/T10/T20/T50, líder 10005, requestId distinto por solicitud):**

| Corrida | 200 | 409 | Otros | Objetivos | Revisión / contador | Bloqueos residuales (propios) | Latencia |
|---|---|---|---|---|---|---|---|
| T · 3 | 1 | 2 | 0 | 1 | 2 / una vez | 0 | 8.3–8.8 s |
| T · 10 | 1 | 9 | 0 | 1 | 2 / una vez | 0 | 9.6–11.1 s |
| T · 20 | 1 | 19 | 0 | 1 | 2 / una vez | 0 | 14.3–18.8 s |
| T · 50 | 1 | 49 | 0 (sin 401/5xx) | 1 | 2 / una vez | 0 | 30.0–42.4 s |

Auditoría: 1 registro `goals` por caso. Ejecuciones con error del motor: 0.
**T·50 NO se declara PASS:** datos correctos pero desviación de latencia (máx. 42.4 s ≈ 94 % del timeout de 45 s del cliente; baseline 20–28 s). Intentos previos con gateways sub-workflow (R*/S*) = FAIL, conservados como evidencia. Bloqueos huérfanos antiguos (8 de Q del 22-dic y 1 de R50) siguen en `PIP_Locks`; limpieza pendiente de autorización.
**La atomicidad de Airtable NO se declara garantizada**; la compuerta de producción (almacén con inserción condicional atómica) sigue vigente.

## Reducción de latencia sin infraestructura adicional (evaluación, 23-dic-2026)

Causa: con 50 solicitudes simultáneas se generan ~500 llamadas a Airtable (límite 5 req/s por base ≈ 100 s teóricos si no hubiera reintentos). Cada solicitud perdedora (409) sigue recorriendo las etapas P2…P6 y sus gateways, y **cada gateway ejecuta una lectura NOOP** aunque la solicitud ya esté resuelta (~7 llamadas inútiles por perdedor ≈ 340 de ~540).

| # | Medida | Ahorro estimado | Riesgo |
|---|---|---|---|
| 1 | Cortocircuito tras LK2: si `S.done` (409/401/403/503) saltar directo a RL→P7 con un IF | −55 a −65 % de llamadas; T50 estimado 12–18 s | Bajo (cambio de conexiones; probar con 3/10/20/50) |
| 2 | Omitir el gateway (IF) cuando la etapa no tiene escrituras ni lecturas reales | −10 % | Bajo |
| 3 | Pre-chequeo de permisos antes de tomar el bloqueo (ver riesgo de 403→409 abajo) | Evita bloqueos de no autorizados | Medio (mover POST de lock tras P2) |
| 4 | Espera de decisión del lock 700 ms → 400 ms con segunda lectura solo si hay empate | −0.3 s por solicitud | Medio (ventana de carrera) |
| 5 | Cliente: un solo envío en vuelo por expediente (deshabilitar botón, mismo requestId al reintentar) | Elimina la ráfaga en uso real | Bajo |
| 6 | Presupuesto global de 40 s por solicitud: si se agota antes de escribir → 503 sin efectos | Evita timeouts del cliente a 45 s | Bajo |

Recomendación: aplicar 1, 5 y 6 primero y repetir la serie 3/10/20/50 con casos nuevos antes de considerar PASS en 50.

## Riesgos del vencimiento de bloqueos con una solicitud aún en ejecución

TTL del bloqueo = 60 s; el borrado de "bloqueos vencidos" (RL) y el cálculo de ganador (LK2, solo bloqueos vivos <60 s) usan ese umbral.

1. **Solicitud lenta (>60 s)**: su bloqueo pasa a "vencido"; una nueva solicitud puede tomar el bloqueo y entrar en paralelo → doble escritura (objetivos duplicados o contador reiniciado). Observado: ejecuciones del motor de ~90 s con el gateway sub-workflow (descartado). Peor caso teórico del diseño actual: 9 gateways × 40 s de plazo de reintento.
2. **Borrado de bloqueo ajeno**: RL elimina bloqueos ≥60 s de *cualquier* dueño de ese expediente, incluido el de una solicitud todavía viva pero lenta.
3. **Reloj**: la antigüedad se calcula con `createdTime` de Airtable contra `Date.now()` del runner de n8n; desfases de reloj acortan/alargan el TTL efectivo.
4. **Caída a mitad de operación**: el bloqueo queda huérfano hasta 60 s (recuperación automática en la siguiente solicitud del mismo expediente); no hay barrido global (por eso quedaron 9 huérfanos de pruebas fallidas).
5. **Permisos tras bloqueo (hallazgo 23-dic)**: el bloqueo se toma antes de resolver el rol; un usuario autenticado sin permiso recibe 403 pero puede provocar 409 transitorio a usuarios legítimos del mismo expediente (observado con `close` en paralelo a `review`).
6. **Verificación previa a escribir inexistente**: P5 no vuelve a confirmar que el bloqueo siga siendo suyo antes de las escrituras.

Mitigaciones propuestas (sin infraestructura): TTL 120 s > plazo máximo; presupuesto global de 40 s con aborto antes de escribir; **re-lectura del bloqueo justo antes de G5** y aborto con 503 si ya no es el ganador vivo; RL solo borra el bloqueo propio y los vencidos >2×TTL; idempotencia por requestId y `goalKey` determinista + verificación posterior (conteo de objetivos = esperados) con auditoría de anomalías; barrido programado de bloqueos huérfanos en el scheduler. Aun así Airtable no es transaccional: la compuerta de producción sigue siendo un almacén con inserción condicional atómica.

## Pruebas de seguridad 23-dic-2026

| Escenario | Método | Resultado |
|---|---|---|
| Colaborador sin permisos | Estrategia aislada: actor PIP 10005 desactivado temporalmente en PIP_TestActors (restaurado), sesión real de la cuenta demo. 10004 no accesible (correo `jmejiaromero@`) | **PASS** 403 en me, list, detail, goals, review, download. **Desviación**: `close` devolvió 409 (bloqueo tomado antes de autorizar) |
| Líder sin casos propios | 20002 **tiene** candidatos (fixtures A/F liberados, B cerrado): no cumple la precondición. Se probó aislamiento con caso sintético de líder 20002 visto desde líder 10005 | **PASS** lista lo excluye; detail y goals 403. Pruebas locales 9003/9004: PASS |

## Diseño vigente: bloqueo tras autorización (motor e134171c → d7029fd3, 23-dic-2026)
- Orden: sesión (401 solo si inválida) → rol y propiedad del expediente (403, nunca 409; **no se adquiere bloqueo**) → validación y lectura → LA (crea bloqueo `PIP_Locks`) → LB (espera 700 ms y relee) → LC (el más antiguo vivo gana; el resto 409 `busy`) → escritura → RL (libera) → respuesta.
- Vigencia del bloqueo 120 s; presupuesto global 40 s (sin tiempo suficiente → 503, no se inicia escritura); tras ganar el bloqueo se verifica propiedad y que revisión/estado no cambiaron (409 `revision_conflict`).
- **Integridad tras el bloqueo (nuevo, d7029fd3)**: `activate` repite la consulta por `uniqueKey` (colaborador+periodo) → 409 `duplicate`; `evidenceUpload` repite la búsqueda por hash SHA-256 dentro del expediente → responde `duplicate:true` sin escribir.
- 503 si Airtable no está disponible; 429 se reintenta con retroceso exponencial + jitter (hasta 40 s).
- UI: una sola operación en vuelo por expediente (pip-app.js v=…-pip6, PR #10, aún sin fusionar).

## Resultados STG 23-dic-2026 (casos NUEVOS, líder 10005, motor e134171c)
| Prueba | Solicitudes | Éxitos | 409 | Latencia máx. | Resultado |
|---|---|---|---|---|---|
| Objetivos U3 | 3 | 1 | 2 | 9.7 s | PASS |
| Objetivos U10 | 10 | 1 | 9 | 10.6 s | PASS |
| Objetivos U20 | 20 | 1 | 19 | 18.5 s | PASS |
| Objetivos U50 | 50 | 1 | 49 | 40.3 s | **FAIL** (latencia > 25 s) |
Criterios cumplidos en las cuatro: 1 escritura, 0 objetivos duplicados (1 objetivo G1 por caso), 0 escrituras parciales, revisión 2, fechas fijadas una vez, 1 auditoría, 0 bloqueos residuales, 0 errores 401/5xx. Único criterio incumplido: latencia máxima del caso de 50.

## Integridad con motor d7029fd3 (23-dic-2026)
| Prueba | Resultado |
|---|---|
| 10 activaciones simultáneas de EV-SYN-V | 1×200, 9×409; 1 caso con snapshot 49/43 — PASS |
| 10 cargas simultáneas del mismo archivo (U3) | 3×OK, 7×409; **1 registro de evidencia**, 0 bloqueos — PASS (observación: el registro acumuló 3 adjuntos idénticos porque los duplicados detectados volvieron a subir el archivo; sin impacto de unicidad; mejora pendiente: no re-subir si ya hay adjunto) |
| 6 seguimientos día 15 simultáneos (U3, reloj +15) | 1×200, 5×409; 1 fila `U3|15|G1` — PASS |
| Tests locales | 41 PASS (incluye unicidad y hash tras bloqueo) |
No probado en vivo: cierre simultáneo (cubierto por test local de revisión/estado).
