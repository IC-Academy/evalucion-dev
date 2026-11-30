# EDD México · Evaluaciones de mis líderes (STG)

Fecha: 2026-11-30 · Periodo: PER-2026-01 · Base Airtable: `appig2ktTos57y3Fz`

## 1. Endpoints (n8n, solo lectura)

| Workflow | ID | Webhook | Estado |
|---|---|---|---|
| EDD MX — Leader Hierarchy | `HGgXhTCzMC26KOBu` | `GET /webhook/leader/hierarchy` | Publicado |
| EDD MX — Leader Hierarchy Evaluation | `ziTTKvgZX3wY8LAd` | `GET /webhook/leader/hierarchy/evaluation?employeeId=` | Publicado |
| TEST AISLADO — … Leader Hierarchy (NO PUBLICAR) | `goTcmlQT481DvZGO` | ruta `test-aislado/...` | Inactivo |
| TEST AISLADO — … Evaluation (NO PUBLICAR) | `DZd2nfTNNeBviqnw` | ruta `test-aislado/...` | Inactivo |

Host: `https://jmejiaromero.app.n8n.cloud`. Cabecera: `Authorization: Bearer <token de sesión>`.
Respuestas con `Cache-Control: no-store`. Códigos: 200, 400 (`invalid_employee`), 401 (`session_expired`),
403 (`forbidden`, `outside_hierarchy`, `own_record`), 503 (`no_period`).

No se modificó ningún workflow existente (`GET /leader/team`, Evaluation Detail, Submit, Calibration, Feedback).

### Flujo de seguridad
1. SHA-256 del token → búsqueda en `Sesiones`; exige `Activa = true` y `Vence >= ahora` (401 si no).
2. Identidad = `Número de empleado` de la sesión. **Nunca** se usa un ID enviado por el navegador para el alcance.
3. Rol real desde `Empleados`: `Líder`, `Administrador` o `Puede evaluar = true`; inactivo → 403.
4. Periodo activo desde `Periodos` (`Activo = TRUE()`), sin valores fijos.
5. Asignaciones activas del periodo → BFS del subárbol con conjunto de visitados
   (ciclos y duplicados ignorados, profundidad máx. 10, máx. 5 000 miembros).
6. Expediente: `employeeId` solo indica qué se pide; debe estar en el subárbol (nivel ≥ 1) o responde 403.
7. Solo operaciones `search` de Airtable (18 nodos). Ninguna escritura.

### Reglas de datos
- Calificaciones: `Resultado global (backend)` (escala 1–5), solo si la fila está `Completada`.
- Diferencia = líder − autoevaluación, solo si ambas existen.
- Nine Box: `Actitud (backend)` y `Desempeño (backend)` de la **evaluación del líder** (base 100,
  <60 / 60–79 / ≥80; cuadrante = (nD−1)·3 + nA, igual que `calculations.js`). Sin ejes → `insufficient_data`; nunca 0/Black Spot.
- Calibrado: solo con `Estado calibración = completed`; se marca "ajustado" si difiere del resultado del líder.
- Expediente: respuestas/objetivos de un lado solo si ese lado está `Completada`. Excluye riesgo de continuidad y firmas.
- Consultas agrupadas: lotes OR de 40 IDs por tabla (no una llamada por colaborador).

## 2. Evidencia de pruebas (ejecuciones reales en n8n, datos reales de Airtable)

Las pruebas autenticadas se ejecutaron en las copias aisladas, idénticas a producción salvo el nodo de identidad
(acepta `asEmployee` solo en modo `test/manual`; publicadas siempre responden 401).

| # | Caso | Ejecución | Resultado |
|---|---|---|---|
| 1 | Sin token | 66053 | 401 ✔ |
| 2 | Token falso | 66054 | 401 ✔ |
| 3 | Token inválido · versión publicada | 66080 | 401 ✔ |
| 4 | Token inválido · expediente | 66078 | 401 ✔ |
| 5 | Jacqueline 272464 | 66064 | 2 directos, 5 indirectos, Jessica 4, Israel 1 ✔ |
| 6 | Gabriel 248098 | 66065 | 14 directos, 140 indirectos, 36 líderes, profundidad 4; Jessica/Israel nivel 2 (no directos) ✔ |
| 7 | Jessica 262975 (sin líderes subordinados) | 66066 | `leaders: []`, 4 directos ✔ |
| 8 | Colaborador 229880 | 66067 | 403 ✔ |
| 9 | Jacqueline → expediente 218324 (indirecto) | 66072 | 200, competencias, objetivos, Nine Box 2·Sembrando ✔ |
| 10 | Jacqueline → 248088 (par) | 66073 | 403 `outside_hierarchy` ✔ |
| 11 | Jacqueline → 248098 (su jefe) | 66074 | 403 `outside_hierarchy` ✔ |
| 12 | Jacqueline → 272464 (ella misma) | 66075 | 403 `own_record` ✔ |
| 13 | Jessica → 229880 (equipo de Israel) | 66076 | 403 `outside_hierarchy` ✔ |
| 14 | `employeeId = 218324' OR TRUE()` | 66077 | 400 `invalid_employee` ✔ |
| 15 | Ciclo inyectado 205335→272464 (simulación local del núcleo) | — | ignorado, sin bucle ✔ |

Valores verificados contra Airtable (ej. 218324: auto 3.32, líder 2.85, actitud 60, desempeño 55, calibrado 2.85;
229880: líder 3.16, calibrado 2.85 → "ajustado").

### Frontend (Chrome headless con respuestas reales de n8n)
Carga, selección de líder, expediente, ejes nulos (muestra "Información insuficiente", no Black Spot),
sin líderes subordinados, 403 (sección oculta, Mi equipo intacto), 500 (error contenido con Reintentar).
0 errores JS; solo peticiones GET con Bearer; nunca se envía el número de empleado propio.

## 3. Pendientes reales para producción
1. Validación E2E en STG con sesión real (OTP) de 272464 y 248098 tras desplegar el frontend.
2. Revisión de producto: los usuarios de rol `Administrador` ven su propio subárbol (no toda la organización).
3. Decidir si el expediente jerárquico debe incluir retroalimentación (hoy excluida) y cómo tratar asignaciones
   `Matricial`/`Temporal` (hoy cuentan como relación jerárquica, igual que `/leader/team`).
4. Rendimiento: Gabriel ≈ 8.7 s y ~150 KB. Para estructuras mayores, considerar carga por líder bajo demanda.
5. Archivar las dos copias `TEST AISLADO` cuando ya no se necesiten.
6. Producción: aplicar el mismo parche en `IC-Academy/Evaluacion-desempe-o-IC` solo con aprobación (backend compartido; no requiere cambios).